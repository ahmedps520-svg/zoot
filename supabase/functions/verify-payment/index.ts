// Online payments (Moyasar: Apple Pay, mada, cards). Public endpoint.
//
// Called by the tracking page when the shopper comes back from paying ({ id }),
// and by Moyasar's webhook ({ type, data: payment }). Either way only the payment
// id is trusted: the payment is fetched from Moyasar with the secret key and is
// recorded on the order only if Moyasar says it is paid, in SAR, for that order.
// Recording is idempotent, so the page and the webhook can both arrive.
import { corsHeaders, json, serviceClient } from '../_shared/env.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Moyasar source → the payment method names the dashboard uses. */
function methodOf(source: { type?: string; company?: string } | undefined) {
  if (source?.type === 'applepay') return 'applepay';
  if (source?.type === 'stcpay') return 'stcpay';
  if (source?.company === 'mada') return 'mada';
  return 'card';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const secret = Deno.env.get('MOYASAR_SECRET_KEY');
  if (!secret) return json({ error: 'not_configured' }, 503);

  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_json' }, 400);
  }
  const id = String(body?.data?.id ?? body?.id ?? '');
  if (!UUID.test(id)) return json({ error: 'bad_id' }, 400);

  const res = await fetch(`https://api.moyasar.com/v1/payments/${id}`, {
    headers: { Authorization: `Basic ${btoa(`${secret}:`)}`, Accept: 'application/json' },
  });
  if (res.status === 404) return json({ error: 'not_found' }, 404);
  if (!res.ok) {
    console.error('verify-payment moyasar', res.status, await res.text().catch(() => ''));
    return json({ error: 'provider_unavailable' }, 502);
  }
  const pay = await res.json();
  const orderId = String(pay?.metadata?.order_id ?? '');

  if (!['paid', 'captured'].includes(pay.status)) {
    return json({ status: pay.status, message: pay?.source?.message ?? null, recorded: false });
  }
  if (pay.currency !== 'SAR' || !UUID.test(orderId) || !(Number(pay.amount) > 0)) {
    console.error('verify-payment mismatch', pay.id, pay.currency, orderId);
    return json({ status: 'mismatch', recorded: false });
  }

  const db = serviceClient();
  const { data, error } = await db.rpc('record_online_payment', {
    p_order: orderId,
    p_amount: Number(pay.amount) / 100, // halalas → SAR
    p_method: methodOf(pay.source),
    p_reference: pay.id,
    p_provider: 'moyasar',
  });
  if (error) {
    console.error('verify-payment record', error.message);
    return json({ error: error.message }, error.message === 'not_found' ? 404 : 400);
  }
  return json({ status: 'paid', ...data });
});
