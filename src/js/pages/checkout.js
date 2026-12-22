/**
 * Checkout page — a one-page, Shopify-style checkout:
 * contact → delivery → shipping → gift → payment on one side, the order summary
 * (lines, discount code, totals) on the other. Online payments continue on the same
 * page (Moyasar), then a thank-you / order-status view.
 */
import '../main.js'; // fonts + shared styles
import '../../styles/checkout.css';
import { $, $$, esc, initUI } from '../core/ui.js';
import { gsap, initPageTransitions, reduceMotion, runLoader } from '../core/motion.js';
import { cart } from '../core/cart.js';
import { CONFIG } from '../data.js';
import { formatPrice, getLang, t } from '../core/i18n.js';
import { publicApi } from '../backend/public.js';
import { storeSettings, syncCatalog } from '../core/store.js';
import { rememberOrder } from '../core/orders.js';
import { clearCoupon, couponDiscount, couponLabel, couponMessage, savedCoupon, saveCoupon } from '../core/coupon.js';
import { createPicker, inSaudi, reverseGeocode } from '../core/map-picker.js';
import { mountPayForm, onlineReady } from '../core/pay.js';
import { PAY_MARKS } from '../core/extras.js';

const en = () => getLang() === 'en';
const T = (ar, enText) => (en() ? enText : ar);
const optionValue = (o) => (typeof o.value === 'object' ? t(o.value) : o.value);
const optionText = (o) => `${t(o.label)}: ${optionValue(o)}`;
const INFO_KEY = 'zooot-checkout-info';
const local = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null');
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};

const pieces = (n) => (en() ? `${n} ${n === 1 ? 'item' : 'items'}` : n === 1 ? 'قطعة وحدة' : n === 2 ? 'قطعتين' : n <= 10 ? `${n} قطع` : `${n} قطعة`);
/** Big Shopify-style total: small currency, large number. */
const bigPrice = (n) => {
  const num = `<strong class="num">${Number(n).toLocaleString('en-US')}</strong>`;
  return en() ? `<small>SAR</small>${num}` : `${num}<small>ر.س</small>`;
};
const deliveryDays = () => String(storeSettings.delivery_days || '').trim() || T('٢ إلى ٥', '2–5');

const PAY = {
  online: {
    label: { ar: 'الدفع أونلاين', en: 'Pay online' },
    short: { ar: 'Apple Pay · مدى · بطاقة', en: 'Apple Pay · mada · card' },
    body: {
      ar: 'بعد «ادفع الآن» تدفع بأمان بـ Apple Pay أو مدى أو بطاقتك عن طريق «ميسّر»، المرخّصة من البنك المركزي السعودي.',
      en: 'After “Pay now” you pay securely with Apple Pay, mada or your card through Moyasar, licensed by the Saudi Central Bank.',
    },
  },
  cod: {
    label: { ar: 'الدفع عند الاستلام', en: 'Cash on delivery' },
    short: { ar: 'الدفع عند الاستلام', en: 'Cash on delivery' },
    body: { ar: 'تدفع للمندوب لما يوصلك طلبك. بدون أي رسوم زيادة.', en: 'Pay the courier when your order arrives. No extra fee.' },
  },
};

/** Shipping exactly like the server computes it (the server always has the final word). */
const shippingFor = (subtotal) => {
  const fee = Number(storeSettings.shipping_fee) || 0;
  const free = Number(storeSettings.free_shipping_over) || 0;
  return free > 0 && subtotal >= free ? 0 : fee;
};

/** Cart line → order item for the backend. */
function toItem(l) {
  const size = l.options?.find((o) => o.label?.en === 'Size')?.value;
  return {
    pid: l.pid,
    qty: l.qty,
    size: typeof size === 'string' ? size : null,
    image: l.img || null,
    options: (l.options || []).map(({ label, value }) => ({ label, value })),
    meta: l.meta || null,
  };
}

function orderText(order) {
  const lines = order.lines.map((l) => `• ${t(l.name)} ×${l.qty}${l.options?.length ? ` (${l.options.map(optionText).join(' · ')})` : ''} — ${formatPrice(l.price * l.qty)}`);
  const c = order.customer;
  return [
    T(`طلب زوووط ${order.no}`, `ZOOOT order ${order.no}`),
    ...lines,
    `${T('المجموع', 'Total')}: ${formatPrice(order.total)}`,
    `${T('الاسم', 'Name')}: ${c.name}`,
    `${T('الجوال', 'Mobile')}: ${c.phone}`,
    `${T('العنوان', 'Address')}: ${[c.short_address, c.city, c.district, c.address].filter(Boolean).join(' — ')}`,
    ...(c.pin ? [`${T('الموقع', 'Location')}: https://maps.google.com/?q=${c.pin.lat},${c.pin.lng}`] : []),
  ].join('\n');
}

