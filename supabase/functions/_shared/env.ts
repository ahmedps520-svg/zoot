import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  // Browsers reuse the preflight answer, saving a round trip on every checkout / sign-up.
  'Access-Control-Max-Age': '86400',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

export const SITE_URL = (Deno.env.get('SITE_URL') ?? 'https://zooot.shop').replace(/\/$/, '');

/** The visitor's network address, as Supabase's gateway saw it. */
const clientIp = (req: Request) => req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';

/**
 * Service-role client: bypasses RLS — only ever used server-side. Pass the request on public endpoints, so the
 * database can limit orders / sign-ups per visitor (public.sender_ip).
 */
export function serviceClient(req?: Request): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    global: { headers: req ? { 'x-client-ip': clientIp(req) } : {} },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** HTTP status for a database error message. */
export const statusFor = (message: string) => (message.startsWith('out_of_stock') ? 409 : message === 'too_many' ? 429 : 400);

/** Client acting as the caller (their JWT), so RLS and is_admin() apply. */
export function callerClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getSettings(db: SupabaseClient) {
  const { data } = await db.from('settings').select('key, value');
  const out: Record<string, Record<string, unknown>> = { public: {}, notifications: {} };
  for (const row of data ?? []) out[row.key] = row.value ?? {};
  return out;
}

export async function loadOrder(db: SupabaseClient, id: string) {
  const { data, error } = await db.from('orders').select('*, items:order_items(*)').eq('id', id).single();
  if (error) throw error;
  return data;
}

export function socials(settings: Record<string, Record<string, unknown>>) {
  const pub = settings.public ?? {};
  return { instagram: (pub.instagram as string) || undefined, tiktok: (pub.tiktok as string) || undefined };
}
