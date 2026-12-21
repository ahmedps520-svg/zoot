import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

type Mail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  template: string;
  order_id?: string | null;
  headers?: Record<string, string>;
};
type Sent = { status: 'sent' | 'failed' | 'skipped'; provider_id: string | null; error: string | null };

/**
 * Email provider: Brevo when the BREVO_API_KEY secret is set (the shop's choice), else Resend
 * (RESEND_API_KEY), else nothing is sent and every email is logged as "skipped".
 * MAIL_FROM is "Name <address>" on a domain verified with the provider; replies go to MAIL_REPLY_TO.
 */
export type Provider = 'brevo' | 'resend' | null;
export const mailProvider = (): Provider => (Deno.env.get('BREVO_API_KEY') ? 'brevo' : Deno.env.get('RESEND_API_KEY') ? 'resend' : null);
export const mailConfigured = () => mailProvider() !== null;

const DEFAULT_FROM = 'ZOOOT <support@zooot.shop>';
export const mailFrom = () => Deno.env.get('MAIL_FROM') || DEFAULT_FROM;
const replyTo = () => Deno.env.get('MAIL_REPLY_TO') || 'support@zooot.shop';

/** "ZOOOT <support@zooot.shop>" → { name: 'ZOOOT', email: 'support@zooot.shop' } */
function address(v: string) {
  const m = v.match(/^\s*"?([^"<]*?)"?\s*<\s*([^>\s]+)\s*>\s*$/);
  return m ? { name: m[1] || undefined, email: m[2] } : { email: v.trim() };
}

async function viaBrevo(key: string, m: Mail): Promise<Sent> {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: address(mailFrom()),
      to: [{ email: m.to }],
      replyTo: { email: replyTo() },
      subject: m.subject,
      htmlContent: m.html,
      textContent: m.text,
      ...(m.headers ? { headers: m.headers } : {}),
    }),
  });
  const body = await res.json().catch(() => ({}));
  return res.ok
    ? { status: 'sent', provider_id: body.messageId ?? null, error: null }
    : { status: 'failed', provider_id: null, error: body.message ?? `${res.status} ${res.statusText}` };
}

async function viaResend(key: string, m: Mail): Promise<Sent> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: mailFrom(), to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: m.headers, reply_to: replyTo() }),
  });
  const body = await res.json().catch(() => ({}));
  return res.ok
    ? { status: 'sent', provider_id: body.id ?? null, error: null }
    : { status: 'failed', provider_id: null, error: body.message ?? `${res.status} ${res.statusText}` };
}

async function deliver(m: Mail): Promise<Sent> {
  const provider = mailProvider();
  if (!provider) return { status: 'skipped', provider_id: null, error: null };
  try {
    return provider === 'brevo' ? await viaBrevo(Deno.env.get('BREVO_API_KEY')!, m) : await viaResend(Deno.env.get('RESEND_API_KEY')!, m);
  } catch (e) {
    return { status: 'failed', provider_id: null, error: String(e) };
  }
}

/** Send one email and log it. With no provider configured it is logged as "skipped". */
export async function sendMail(db: SupabaseClient, m: Mail) {
  const r = await deliver(m);
  await db.from('email_log').insert({ to_email: m.to, subject: m.subject, template: m.template, order_id: m.order_id ?? null, ...r });
  return r;
}

/** Campaigns: one email per subscriber, a few at a time; each one is logged. */
export async function sendBatch(db: SupabaseClient, mails: Mail[]) {
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < mails.length; i += 5) {
    const chunk = mails.slice(i, i + 5);
    const results = await Promise.all(chunk.map(deliver));
    results.forEach((r) => (r.status === 'sent' ? sent++ : r.status === 'failed' ? failed++ : 0));
    await db.from('email_log').insert(chunk.map((m, j) => ({ to_email: m.to, subject: m.subject, template: m.template, ...results[j] })));
  }
  return { sent, failed, total: mails.length };
}