/** Server error → message, plus the field it belongs to (so it gets the red outline too). */
function checkoutError(err) {
  const msg = String(err?.message || err);
  if (msg.startsWith('out_of_stock')) {
    const [, pid, size] = msg.split(':');
    const line = cart.lines.find((l) => l.pid === pid);
    const name = line ? t(line.name) : '';
    const sz = size && size !== 'ONE' ? ` (${size})` : '';
    syncCatalog(true);
    return { text: T(`للأسف ${name}${sz} نفد للتو — ارجع للسلة واحذفه، وبعدها كمّل طلبك.`, `Sorry — ${name}${sz} just sold out. Go back to your bag to remove it, then finish your order.`) };
  }
  if (couponMessage(msg)) return { text: couponMessage(msg), field: 'coupon' };
  const map = {
    invalid_phone: ['phone', 'تأكد من رقم الجوال.', 'Check your mobile number.'],
    invalid_email: ['email', 'تأكد من البريد الإلكتروني.', 'Check your email.'],
    invalid_address: ['city', 'اكتب المدينة وعنوانك المختصر أو حدّد موقعك على الخريطة.', 'Add your city and your short address or map pin.'],
    invalid_short_address: ['short_address', 'تأكد من العنوان المختصر: ٤ حروف بعدها ٤ أرقام.', 'Check your short address: 4 letters then 4 numbers.'],
    invalid_pin: ['pin', 'حرّك الدبوس على بيتك داخل السعودية.', 'Move the map pin onto your home in Saudi Arabia.'],
  };
  if (msg === 'too_many') return { text: T('وصلتنا طلبات كثيرة منك في وقت قصير. انتظر ساعة وجرّب، أو راسلنا على support@zooot.shop.', 'That’s a lot of orders in a short time. Try again in an hour, or write to support@zooot.shop.') };
  if (msg.startsWith('invalid_size')) return { text: T('مقاس وحدة من القطع ما عاد متوفر — ارجع للسلة، احذفها واختر مقاسها من جديد.', 'A size in your bag is no longer offered. Go back to your bag, remove that piece and pick its size again.') };
  if (map[msg]) return { text: T(map[msg][1], map[msg][2]), field: map[msg][0] };
  return { text: T('ما قدرنا نرسل طلبك — تأكد من الإنترنت وجرّب مرة ثانية.', 'We couldn’t send your order — check your connection and try again.') };
}

