/**
 * Storefront-side backend: only the public calls (catalogue, checkout, newsletter,
 * order tracking). In Supabase mode it talks to the REST/RPC/function endpoints
 * with plain fetch so shoppers never download the full supabase-js client.
 */
import { MODE, SUPABASE_KEY, SUPABASE_URL } from './config.js';

const headers = () => ({
  apikey: SUPABASE_KEY,
  // Legacy anon keys are JWTs; new publishable keys go in `apikey` only.
  ...(SUPABASE_KEY.startsWith('eyJ') ? { Authorization: `Bearer ${SUPABASE_KEY}` } : {}),
  'Content-Type': 'application/json',
});

async function rest(path, init = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, { ...init, headers: { ...headers(), ...init.headers } });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message || body?.error || `http_${res.status}`);
  return body;
}
const rpc = (name, args) => rest(`/rest/v1/rpc/${name}`, { method: 'POST', body: JSON.stringify(args) });

/** Edge function call; null when it isn't deployed (or unreachable) so callers fall back to RPC. */
async function fn(name, body) {
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
  } catch {
    return null;
  }
  if (res.status === 404) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (!data?.error) return null;
    throw new Error(data.error);
  }
  return data;
}

/**
 * Listen for the database's "changed" pings on a public Realtime topic (see the live_tracking
 * migration). The realtime client is only downloaded by pages that call this. onPing also fires
 * after a reconnect, since pings sent while offline are lost.
 */
let realtime;
function watchTopic(topic, onPing) {
  let ch = null;
  let stopped = false;
  realtime ||= import('@supabase/realtime-js').then(
    ({ RealtimeClient }) => new RealtimeClient(`${SUPABASE_URL.replace(/^http/, 'ws')}/realtime/v1`, { params: { apikey: SUPABASE_KEY } }),
  );
  realtime
    .then((client) => {
      if (stopped) return;
      let joined = 0;
      ch = client
        .channel(topic)
        .on('broadcast', { event: 'changed' }, (m) => onPing(m.payload || {}))
        .subscribe((status) => status === 'SUBSCRIBED' && joined++ && onPing({ reconnected: true }));
    })
    .catch(() => {});
  return () => {
    stopped = true;
    if (ch) realtime.then((client) => client.removeChannel(ch));
  };
}

/** Boot the checkout function while the shopper fills the form (cold starts take a few seconds). */
function warmUp(name) {
  fetch(`${SUPABASE_URL}/functions/v1/${name}`, { method: 'OPTIONS', headers: headers() }).catch(() => {});
}

const remote = {
  mode: 'supabase',
  catalog: () => rest('/rest/v1/products?select=*&active=eq.true&order=sort'),
  publicSettings: async () => (await rest('/rest/v1/settings?select=value&key=eq.public'))[0]?.value || {},
  placeOrder: async (payload) => (await fn('place-order', payload)) || rpc('create_order', { p: payload }),
  subscribe: async ({ email, lang = 'ar', source = 'footer' }) => (await fn('subscribe', { email, lang, source })) || rpc('subscribe', { p_email: email, p_lang: lang, p_source: source }),
  trackOrder: (orderNo, phone) => rpc('track_order', { p_order_no: orderNo, p_phone: phone }),
  checkCoupon: ({ code, phone = null, subtotal = null }) => rpc('check_coupon', { p_code: code, p_phone: phone, p_subtotal: subtotal }),
  revealCoupon: (key) => rpc('coupon_reveal', { p_key: key }),
  verifyPayment: async (id) => (await fn('verify-payment', { id })) || { status: 'unavailable', recorded: false },
  unsubscribe: (token) => rpc('unsubscribe', { p_token: token }),
  shopExtras: () => rpc('shop_extras', {}),
  productReviews: (pid) => rpc('product_reviews', { p_pid: pid }),
  reviewStart: (orderNo, phone) => rpc('review_start', { p_order_no: orderNo, p_phone: phone }),
  /** Review photo → the public `reviews` bucket under <token>/<uuid>.jpg (the token opens the folder). */
  uploadReviewPhoto: async (token, blob) => {
    const name = `${token}/${crypto.randomUUID()}.jpg`;
    const h = headers();
    delete h['Content-Type'];
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/reviews/${name}`, {
      method: 'POST',
      headers: { ...h, 'Content-Type': 'image/jpeg', 'x-upsert': 'false', 'cache-control': 'max-age=31536000' },
      body: blob,
    });
    if (!res.ok) throw new Error('photo_failed');
    return name;
  },
  submitReview: ({ token, pid, rating, body, name, photos = [], lang = 'ar' }) =>
    rpc('submit_review', { p_token: token, p_pid: pid, p_rating: rating, p_body: body || null, p_name: name, p_photos: photos, p_lang: lang }),
  stockAlert: ({ pid, size = null, phone, name = null, lang = 'ar' }) => rpc('stock_alert_add', { p_pid: pid, p_size: size, p_phone: phone, p_name: name, p_lang: lang }),
  onChange: () => () => {},
  watchTopic,
  warmUp,
};

let demo;
export const publicApi = async () => (MODE === 'supabase' ? remote : (demo ||= import('./local.js')));
export { MODE };
