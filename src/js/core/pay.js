/**
 * Online payments through Moyasar: Apple Pay, mada, Visa / Mastercard and STC Pay.
 *
 * The form is Moyasar's own (card details never touch this site). After paying, the
 * shopper lands on track.html?id=<payment id>&status=… and the verify-payment edge
 * function confirms the payment with Moyasar before the order is marked paid.
 * Shown only when the owner added a Moyasar publishable key in the dashboard and
 * ticked "Online payment" (Settings → Store).
 */
let lib = null;
const loadMoyasar = () =>
  (lib ||= Promise.all([import('moyasar-payment-form'), import('moyasar-payment-form/dist/moyasar.css')]).then(([m]) => m.default?.init ? m.default : m.default?.default || m));

export const onlineReady = (settings = {}) => /^pk_(test|live)_[A-Za-z0-9]+$/.test(String(settings.moyasar_pk || '')) && (settings.payment_methods || []).includes('online');

/** Where Moyasar sends the shopper back (it adds ?id=…&status=…&message=…). */
export const callbackUrl = () => new URL('track.html', location.href.split(/[?#]/)[0].replace(/[^/]*$/, '')).href;

const PENDING = 'zooot:pay';
/** Remember which order a payment belongs to, so the tracking page can open it on return. */
export function rememberPayment(orderNo) {
  try {
    sessionStorage.setItem(PENDING, JSON.stringify({ no: orderNo, at: Date.now() }));
  } catch {}
}
export function pendingPayment() {
  try {
    const p = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
    return p && Date.now() - p.at < 2 * 3600_000 ? p : null;
  } catch {
    return null;
  }
}

/**
 * Mount Moyasar's payment form in `el` for an order.
 * order: { id, order_no, amount } (amount in SAR).
 */
export async function mountPayForm(el, { settings, order, lang = 'ar' }) {
  const Moyasar = await loadMoyasar();
  el.replaceChildren();
  const box = document.createElement('div');
  box.className = 'mysr-form';
  el.append(box);
  rememberPayment(order.order_no);
  Moyasar.init({
    element: box,
    amount: Math.round(Number(order.amount) * 100), // halalas
    currency: 'SAR',
    description: `ZOOOT ${order.order_no}`,
    publishable_api_key: settings.moyasar_pk,
    callback_url: callbackUrl(),
    language: lang === 'en' ? 'en' : 'ar',
    methods: ['applepay', 'creditcard', 'stcpay'],
    supported_networks: ['mada', 'visa', 'mastercard'],
    apple_pay: {
      country: 'SA',
      label: 'ZOOOT',
      validate_merchant_url: 'https://api.moyasar.com/v1/applepay/initiate',
    },
    metadata: { order_id: order.id, order_no: order.order_no },
  });
}