/* ======================================================================= page */
function initCheckoutPage() {
  const body = document.body;
  const form = $('[data-cx-form]');
  const F = (n) => form.elements.namedItem(n);
  const msg = $('[data-form-msg]', form);
  const payBtn = $('[data-pay-btn]', form);
  const side = $('[data-cx-side]');
  const sumBar = $('[data-sum-toggle]');
  const where = initWhere(form);
  let placed = null; // frozen summary once the order exists (the bag is empty by then)
  let step = '';

  const show = (name) => {
    step = name;
    body.dataset.step = name;
    $$('[data-cx-step]').forEach((el) => (el.hidden = el.dataset.cxStep !== name));
    sumBar.hidden = name === 'empty';
    if (name === 'form') where.open();
  };

  /* ---------------------------------------------------------- summary side */
  const view = () => {
    if (placed) return placed;
    const sub = cart.subtotal();
    const ship = shippingFor(sub);
    // Preview only — the server prices the coupon again when the order is placed.
    const off = coupon && sub >= coupon.min_subtotal ? couponDiscount(coupon, sub) : 0;
    const wrap = giftWrapFee();
    return { lines: cart.lines, count: cart.count(), sub, ship, off, wrap, gift: giftOn() && F('gift_wrap').checked, coupon: off ? coupon : null, total: Math.max(0, sub - off + ship) + wrap };
  };

  const totalsHTML = (v) =>
    `<div><span>${T('المجموع الفرعي', 'Subtotal')} · ${esc(pieces(v.count))}</span><span class="num">${formatPrice(v.sub)}</span></div>` +
    (v.coupon
      ? `<div class="cx-off"><span>${T('الخصم', 'Discount')} <em dir="ltr"><svg aria-hidden="true"><use href="#i-tag"/></svg>${esc(v.coupon.code)}</em></span><span class="num">−${formatPrice(v.off)}</span></div>`
      : '') +
    `<div><span>${T('الشحن', 'Shipping')}</span><span class="num">${v.ship ? formatPrice(v.ship) : T('مجاني', 'Free')}</span></div>` +
    (v.gift ? `<div><span>${T('تغليف هدية', 'Gift wrap')}</span><span class="num">${v.wrap ? formatPrice(v.wrap) : T('مجاني', 'Free')}</span></div>` : '') +
    `<div class="cx-total"><span>${T('الإجمالي', 'Total')}</span><span class="cx-big">${bigPrice(v.total)}</span></div>` +
    (v.off ? `<p class="cx-saved"><svg aria-hidden="true"><use href="#i-tag"/></svg>${T('وفّرت', 'You saved')} <b class="num">${formatPrice(v.off)}</b></p>` : '');

  const renderSummary = () => {
    const v = view();
    $('[data-cx-lines]').innerHTML = v.lines
      .map(
        (l) => `<li class="cx-line">
          <span class="cx-thumb"${l.imgBg ? ` style="background:${esc(l.imgBg)}"` : ''}>${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy">` : ''}<i class="num" aria-label="${esc(T('الكمية', 'Quantity'))}">${l.qty}</i></span>
          <span class="cx-line-name"><b>${esc(t(l.name))}</b><small>${esc((l.options || []).map(optionValue).join(' · '))}</small></span>
          <span class="cx-line-price num">${formatPrice(l.price * l.qty)}</span>
        </li>`,
      )
      .join('');
    $('[data-cx-totals]').innerHTML = totalsHTML(v);
    $('[data-cx-mtotals]').innerHTML = totalsHTML(v);
    $('[data-sum-total]').innerHTML = formatPrice(v.total);
    $('[data-coupon]').hidden = Boolean(placed);
    if (coupon && !v.coupon && !placed) {
      cMsg.textContent = couponMessage(`coupon_min:${coupon.min_subtotal}`);
      cMsg.classList.add('is-error');
    } else if (coupon && cMsg.classList.contains('is-error')) {
      cMsg.textContent = '';
      cMsg.classList.remove('is-error');
    }
    // Shipping method row + the "add X more for free delivery" nudge.
    $('[data-ship-days]', form).textContent = T(`يوصلك خلال ${deliveryDays()} أيام عمل`, `Arrives in ${deliveryDays()} working days`);
    $('[data-ship-price]', form).textContent = v.ship ? formatPrice(v.ship) : T('مجاني', 'Free');
    const freeOver = Number(storeSettings.free_shipping_over) || 0;
    const note = $('[data-ship-note]', form);
    note.hidden = !(v.ship && freeOver > v.sub);
    if (!note.hidden) note.textContent = T(`أضف ${formatPrice(freeOver - v.sub)} وصار التوصيل مجاني.`, `Add ${formatPrice(freeOver - v.sub)} more for free delivery.`);
  };

  // Phone: the summary folds into a bar at the top ("Show order summary ▾  249 SAR").
  const paintSumBar = () => {
    const open = side.classList.contains('is-open');
    sumBar.setAttribute('aria-expanded', String(open));
    $('[data-sum-label]', sumBar).textContent = open ? T('إخفاء ملخص الطلب', 'Hide order summary') : T('إظهار ملخص الطلب', 'Show order summary');
  };
  sumBar.addEventListener('click', () => {
    side.classList.toggle('is-open');
    paintSumBar();
    if (!reduceMotion && side.classList.contains('is-open')) gsap.from($('.cx-side-in', side), { y: -12, opacity: 0, duration: 0.35, ease: 'power2.out' });
  });

  /* ------------------------------------------------------------------ gift */
  const gBox = $('[data-gift]', form);
  const giftFee = () => Math.max(0, Number(storeSettings.gift_wrap_fee) || 0);
  const giftOn = () => !gBox.hidden && F('gift_on').checked;
  const giftWrapFee = () => (giftOn() && F('gift_wrap').checked ? giftFee() : 0);
  const paintGift = () => {
    gBox.hidden = storeSettings.gift_on === false || String(storeSettings.gift_on) === 'false';
    const on = giftOn();
    $('[data-gift-body]', gBox).hidden = !on;
    $('.cx-opt', gBox).classList.toggle('is-on', on);
    $('[data-gift-fee]', gBox).textContent = `(${giftFee() ? formatPrice(giftFee()) : T('مجاني', 'free')})`;
    $('[data-gift-cod]', gBox).hidden = payMethod() !== 'cod';
    $('[data-gift-count]', gBox).textContent = F('gift_note').value.length;
  };
  gBox.addEventListener('change', () => (paintGift(), renderSummary()));
  F('gift_note').addEventListener('input', () => ($('[data-gift-count]', gBox).textContent = F('gift_note').value.length));

  /* --------------------------------------------------------------- payment */
  // Online payment shows once the owner connected Moyasar (publishable key in the dashboard).
  const payMethods = () => {
    const on = (storeSettings.payment_methods || ['cod']).filter((m) => m === 'cod' || (m === 'online' && onlineReady(storeSettings)));
    return on.length ? ['online', 'cod'].filter((m) => on.includes(m)) : ['cod'];
  };
  const payMethod = () => form.querySelector('input[name="payment_method"]:checked')?.value || payMethods()[0];
  const onlineMarks = ['applepay', 'mada', 'visa', 'mastercard'].map((k) => PAY_MARKS[k]).join('');
  const renderPay = () => {
    const methods = payMethods();
    const current = methods.includes(payMethod()) ? payMethod() : methods[0];
    $('[data-pay-opts]', form).innerHTML = methods
      .map(
        (m) => `<label class="cx-opt${m === current ? ' is-on' : ''}">
          <input type="radio" name="payment_method" value="${m}" ${m === current ? 'checked' : ''}>
          <span class="cx-opt-main"><b>${esc(t(PAY[m].label))}</b></span>
          ${m === 'online' ? `<span class="pay-marks cx-opt-marks">${onlineMarks}</span>` : '<svg class="cx-opt-ico" aria-hidden="true"><use href="#i-cash"/></svg>'}
        </label>
        <div class="cx-opt-body cx-pay-body" data-pay-body="${m}"${m === current ? '' : ' hidden'}>
          <svg aria-hidden="true"><use href="#${m === 'online' ? 'i-card' : 'i-truck'}"/></svg><p>${esc(t(PAY[m].body))}</p>
        </div>`,
      )
      .join('');
    paintPayButton();
  };
  const paintPayButton = () => {
    const online = payMethod() === 'online';
    $('[data-pay-label]', payBtn).textContent = online ? T('ادفع الآن', 'Pay now') : T('إتمام الطلب', 'Complete order');
  };
  $('[data-pay-opts]', form).addEventListener('change', () => {
    const m = payMethod();
    $$('[data-pay-opts] .cx-opt', form).forEach((o) => o.classList.toggle('is-on', $('input', o).checked));
    $$('[data-pay-body]', form).forEach((b) => (b.hidden = b.dataset.payBody !== m));
    paintPayButton();
    paintGift();
  });

  /* --------------------------------------------------------- discount code */
  let coupon = null; // { code, kind, value, min_subtotal } once the server accepted it
  const cBox = $('[data-coupon]');
  const cInput = $('[data-coupon-input]', cBox);
  const cMsg = $('[data-coupon-msg]', cBox);
  const cApply = $('[data-coupon-apply]', cBox);
  const paintCoupon = () => {
    $('[data-coupon-on]', cBox).hidden = !coupon;
    $('[data-coupon-form]', cBox).hidden = Boolean(coupon);
    if (coupon) $('[data-coupon-code]', cBox).textContent = `${coupon.code} · ${couponLabel(coupon)}`;
    cApply.disabled = !cInput.value.trim();
  };
  const applyCoupon = async (code, { quiet = false } = {}) => {
    code = String(code || '').trim().toUpperCase();
    if (!code) return;
    cApply.classList.add('is-busy');
    cMsg.classList.remove('is-error');
    if (!quiet) cMsg.textContent = '';
    try {
      const api = await publicApi();
      const c = await api.checkCoupon({ code, phone: F('phone').value.trim() || null, subtotal: cart.subtotal() });
      coupon = { code: c.code, kind: c.kind, value: Number(c.value), min_subtotal: Number(c.min_subtotal) || 0 };
      saveCoupon(coupon);
      cInput.value = '';
      cMsg.textContent = '';
    } catch (err) {
      coupon = null;
      if (quiet) clearCoupon(); // a saved code that no longer works (expired, used) just goes away
      else {
        cMsg.textContent = couponMessage(err) || T('ما قدرنا نتحقق من الكود — جرّب مرة ثانية.', 'Couldn’t check the code — try again.');
        cMsg.classList.add('is-error');
      }
    } finally {
      cApply.classList.remove('is-busy');
      paintCoupon();
      renderSummary();
    }
  };
  cInput.addEventListener('input', () => {
    cApply.disabled = !cInput.value.trim();
    if (cMsg.classList.contains('is-error')) (cMsg.textContent = ''), cMsg.classList.remove('is-error');
  });
  cApply.addEventListener('click', () => applyCoupon(cInput.value));
  cInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCoupon(cInput.value);
    }
  });
  $('[data-coupon-remove]', cBox).addEventListener('click', () => {
    coupon = null;
    clearCoupon();
    cMsg.textContent = '';
    paintCoupon();
    renderSummary();
    cInput.focus();
  });

  /* ------------------------------------------------- saved details (opt-in) */
  const saved = local.get(INFO_KEY);
  if (saved) {
    for (const k of ['phone', 'email', 'name', 'city', 'district', 'address']) if (saved[k]) F(k).value = saved[k];
    where.prefill(saved);
    F('save_info').checked = true;
  }

  // Arabic keyboards type ٠٥٥…: keep the mobile in Latin digits.
  F('phone').addEventListener('input', () => {
    const v = toLatinDigits(F('phone').value);
    if (v !== F('phone').value) F('phone').value = v;
  });

  /* ------------------------------------------------------------ validation */
  const fieldOf = (input) => input.closest('.field');
  const check = (input) => {
    const ok = input.checkValidity();
    fieldOf(input)?.classList.toggle('is-invalid', !ok);
    input.setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  form.addEventListener('input', (e) => {
    const f = fieldOf(e.target);
    if (f?.classList.contains('is-invalid') && e.target.checkValidity()) {
      f.classList.remove('is-invalid');
      e.target.setAttribute('aria-invalid', 'false');
    }
  });
  // Like Shopify: a field is checked when you leave it (only once something was typed).
  form.addEventListener('focusout', (e) => {
    const el = e.target;
    if (el.matches('input:not([type=checkbox]):not([type=radio]):not([type=search]), textarea') && el.value.trim()) check(el);
  });
  const markField = (name) => {
    if (name === 'pin') return $('[data-map-field]', form).classList.add('is-invalid');
    const el = name === 'short_address' ? $('[data-short-input]', form) : F(name);
    if (el && fieldOf(el)) fieldOf(el).classList.add('is-invalid');
  };
  const focusFirstError = () => {
    const bad = $('.field.is-invalid', form);
    if (!bad) return;
    bad.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    ($('input:not([type=hidden]), textarea', bad) || bad)?.focus?.({ preventScroll: true });
  };

  /* ---------------------------------------------------------------- submit */
  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return; // a second tap while the first is on its way
    msg.classList.remove('is-error');
    msg.textContent = '';
    let ok = true;
    $$('input:not([type=hidden]):not([type=search]), textarea', form).forEach((i) => (ok = check(i) && ok));
    if (!where.validate() || !ok) {
      msg.textContent = T('في حقول تحتاج تعديل — شوف المعلّم بالأحمر.', 'Some fields need a fix — see the ones marked in red.');
      msg.classList.add('is-error');
      return focusFirstError();
    }
    const data = { ...Object.fromEntries(new FormData(form)), ...where.payload() };
    const lines = cart.lines.map((l) => ({ ...l }));
    const before = view();
    sending = true;
    payBtn.classList.add('is-busy');
    payBtn.setAttribute('aria-disabled', 'true');
    form.classList.add('is-sending');
    form.setAttribute('aria-busy', 'true');
    // Keep the shopper informed while the server reserves stock (a cold start can take a few seconds).
    const progress = [
      [0, T('نثبّت طلبك بأمان…', 'Placing your order securely…')],
      [3500, T('نتأكد من المخزون ونحجز قطعك…', 'Checking stock and reserving your pieces…')],
      [9000, T('لحظات بس — خلّ الصفحة مفتوحة.', 'Almost there — please keep this page open.')],
    ].map(([ms, text]) => setTimeout(() => (msg.textContent = text), ms));
    const settle = () => {
      progress.forEach(clearTimeout);
      sending = false;
      payBtn.classList.remove('is-busy');
      payBtn.removeAttribute('aria-disabled');
      form.classList.remove('is-sending');
      form.removeAttribute('aria-busy');
    };
    const method = payMethod();
    const gift = giftOn() ? { wrap: F('gift_wrap').checked, note: F('gift_note').value.trim() || null, hide_price: F('gift_hide').checked } : null;
    const customer = {
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || '',
      city: data.city.trim(),
      district: data.district?.trim() || '',
      address: data.address?.trim() || '',
      short_address: data.short_address,
      pin: data.pin,
    };
    let res;
    try {
      const api = await publicApi();
      res = await api.placeOrder({
        customer_name: customer.name,
        customer_phone: customer.phone,
        customer_email: customer.email || null,
        city: customer.city,
        district: customer.district || null,
        address: customer.address || null,
        short_address: customer.short_address,
        pin: customer.pin,
        payment_method: method,
        coupon: coupon?.code || null,
        gift,
        lang: getLang(),
        items: lines.map(toItem),
      });
    } catch (err) {
      console.error(err);
      settle();
      const { text, field } = checkoutError(err);
      msg.textContent = text;
      msg.classList.add('is-error');
      if (field === 'coupon') {
        cMsg.textContent = text;
        cMsg.classList.add('is-error');
      } else if (field) {
        markField(field);
        focusFirstError();
      }
      return;
    }
    settle();
    msg.textContent = '';
    const order = { no: res.order_no, id: res.id, lines, total: Number(res.total), customer, method, gift };
    placed = { ...before, lines, total: order.total };

    // Remember: the order (for "My orders"), the shopper's details if they asked, the newsletter if ticked.
    rememberOrder(order.no, customer.phone);
    local.set(INFO_KEY, F('save_info').checked ? { phone: customer.phone, email: customer.email, name: customer.name, city: customer.city, district: customer.district, address: customer.address, ...where.payload(), noShort: !customer.short_address } : null);
    if (F('news').checked && customer.email) publicApi().then((api) => api.subscribe({ email: customer.email, lang: getLang(), source: 'checkout' })).catch(() => {});
    if (coupon) {
      coupon = null; // one use per mobile
      clearCoupon();
    }
    cart.clear();
    history.replaceState(null, '', `?order=${encodeURIComponent(order.no)}`);
    renderSummary();
    side.classList.remove('is-open');
    paintSumBar();
    window.scrollTo(0, 0);

    if (method === 'online' && order.total > 0) {
      // Card details go straight to Moyasar; the order is marked paid once the server confirms it.
      $('[data-pay-no]').textContent = order.no;
      $('[data-pay-amount]').textContent = formatPrice(order.total);
      show('pay');
      const host = $('[data-pay-form]');
      mountPayForm(host, { settings: storeSettings, order: { id: order.id, order_no: order.no, amount: order.total }, lang: getLang() }).catch((err) => {
        console.error(err);
        host.innerHTML = `<p class="form-msg is-error">${esc(T('ما تحمّل نموذج الدفع. طلبك محفوظ — ادفع من صفحة التتبّع أو عند الاستلام.', 'The payment form didn’t load. Your order is saved — pay from its tracking page, or on delivery.'))}</p>`;
      });
      $('[data-pay-later]').onclick = () => showDone(order, { unpaid: true });
      return;
    }
    showDone(order);
  });

  /* ------------------------------------------------------------- thank you */
  let lastDone = null;
  const showDone = (order, { unpaid = false } = {}) => {
    lastDone = [order, { unpaid }];
    paintDone(order, { unpaid });
    show('done');
    if (!reduceMotion) gsap.from($$('[data-cx-step="done"] > *'), { y: 24, opacity: 0, stagger: 0.07, duration: 0.6, ease: 'power3.out' });
  };
  const paintDone = (order, { unpaid }) => {
    const c = order.customer;
    const first = c.name.split(/\s+/)[0];
    $('[data-order-no]').textContent = order.no;
    $('[data-done-title]').textContent = T(`شكرًا يا ${first}!`, `Thank you, ${first}!`);
    const demo = storeSettings.demo_notice !== false;
    $('[data-done-status]').textContent = demo
      ? T('طلبك التجريبي انحفظ ✦', 'Your demo order is saved ✦')
      : unpaid
        ? T('طلبك محفوظ — باقي الدفع', 'Your order is saved — payment pending')
        : T('طلبك تأكّد ✦', 'Your order is confirmed ✦');
    $('[data-done-next]').textContent = demo
      ? T('تقدر تشوف صفحة التتبّع المباشر وكيف بتشتغل — محفوظ على هذا الجهاز في «طلباتي».', 'You can open the live tracking page to see how it works — it’s saved on this device under “My orders”.')
      : unpaid
        ? T('تقدر تدفع أي وقت من صفحة تتبّع الطلب، ونبدأ نجهّزه أول ما يوصلنا الدفع.', 'Pay any time from the order’s tracking page — we start preparing it as soon as it’s paid.')
        : T('بدأنا نجهّزه. تابعه مباشر خطوة بخطوة — محفوظ على هذا الجهاز في «طلباتي»، وبنتواصل معك على جوالك قبل التوصيل.', 'We’re getting it ready. Follow it live, step by step — it’s saved on this device under “My orders”, and we’ll call your mobile before delivery.');
    $('[data-track-link]').href = `track.html?order=${encodeURIComponent(order.no)}`;
    const wa = $('[data-whatsapp-link]');
    wa.hidden = !CONFIG.whatsapp;
    if (CONFIG.whatsapp) wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(orderText(order))}`;
    const addr = [
      c.name,
      c.short_address ? `${T('العنوان المختصر', 'Short address')}: ${c.short_address}` : T('موقع محدد على الخريطة', 'Pinned on the map'),
      [c.district, c.city].filter(Boolean).join(T('، ', ', ')),
      c.address,
      T('المملكة العربية السعودية', 'Saudi Arabia'),
    ].filter(Boolean);
    const rows = [
      [T('التواصل', 'Contact'), [c.phone, c.email].filter(Boolean)],
      [T('عنوان التوصيل', 'Delivery address'), addr],
      [T('طريقة الدفع', 'Payment method'), [`${t(PAY[order.method]?.short || PAY.cod.short)} · ${formatPrice(order.total)}`]],
      [T('طريقة الشحن', 'Shipping method'), [T(`توصيل لباب البيت · ${deliveryDays()} أيام عمل`, `Home delivery · ${deliveryDays()} working days`)]],
      ...(order.gift
        ? [[T('هدية', 'Gift'), [[order.gift.wrap && T('تغليف هدية', 'Gift wrapped'), order.gift.hide_price && T('بدون أسعار', 'No prices in the box')].filter(Boolean).join(' · '), order.gift.note ? T(`«${order.gift.note}»`, `“${order.gift.note}”`) : ''].filter(Boolean)]]
        : []),
    ];
    $('[data-done-details]').innerHTML = rows
      .map(([k, vals]) => `<div><dt>${esc(k)}</dt>${vals.map((v) => `<dd${/^[+\d\s]+$|@/.test(v) ? ' dir="ltr"' : ''}>${esc(v)}</dd>`).join('')}</div>`)
      .join('');
  };
  /* ------------------------------------------------------------ live state */
  const refresh = () => {
    if (placed) return renderSummary(); // the order exists; the bag was just emptied
    if (step === 'form' && !cart.count()) return show('empty');
    if (step === 'empty' && cart.count()) {
      show('form');
      renderPay();
      paintGift();
    }
    renderSummary();
  };
  // "Demo store" notes: on until the owner switches them off (dashboard → Settings → Store page).
  const paintDemo = () => document.querySelectorAll('[data-demo-note]').forEach((el) => (el.hidden = storeSettings.demo_notice === false));
  paintDemo();
  window.addEventListener('cart:change', refresh);
  window.addEventListener('catalog:change', () => {
    if (step === 'form') renderPay(), paintGift();
    paintDemo();
    refresh();
  });
  window.addEventListener('coupon:change', () => {
    // e.g. the welcome popup in another tab
    const s = savedCoupon();
    if (step === 'form' && s && s.code !== coupon?.code) applyCoupon(s.code, { quiet: true });
  });
  window.addEventListener('langchange', () => {
    if (step === 'form') renderPay(), paintGift(), where.repaint();
    paintCoupon();
    paintSumBar();
    renderSummary();
    if (step === 'pay' && placed) $('[data-pay-amount]').textContent = formatPrice(placed.total);
    if (step === 'done' && lastDone) paintDone(...lastDone);
  });

  /* ------------------------------------------------------------------ start */
  const params = new URLSearchParams(location.search);
  if (params.get('order') && !cart.count()) {
    // A refresh after the order was placed: its live tracking page is the order status page.
    location.replace(`track.html?order=${encodeURIComponent(params.get('order'))}`);
    return;
  }
  if (params.get('order')) history.replaceState(null, '', location.pathname);
  if (!cart.count()) {
    show('empty');
    renderSummary();
    return;
  }
  show('form');
  renderPay();
  paintGift();
  paintCoupon();
  paintSumBar();
  renderSummary();
  const s = savedCoupon();
  if (s) applyCoupon(s.code, { quiet: true }); // from the envelope page, the welcome popup or an earlier visit
  publicApi().then((api) => api.warmUp?.('place-order'));
}

/* ======================================================== delivery address */
const toLatinDigits = (v) => v.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const normShort = (v) => toLatinDigits(String(v || '')).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const SHORT_RE = /^[A-Z]{4}[0-9]{4}$/;

/**
 * Short national address (or "I don't know it") + a map with a draggable pin, search
 * and "use my location". With Google Maps, a typed short address is found on the map
 * automatically; city / district fill in from the pin.
 */
function initWhere(form) {
  const shortIn = $('[data-short-input]', form);
  const shortField = $('[data-short-field]', form);
  const noShort = $('[data-no-short]', form);
  const mapField = $('[data-map-field]', form);
  const canvas = $('[data-map-canvas]', form);
  const status = $('[data-map-status]', form);
  const results = $('[data-map-results]', form);
  const q = $('[data-map-q]', form);
  const latIn = $('[data-pin-lat]', form);
  const lngIn = $('[data-pin-lng]', form);
  let picker = null;
  let loading = null;
  let failed = false;
  let lookupSeq = 0;
  let lastLooked = '';
  let hits = [];
  let said = null; // [ar, en, kind] so a language switch can repaint it

  const say = (ar = '', enText = '', kind = '') => {
    said = [ar, enText, kind];
    status.textContent = T(ar, enText);
    status.dataset.kind = kind;
  };
  const pin = () => (latIn.value && lngIn.value ? { lat: Number(latIn.value), lng: Number(lngIn.value) } : null);
  const setPinValue = (p) => {
    latIn.value = p ? p.lat : '';
    lngIn.value = p ? p.lng : '';
    mapField.classList.toggle('has-pin', Boolean(p));
    if (p) mapField.classList.remove('is-invalid');
  };

  // City / district follow the pin unless the shopper typed their own.
  let geoSeq = 0;
  const fillFromPin = async (p) => {
    const seq = ++geoSeq;
    const r = await reverseGeocode(p, getLang());
    if (!r || seq !== geoSeq) return;
    for (const [input, value] of [
      [form.city, r.city],
      [form.district, r.district],
    ]) {
      if (value && (!input.value.trim() || input.dataset.auto === '1')) {
        input.value = value;
        input.dataset.auto = '1';
        input.closest('.field')?.classList.remove('is-invalid');
      }
    }
  };
  [form.city, form.district].forEach((i) => i.addEventListener('input', () => delete i.dataset.auto));

  const onPin = (p) => {
    if (!inSaudi(p)) {
      setPinValue(null);
      return say('الموقع لازم يكون داخل السعودية — حرّك الدبوس على بيتك.', 'The pin has to be in Saudi Arabia — move it onto your home.', 'error');
    }
    setPinValue(p);
    say('تمام ✓ الدبوس على موقعك — اسحبه لو يحتاج تعديل.', 'Got it ✓ Drag the pin if it needs adjusting.', 'ok');
    fillFromPin(p);
  };

  const ensureMap = () =>
    (loading ||= createPicker(canvas, {
      googleKey: storeSettings.google_maps_key || '',
      mapId: storeSettings.google_map_id || '',
      lang: getLang(),
      onPin,
    })
      .then((p) => {
        picker = p;
        const cur = pin();
        if (cur) p.setPin(cur, { zoom: 16 });
        return p;
      })
      .catch((err) => {
        console.error(err);
        failed = true;
        loading = null;
        canvas.innerHTML = `<p class="co-map-loading">${esc(T('ما تحمّلت الخريطة — اكتب وصف عنوانك تحت.', 'The map didn’t load — describe your address below.'))}</p>`;
        return null;
      }));

  const lookupShort = async (code) => {
    if (code === lastLooked) return;
    lastLooked = code;
    const seq = ++lookupSeq;
    const p = await ensureMap();
    if (!p || seq !== lookupSeq) return;
    if (p.provider !== 'google') {
      if (!pin()) say('سجّلنا عنوانك المختصر ✓ وتقدر تحدد بيتك على الخريطة عشان يوصلك المندوب أسرع (اختياري).', 'Short address saved ✓ You can also drop the pin on your home so the courier finds you faster (optional).', 'ok');
      return;
    }
    say('ندوّر على عنوانك…', 'Finding your address…');
    const hit = await p.lookupShort(code).catch(() => null);
    if (seq !== lookupSeq) return;
    if (hit) {
      p.setPin(hit, { zoom: 17 });
      setPinValue({ lat: hit.lat, lng: hit.lng });
      fillFromPin(hit);
      say('لقينا عنوانك ✓ تأكد إن الدبوس على بيتك، واسحبه لو يحتاج.', 'Found it ✓ Check the pin is on your home — drag it if needed.', 'ok');
    } else {
      say('ما لقينا هذا العنوان على الخريطة — تأكد منه، أو حدّد بيتك بالدبوس.', 'We couldn’t find that address on the map — check it, or drop the pin on your home.', 'warn');
    }
  };

  shortIn.addEventListener('input', () => {
    const v = normShort(shortIn.value);
    if (shortIn.value !== v) shortIn.value = v;
    if (SHORT_RE.test(v)) lookupShort(v);
  });

  const paint = () => {
    const off = noShort.checked;
    shortIn.required = !off;
    shortIn.disabled = off;
    shortField.classList.toggle('is-off', off);
    if (off) shortField.classList.remove('is-invalid');
    mapField.classList.toggle('is-required', off);
    $('[data-map-title]', form).textContent = off ? T('حدّد بيتك على الخريطة', 'Drop the pin on your home') : T('موقعك على الخريطة (اختياري)', 'Your location on the map (optional)');
  };
  noShort.addEventListener('change', () => {
    paint();
    if (noShort.checked && !pin()) say('ابحث عن حيّك، أو اضغط «موقعي الحالي»، أو اضغط على الخريطة واسحب الدبوس لين يصير على بيتك.', 'Search your district, tap “Use my location”, or tap the map and drag the pin onto your home.');
    if (noShort.checked) ensureMap();
  });

  /* search */
  const runSearch = async () => {
    const text = q.value.trim();
    if (text.length < 2) return;
    const p = await ensureMap();
    if (!p) return;
    results.hidden = false;
    results.innerHTML = `<li class="is-note">${esc(T('نبحث…', 'Searching…'))}</li>`;
    try {
      hits = (await p.search(text)).filter(inSaudi);
      results.innerHTML = hits.length
        ? hits.map((r, i) => `<li><button type="button" data-hit="${i}"><b>${esc(r.label)}</b><small>${esc(r.sub)}</small></button></li>`).join('')
        : `<li class="is-note">${esc(T('ما لقينا شي — جرّب اسم الحي أو معلم قريب.', 'Nothing found — try your district or a nearby landmark.'))}</li>`;
    } catch {
      results.innerHTML = `<li class="is-note">${esc(T('البحث ما اشتغل — جرّب مرة ثانية.', 'Search didn’t work — try again.'))}</li>`;
    }
  };
  $('[data-map-go]', form).addEventListener('click', runSearch);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runSearch();
    }
  });
  results.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hit]');
    if (!b || !picker) return;
    const r = hits[Number(b.dataset.hit)];
    results.hidden = true;
    picker.setPin(r, { zoom: 17 });
    onPin({ lat: r.lat, lng: r.lng });
    say('قرّبنا لك ✓ الحين اسحب الدبوس على بيتك بالضبط.', 'Zoomed in ✓ Now drag the pin onto your exact home.', 'ok');
  });

  /* use my location */
  $('[data-locate]', form).addEventListener('click', async () => {
    if (!navigator.geolocation) return say('جهازك ما يدعم تحديد الموقع — حدّده على الخريطة.', 'Your device can’t share its location — use the map.', 'warn');
    say('نحدد موقعك…', 'Finding you…');
    const p = await ensureMap();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: Math.round(pos.coords.latitude * 1e6) / 1e6, lng: Math.round(pos.coords.longitude * 1e6) / 1e6 };
        p?.setPin(pt, { zoom: 17 });
        onPin(pt);
      },
      () => say('ما قدرنا نوصل لموقعك — اسمح للمتصفح بالموقع، أو حدّده على الخريطة.', 'We couldn’t get your location — allow it in your browser, or use the map.', 'warn'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });

  return {
    open() {
      paint();
      ensureMap().then((p) => p && setTimeout(() => p.resize(), 50));
    },
    repaint() {
      paint();
      if (said) say(...said);
    },
    /** Details saved on this device from an earlier order. */
    prefill(s) {
      if (s.noShort) noShort.checked = true;
      else if (s.short_address) shortIn.value = normShort(s.short_address);
      if (s.pin && inSaudi(s.pin)) setPinValue({ lat: Number(s.pin.lat), lng: Number(s.pin.lng) });
      paint();
    },
    /** Short address, or — when the shopper doesn't know it — a pin (or a written address if the map failed). */
    validate() {
      let ok = true;
      if (!noShort.checked && !SHORT_RE.test(normShort(shortIn.value))) {
        shortField.classList.add('is-invalid');
        ok = false;
      }
      if (noShort.checked && !pin() && !(failed && form.address.value.trim())) {
        mapField.classList.add('is-invalid');
        ok = false;
      }
      return ok;
    },
    payload() {
      return { short_address: noShort.checked ? null : normShort(shortIn.value) || null, pin: pin() };
    },
  };
}

/* ======================================================================= boot */
(async () => {
  // A focused page: no intro loader, no smooth-scroll — native scrolling for forms and the map.
  document.documentElement.classList.remove('is-loading');
  initUI();
  initPageTransitions();
  initCheckoutPage();
  await document.fonts?.ready;
  await runLoader();
})();

