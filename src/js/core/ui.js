import { gsap, lenis, lockScroll, reduceMotion, resplit, ScrollTrigger } from './motion.js';
import { cart } from './cart.js';
import { CONFIG, PRODUCTS } from '../data.js';
import { applyLang, formatPrice, getLang, setLang, t, ui } from './i18n.js';
import { publicApi } from '../backend/public.js';
import { storeSettings, syncCatalog } from './store.js';
import { rememberOrder } from './orders.js';
import { clearCoupon, couponDiscount, couponLabel, couponMessage, savedCoupon, saveCoupon } from './coupon.js';
import { createPicker, inSaudi, reverseGeocode } from './map-picker.js';
import { mountPayForm, onlineReady } from './pay.js';
import { favs } from './favs.js';
import { initSearch } from './search.js';
import { initExtras, payMarksHTML } from './extras.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export { $, $$, esc };

/* ----------------------------------------------------------------- header */
function initHeader() {
  const header = $('[data-header]');
  if (!header) return;
  markNav();
  window.addEventListener('shop:filter', markNav);
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    const menuOpen = document.body.classList.contains('menu-open');
    header.classList.toggle('is-hidden', !menuOpen && y > 160 && y > lastY + 2);
    if (y < lastY - 2 || y < 160) header.classList.remove('is-hidden');
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

/** Underline the header link for this page (on the shop: the category being shown). */
function markNav() {
  const page = document.body.dataset.page;
  const type = page === 'shop' ? new URLSearchParams(location.search).get('type') : null;
  $$('[data-nav], [data-nav-type]', $('[data-header]')).forEach((a) => {
    const on = type ? a.dataset.navType === type : a.dataset.nav === page;
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
}

/* ------------------------------------------------------------------- menu */
function initMenu() {
  const btn = $('[data-menu-toggle]');
  const menu = $('[data-menu]');
  if (!btn || !menu) return;
  const links = $$('[data-menu-link]', menu);
  const open = () => {
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    lockScroll(true);
    if (!reduceMotion) {
      gsap.fromTo(menu, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: 0.8, ease: 'expo.inOut' });
      gsap.fromTo(links, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.25 });
    }
  };
  const close = () => {
    btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    lockScroll(false);
    if (reduceMotion) {
      menu.hidden = true;
      return;
    }
    gsap.to(menu, { clipPath: 'circle(0% at 92% 4%)', duration: 0.6, ease: 'expo.inOut', onComplete: () => (menu.hidden = true) });
  };
  btn.addEventListener('click', () => (btn.getAttribute('aria-expanded') === 'true' ? close() : open()));
  links.forEach((a) => a.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') close();
  });
}

/* ----------------------------------------------------------------- toasts */
export function toast(message, { img, action } = {}) {
  const wrap = $('[data-toasts]');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ''}<p>${esc(message)}</p>`;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--sm';
    b.textContent = action.label;
    b.addEventListener('click', () => {
      action.onClick();
      dismiss();
    });
    el.append(b);
  }
  wrap.append(el);
  const dismiss = () => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 360);
  };
  setTimeout(dismiss, 4200);
}

/* -------------------------------------------------------------- favourites */
function paintFavs() {
  const n = favs.count();
  $$('[data-fav-count]').forEach((el) => {
    el.textContent = n;
    el.classList.toggle('has-items', n > 0);
  });
  $$('[data-fav]').forEach((b) => {
    const on = favs.has(b.dataset.fav);
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('use')?.setAttribute('href', on ? '#i-heart-fill' : '#i-heart');
  });
}
function initFavs() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const p = PRODUCTS.find((x) => x.id === b.dataset.fav);
    const on = favs.toggle(b.dataset.fav);
    if (on && !reduceMotion) gsap.fromTo(b, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    const en = getLang() === 'en';
    toast(on ? (en ? 'Saved to favourites ♥' : 'انحفظت في المفضلة ♥') : en ? 'Removed from favourites' : 'انشالت من المفضلة', {
      img: p?.imgs[0],
      action: on ? { label: en ? 'View' : 'شوفها', onClick: () => (location.href = 'shop.html?type=fav') } : null,
    });
  });
  window.addEventListener('favs:change', paintFavs);
  window.addEventListener('catalog:change', paintFavs);
  paintFavs();
}

/* ------------------------------------------------------------------- cart */
/** "Add 45 SAR more for free delivery" — only when the owner set both a fee and a threshold. */
function paintFreeShip(sub) {
  const el = $('[data-freeship]');
  if (!el) return;
  const fee = Number(storeSettings.shipping_fee) || 0;
  const free = Number(storeSettings.free_shipping_over) || 0;
  el.hidden = !(fee > 0 && free > 0 && sub > 0);
  if (el.hidden) return;
  const left = Math.max(0, free - sub);
  const en = getLang() === 'en';
  el.classList.toggle('is-free', left === 0);
  el.innerHTML = `<p><svg aria-hidden="true"><use href="#i-truck"/></svg><span>${
    left
      ? en
        ? `Add <b class="num">${formatPrice(left)}</b> more for free delivery`
        : `أضف <b class="num">${formatPrice(left)}</b> وتوصيلك مجاني`
      : en
        ? 'Your delivery is free ✦'
        : 'توصيلك صار مجاني ✦'
  }</span></p><i class="freeship-bar" style="--p:${Math.min(100, Math.round((sub / free) * 100))}%"></i>`;
}

/** "Complete the look": a hoodie in the bag suggests its sirwal, a sirwal suggests a hoodie. */
function lookSuggestions() {
  const inBag = new Set(cart.lines.map((l) => l.pid));
  const bagged = cart.lines.map((l) => PRODUCTS.find((p) => p.id === l.pid)).filter(Boolean);
  const has = (type) => bagged.some((p) => p.type === type);
  const want = has('hoodie') && !has('sirwal') ? 'sirwal' : has('sirwal') && !has('hoodie') ? 'hoodie' : !has('hoodie') && has('set') ? 'hoodie' : null;
  if (!want) return [];
  const pool = PRODUCTS.filter((p) => p.type === want && !inBag.has(p.id) && !p.hidden && !soldOutAll(p));
  // Hoodie S0n and sirwal B0n were designed as a pair: put the partner of what's in the bag first.
  const partnerIdx = bagged
    .filter((p) => p.type !== want && p.type !== 'set')
    .map((p) => PRODUCTS.filter((x) => x.type === p.type).indexOf(p));
  const same = PRODUCTS.filter((p) => p.type === want);
  pool.sort((a, b) => (partnerIdx.includes(same.indexOf(b)) ? 1 : 0) - (partnerIdx.includes(same.indexOf(a)) ? 1 : 0));
  return pool.slice(0, 3);
}
const soldOutAll = (p) => p.soldOut || (p.stock && Object.values(p.stock).every((v) => Number(v) <= 0));
function crossSellHTML() {
  const list = lookSuggestions();
  if (!list.length) return '';
  const en = getLang() === 'en';
  return `<section class="xsell" aria-label="${en ? 'Complete the look' : 'كمّل اللوك'}">
    <p class="xsell-h">${en ? 'Complete the look' : 'كمّل اللوك'}<small>${en ? 'Pieces that go with your bag' : 'قطع تمشي مع اللي في سلتك'}</small></p>
    <div class="xsell-row">${list
      .map(
        (p) => `<button type="button" class="xsell-item" data-xsell="${p.id}">
        <span class="xsell-img"><img src="${esc(p.imgs[0])}" alt="" loading="lazy"></span>
        <span class="xsell-txt"><b>${esc(t(p.name))}</b><small class="num">${formatPrice(p.price)}</small></span>
        <i class="xsell-add" aria-hidden="true"><svg><use href="#i-plus"/></svg></i>
        <span class="sr-only">${en ? 'Add' : 'أضف'}</span>
      </button>`,
      )
      .join('')}</div>
  </section>`;
}

const optionText = (o) => `${t(o.label)}: ${typeof o.value === 'object' ? t(o.value) : o.value}`;

function renderCart() {
  const linesEl = $('[data-cart-lines]');
  const foot = $('[data-cart-foot]');
  const count = cart.count();
  $$('[data-cart-count]').forEach((el) => {
    const prev = el.textContent;
    el.textContent = count;
    el.classList.toggle('has-items', count > 0);
    if (prev !== String(count) && el.classList.contains('bag-count')) {
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    }
  });
  if (!linesEl) return;
  $('[data-cart-subtotal]').textContent = formatPrice(cart.subtotal());
  paintFreeShip(cart.subtotal());
  const saved = savedCoupon();
  const note = $('[data-drawer-coupon]');
  if (note) {
    note.hidden = !saved;
    if (saved) note.lastElementChild.textContent = getLang() === 'en' ? `${couponLabel(saved)} with ${saved.code} — applied at checkout` : `${couponLabel(saved)} بكود ${saved.code} — يتطبق عند إتمام الطلب`;
  }
  foot.hidden = count === 0;
  if (!count) {
    linesEl.innerHTML = `<div class="cart-empty"><svg aria-hidden="true"><use href="#zooot-logo"/></svg><p>${esc(ui('emptyBag'))}</p><a class="btn btn--sm" href="shop.html">${esc(getLang() === 'en' ? 'Shop DROP 001' : 'تسوّق DROP 001')}</a></div>`;
    return;
  }
  linesEl.innerHTML = cart.lines
    .map(
      (l) => `
    <div class="cart-line" data-key="${esc(l.key)}">
      <div class="cart-line-img${l.imgBg ? ' is-print' : ''}"${l.imgBg ? ` style="background:${esc(l.imgBg)}"` : ''}><img src="${esc(l.img)}" alt="" loading="lazy"></div>
      <div>
        <p class="cart-line-name">${esc(t(l.name))}</p>
        <div class="cart-line-opts">${(l.options || [])
          .map((o) => `<span>${o.swatch ? `<i class="sw" style="--c:${esc(o.swatch)}"></i> ` : ''}${esc(optionText(o))}</span>`)
          .join('')}</div>
      </div>
      <div class="cart-line-side">
        <span class="cart-line-price">${formatPrice(l.price * l.qty)}</span>
        <div class="qty" role="group" aria-label="${esc(ui('qty'))}">
          <button type="button" data-qty="-1" aria-label="-"><svg><use href="#i-${l.qty > 1 ? 'minus' : 'trash'}"/></svg></button>
          <output>${l.qty}</output>
          <button type="button" data-qty="1" aria-label="+"><svg><use href="#i-plus"/></svg></button>
        </div>
      </div>
    </div>`,
    )
    .join('') + crossSellHTML();
}

let lastFocus = null;
export function openCart() {
  const drawer = $('[data-cart-drawer]');
  if (!drawer || !drawer.hidden) return;
  lastFocus = document.activeElement;
  drawer.hidden = false;
  lockScroll(true);
  const panel = $('.drawer-panel', drawer);
  const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
  if (!reduceMotion) {
    gsap.fromTo($('.drawer-scrim', drawer), { opacity: 0 }, { opacity: 1, duration: 0.4 });
    gsap.fromTo(panel, { xPercent: dir * 110 }, { xPercent: 0, duration: 0.7, ease: 'expo.out' });
    gsap.from($$('.cart-line, .cart-empty', drawer), { x: dir * 40, opacity: 0, duration: 0.6, stagger: 0.05, delay: 0.15, ease: 'power3.out' });
  }
  panel.focus();
}
export function closeCart() {
  const drawer = $('[data-cart-drawer]');
  if (!drawer || drawer.hidden) return;
  const panel = $('.drawer-panel', drawer);
  const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
  const finish = () => {
    drawer.hidden = true;
    lockScroll(false);
    lastFocus?.focus?.();
  };
  if (reduceMotion) return finish();
  gsap.to($('.drawer-scrim', drawer), { opacity: 0, duration: 0.35 });
  gsap.to(panel, { xPercent: dir * 110, duration: 0.5, ease: 'expo.in', onComplete: finish });
}

/** Add to cart + feedback. Item shape: see cart.js. */
export function addToCart(item) {
  cart.add(item);
  toast(`${ui('added')} — ${t(item.name)}`, { img: item.img, action: { label: ui('viewBag'), onClick: openCart } });
}

function initCart() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cart-open]')) openCart();
    if (e.target.closest('[data-cart-close]')) closeCart();
    const x = e.target.closest('[data-xsell]');
    if (x) import('../components/productCard.js').then((m) => m.openQuickSheet(PRODUCTS.find((p) => p.id === x.dataset.xsell)));
    const q = e.target.closest('[data-qty]');
    if (q) {
      const line = q.closest('[data-key]');
      const l = cart.lines.find((x) => x.key === line.dataset.key);
      if (l) cart.setQty(l.key, l.qty + Number(q.dataset.qty));
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
  });
  $('[data-cart-lines]')?.setAttribute('data-lenis-prevent', '');
  window.addEventListener('cart:change', renderCart);
  window.addEventListener('langchange', renderCart);
  window.addEventListener('coupon:change', renderCart);
  window.addEventListener('catalog:change', renderCart);
  renderCart();
}

/* --------------------------------------------------------------- checkout */
function validate(form) {
  let ok = true;
  $$('input, textarea', form).forEach((input) => {
    const valid = input.checkValidity();
    input.closest('.field')?.classList.toggle('is-invalid', !valid);
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) ok = false;
  });
  return ok;
}

function orderText(order) {
  const L = getLang() === 'en';
  const lines = order.lines.map((l) => `• ${t(l.name)} ×${l.qty}${l.options?.length ? ` (${l.options.map(optionText).join(' · ')})` : ''} — ${formatPrice(l.price * l.qty)}`);
  return [
    L ? `ZOOOT order ${order.no}` : `طلب زوووط ${order.no}`,
    ...lines,
    `${L ? 'Total' : 'المجموع'}: ${formatPrice(order.total)}`,
    `${L ? 'Name' : 'الاسم'}: ${order.customer.name}`,
    `${L ? 'Mobile' : 'الجوال'}: ${order.customer.phone}`,
    `${L ? 'Address' : 'العنوان'}: ${[order.customer.short_address, order.customer.city, order.customer.district, order.customer.address].filter(Boolean).join(' — ')}`,
    ...(order.customer.pin ? [`${L ? 'Location' : 'الموقع'}: https://maps.google.com/?q=${order.customer.pin.lat},${order.customer.pin.lng}`] : []),
  ].join('\n');
}

const PAY_HINTS = {
  online: { ar: 'ادفع الحين بأمان عن طريق «ميسّر»', en: 'Pay now, securely through Moyasar', icon: 'i-card' },
  cod: { ar: 'ادفع للمندوب لما يوصلك طلبك', en: 'Pay the courier when your order arrives', icon: 'i-cash' },
};

const PAY_LABELS = {
  online: { ar: 'Apple Pay · مدى · بطاقة', en: 'Apple Pay · mada · card' },
  cod: { ar: 'الدفع عند الاستلام', en: 'Cash on delivery' },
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

function checkoutError(err) {
  const en = getLang() === 'en';
  const msg = String(err?.message || err);
  if (msg.startsWith('out_of_stock')) {
    const [, pid, size] = msg.split(':');
    const line = cart.lines.find((l) => l.pid === pid);
    const name = line ? t(line.name) : '';
    syncCatalog(true);
    return en ? `Sorry — ${name}${size && size !== 'ONE' ? ` (${size})` : ''} just sold out. Remove it from your bag to continue.` : `للأسف ${name}${size && size !== 'ONE' ? ` (${size})` : ''} نفد للتو — احذفه من السلة وكمّل.`;
  }
  if (couponMessage(msg)) return couponMessage(msg);
  if (msg === 'invalid_phone') return en ? 'Check your mobile number.' : 'تأكد من رقم الجوال.';
  if (msg === 'invalid_email') return en ? 'Check your email.' : 'تأكد من البريد.';
  if (msg === 'invalid_address') return en ? 'Add your city and your short address or map pin.' : 'اكتب المدينة وعنوانك المختصر أو حدّد موقعك على الخريطة.';
  if (msg === 'invalid_short_address') return en ? 'Check your short address: 4 letters then 4 numbers.' : 'تأكد من العنوان المختصر: ٤ حروف بعدها ٤ أرقام.';
  if (msg === 'invalid_pin') return en ? 'Move the map pin onto your home in Saudi Arabia.' : 'حرّك الدبوس على بيتك داخل السعودية.';
  return en ? 'We could not send your order — please try again.' : 'ما قدرنا نرسل طلبك — جرّب مرة ثانية.';
}

function initCheckout() {
  const dialog = $('[data-checkout]');
  if (!dialog) return;
  const form = $('[data-checkout-form]', dialog);
  const msg = $('[data-form-msg]', form);
  const stepForm = $('[data-step="form"]', dialog);
  const stepDone = $('[data-step="done"]', dialog);
  const stepPay = $('[data-step="pay"]', dialog);
  const en = () => getLang() === 'en';
  const where = initWhere(form);

  /* ---- gift option (owner can switch it off; wrap fee 0 = free) */
  const gBox = $('[data-gift]', form);
  const giftFee = () => Math.max(0, Number(storeSettings.gift_wrap_fee) || 0);
  const giftOn = () => !gBox.hidden && $('[data-gift-toggle]', gBox).checked;
  const giftWrapFee = () => (giftOn() && form.gift_wrap.checked ? giftFee() : 0);
  const paintGift = () => {
    gBox.hidden = storeSettings.gift_on === false || String(storeSettings.gift_on) === 'false';
    $('[data-gift-body]', gBox).hidden = !giftOn();
    $('[data-gift-fee]', gBox).textContent = `(${giftFee() ? formatPrice(giftFee()) : en() ? 'free' : 'مجاني'})`;
    $('[data-gift-cod]', gBox).hidden = form.payment_method?.value !== 'cod';
    $('[data-gift-count]', gBox).textContent = form.gift_note.value.length;
  };
  gBox.addEventListener('change', () => (paintGift(), renderSummary()));
  form.gift_note.addEventListener('input', () => ($('[data-gift-count]', gBox).textContent = form.gift_note.value.length));
  $('[data-pay-opts]', form).addEventListener('change', paintGift);

  // Online payment shows once the owner connected Moyasar (publishable key in the dashboard).
  const payMethods = () => {
    const on = (storeSettings.payment_methods || ['cod']).filter((m) => m === 'cod' || (m === 'online' && onlineReady(storeSettings)));
    return on.length ? ['online', 'cod'].filter((m) => on.includes(m)) : ['cod'];
  };

  const renderPay = () => {
    const methods = payMethods();
    const current = methods.includes(form.payment_method?.value) ? form.payment_method.value : methods[0];
    $('[data-pay-opts]', form).innerHTML = methods
      .map((m) => {
        const hint = PAY_HINTS[m];
        return `<label class="pay-opt"><input type="radio" name="payment_method" value="${m}" ${m === current ? 'checked' : ''} required><span>${
          hint ? `<svg aria-hidden="true"><use href="#${hint.icon}"/></svg>` : ''
        }<b>${esc(t(PAY_LABELS[m]))}</b>${hint ? `<small>${esc(t(hint))}</small>` : ''}</span></label>`;
      })
      .join('');
    $('[data-trust-cod]', dialog).hidden = !methods.includes('cod');
  };

  const renderSummary = () => {
    const sub = cart.subtotal();
    const ship = shippingFor(sub);
    const n = cart.count();
    $('[data-checkout-summary]', dialog).innerHTML = `
      <p class="co-review-head"><b>${en() ? 'Your order' : 'طلبك'}</b><span>${en() ? `${n} ${n === 1 ? 'piece' : 'pieces'}` : n === 1 ? 'قطعة وحدة' : n === 2 ? 'قطعتين' : n <= 10 ? `${n} قطع` : `${n} قطعة`}</span></p>
      <ul class="co-lines">${cart.lines
        .map(
          (l) => `<li>
            <span class="co-line-img"${l.imgBg ? ` style="background:${esc(l.imgBg)}"` : ''}>${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy">` : ''}${l.qty > 1 ? `<i class="num">${l.qty}</i>` : ''}</span>
            <span class="co-line-name"><b>${esc(t(l.name))}</b><small>${esc((l.options || []).map((o) => (typeof o.value === 'object' ? t(o.value) : o.value)).join(' · '))}</small></span>
            <span class="num">${formatPrice(l.price * l.qty)}</span>
          </li>`,
        )
        .join('')}</ul>`;
    // Preview only — the server prices the coupon again when the order is placed.
    const off = coupon && sub >= coupon.min_subtotal ? couponDiscount(coupon, sub) : 0;
    if (coupon && !off) {
      cMsg.textContent = couponMessage(`coupon_min:${coupon.min_subtotal}`);
      cMsg.classList.add('is-error');
    } else if (coupon && cMsg.classList.contains('is-error')) {
      cMsg.textContent = '';
      cMsg.classList.remove('is-error');
    }
    const wrap = giftWrapFee();
    const total = Math.max(0, sub - off + ship) + wrap;
    $('[data-checkout-totals]', dialog).innerHTML =
      `<div><span>${en() ? 'Subtotal' : 'المجموع الفرعي'}</span><span class="num">${formatPrice(sub)}</span></div>` +
      (off ? `<div class="co-off"><span>${esc(couponLabel(coupon))} <b dir="ltr">${esc(coupon.code)}</b></span><span class="num">−${formatPrice(off)}</span></div>` : '') +
      `<div><span>${en() ? 'Shipping' : 'الشحن'}</span><span class="num">${ship ? formatPrice(ship) : en() ? 'Free' : 'مجاني'}</span></div>` +
      (giftOn() && form.gift_wrap.checked ? `<div><span>🎁 ${en() ? 'Gift wrap' : 'تغليف هدية'}</span><span class="num">${wrap ? formatPrice(wrap) : en() ? 'Free' : 'مجاني'}</span></div>` : '') +
      `<div class="total"><span>${en() ? 'Total' : 'الإجمالي'}</span><span class="num">${formatPrice(total)}</span></div>`;
    $('[data-co-total]', form).textContent = formatPrice(total);
  };

  /* ---- discount code */
  let coupon = null; // { code, kind, value, min_subtotal } once the server accepted it
  const cBox = $('[data-coupon]', form);
  const cInput = $('[data-coupon-input]', cBox);
  const cMsg = $('[data-coupon-msg]', cBox);
  const paintCoupon = () => {
    $('[data-coupon-on]', cBox).hidden = !coupon;
    $('[data-coupon-toggle]', cBox).hidden = Boolean(coupon);
    if (coupon) {
      $('[data-coupon-form]', cBox).hidden = true;
      $('[data-coupon-code]', cBox).textContent = coupon.code;
      $('[data-coupon-label]', cBox).textContent = couponLabel(coupon);
    }
  };
  const applyCoupon = async (code, { quiet = false } = {}) => {
    code = String(code || '').trim().toUpperCase();
    if (!code) return;
    const btn = $('[data-coupon-apply]', cBox);
    btn.classList.add('is-busy');
    cMsg.classList.remove('is-error');
    if (!quiet) cMsg.textContent = '';
    try {
      const api = await publicApi();
      const c = await api.checkCoupon({ code, phone: form.phone.value.trim() || null, subtotal: cart.subtotal() });
      coupon = { code: c.code, kind: c.kind, value: Number(c.value), min_subtotal: Number(c.min_subtotal) || 0 };
      saveCoupon(coupon);
      cMsg.textContent = en() ? `Applied — ${couponLabel(coupon)} ✦` : `تم — ${couponLabel(coupon)} ✦`;
    } catch (err) {
      coupon = null;
      if (quiet) clearCoupon(); // a saved code that no longer works (expired, used) just goes away
      else {
        cMsg.textContent = couponMessage(err) || (en() ? 'Couldn’t check the code — try again.' : 'ما قدرنا نتحقق من الكود — جرّب مرة ثانية.');
        cMsg.classList.add('is-error');
      }
    } finally {
      btn.classList.remove('is-busy');
      paintCoupon();
      renderSummary();
    }
  };
  cBox.addEventListener('click', (e) => {
    if (e.target.closest('[data-coupon-toggle]')) {
      const f = $('[data-coupon-form]', cBox);
      f.hidden = !f.hidden;
      e.target.closest('[data-coupon-toggle]').setAttribute('aria-expanded', String(!f.hidden));
      if (!f.hidden) cInput.focus();
    }
    if (e.target.closest('[data-coupon-apply]')) applyCoupon(cInput.value);
    if (e.target.closest('[data-coupon-remove]')) {
      coupon = null;
      clearCoupon();
      cInput.value = '';
      cMsg.textContent = '';
      paintCoupon();
      renderSummary();
    }
  });
  // Enter in the code box applies the code instead of placing the order.
  cInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCoupon(cInput.value);
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-checkout-open]')) {
      if (!cart.count()) return;
      closeCart();
      stepForm.hidden = false;
      stepDone.hidden = true;
      msg.textContent = '';
      renderPay();
      paintGift();
      cMsg.textContent = '';
      const saved = savedCoupon();
      if (saved && saved.code !== coupon?.code) {
        coupon = null;
        applyCoupon(saved.code, { quiet: true }); // from the envelope page or an earlier visit
      }
      paintCoupon();
      renderSummary();
      publicApi().then((api) => api.warmUp?.('place-order'));
      stepPay.hidden = true;
      setTimeout(() => {
        dialog.showModal();
        lockScroll(true);
        where.open();
      }, reduceMotion ? 0 : 420);
    }
    if (e.target.closest('[data-checkout-close]')) dialog.close();
    const flip = e.target.closest('[data-flip]');
    if (flip) flip.setAttribute('aria-pressed', String(flip.getAttribute('aria-pressed') !== 'true'));
  });
  window.addEventListener('catalog:change', () => dialog.open && !stepForm.hidden && (renderPay(), paintGift(), renderSummary()));
  window.addEventListener('langchange', () => dialog.open && !stepForm.hidden && (renderPay(), paintGift(), paintCoupon(), renderSummary(), where.repaint()));
  window.addEventListener('cart:change', () => dialog.open && !stepForm.hidden && renderSummary());
  dialog.addEventListener('close', () => lockScroll(false));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  form.addEventListener('input', (e) => {
    const f = e.target.closest('.field');
    if (f?.classList.contains('is-invalid') && e.target.checkValidity()) f.classList.remove('is-invalid');
  });

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return; // a second tap while the first is on its way
    msg.classList.remove('is-error');
    const fieldsOk = validate(form);
    if (!where.validate() || !fieldsOk) {
      msg.textContent = ui('invalid');
      msg.classList.add('is-error');
      const bad = $('.field.is-invalid', form);
      bad?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      ($('[aria-invalid="true"]', bad || form) || $('[data-map-q]', bad || form))?.focus({ preventScroll: true });
      return;
    }
    const data = { ...Object.fromEntries(new FormData(form)), ...where.payload() };
    const lines = cart.lines.map((l) => ({ ...l }));
    const submit = $('button[type="submit"]', form);
    sending = true;
    submit.classList.add('is-busy');
    form.classList.add('is-sending');
    form.setAttribute('aria-busy', 'true');
    // Keep the shopper informed while the server reserves stock (a cold start can take a few seconds).
    const progress = [
      [0, en() ? 'Placing your order securely…' : 'نثبّت طلبك بأمان…'],
      [3500, en() ? 'Checking stock and reserving your pieces…' : 'نتأكد من المخزون ونحجز قطعك…'],
      [9000, en() ? 'Almost there — please keep this page open.' : 'لحظات بس — خلّ الصفحة مفتوحة.'],
    ].map(([ms, text]) => setTimeout(() => (msg.textContent = text), ms));
    const settle = () => {
      progress.forEach(clearTimeout);
      sending = false;
      submit.classList.remove('is-busy');
      form.classList.remove('is-sending');
      form.removeAttribute('aria-busy');
    };
    let placed;
    try {
      const api = await publicApi();
      placed = await api.placeOrder({
        customer_name: data.name.trim(),
        customer_phone: data.phone.trim(),
        customer_email: data.email?.trim() || null,
        city: data.city.trim(),
        district: data.district?.trim() || null,
        address: data.address?.trim() || null,
        short_address: data.short_address,
        pin: data.pin,
        payment_method: data.payment_method || payMethods()[0] || 'cod',
        coupon: coupon?.code || null,
        gift: giftOn() ? { wrap: form.gift_wrap.checked, note: form.gift_note.value.trim() || null, hide_price: form.gift_hide.checked } : null,
        lang: getLang(),
        items: lines.map(toItem),
      });
    } catch (err) {
      console.error(err);
      settle();
      msg.textContent = checkoutError(err);
      msg.classList.add('is-error');
      return;
    }
    settle();
    msg.textContent = '';
    const order = { no: placed.order_no, lines, total: Number(placed.total), customer: data };
    $('[data-order-no]', dialog).textContent = order.no;
    $('[data-track-link]', dialog).href = `track.html?order=${encodeURIComponent(order.no)}`;
    const payOnline = data.payment_method === 'online' && order.total > 0;
    const wa = $('[data-whatsapp-link]', dialog);
    if (CONFIG.whatsapp) {
      wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(orderText(order))}`;
      wa.hidden = false;
    } else wa.hidden = true;
    // Emails only go out once Resend is set up, so promise what's always true: live tracking on this device.
    $('[data-checkout-next]', dialog).textContent = payOnline
      ? en()
        ? 'Your order is saved — you can pay any time from its tracking page (“My orders”).'
        : 'طلبك محفوظ — تقدر تدفع أي وقت من صفحة تتبّعه («طلباتي»).'
      : en()
        ? 'Your order is saved on this device — follow it live from “My orders”, no typing needed.'
        : 'طلبك محفوظ على هذا الجهاز — تابعه مباشر من «طلباتي» بدون ما تكتب شي.';
    rememberOrder(order.no, data.phone.trim());
    if (coupon) {
      coupon = null; // one use per mobile
      clearCoupon();
      paintCoupon();
    }
    cart.clear();
    form.reset();
    paintGift();
    where.reset();
    stepForm.hidden = true;
    if (payOnline) {
      // Card details go straight to Moyasar; the order is marked paid once the server confirms it.
      $('[data-pay-no]', dialog).textContent = order.no;
      $('[data-pay-amount]', dialog).textContent = formatPrice(order.total);
      stepPay.hidden = false;
      dialog.scrollTop = 0;
      const host = $('[data-pay-form]', dialog);
      mountPayForm(host, { settings: storeSettings, order: { id: placed.id, order_no: order.no, amount: order.total }, lang: getLang() }).catch((err) => {
        console.error(err);
        host.innerHTML = `<p class="form-msg is-error">${esc(en() ? 'The payment form didn’t load. Your order is saved — pay from its tracking page, or pay on delivery.' : 'ما تحمّل نموذج الدفع. طلبك محفوظ — ادفع من صفحة التتبّع أو عند الاستلام.')}</p>`;
      });
      return;
    }
    showDone();
  });

  const showDone = () => {
    stepPay.hidden = true;
    stepDone.hidden = false;
    if (!reduceMotion) gsap.from(stepDone.children, { y: 30, opacity: 0, stagger: 0.07, duration: 0.7, ease: 'power3.out' });
    setTimeout(() => $('[data-flip]', dialog)?.setAttribute('aria-pressed', 'true'), 1400);
  };
  $('[data-pay-later]', dialog).addEventListener('click', showDone);
}

/* ------------------------------------------------------- delivery address */
const toLatinDigits = (v) => v.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const normShort = (v) => toLatinDigits(String(v || '')).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const SHORT_RE = /^[A-Z]{4}[0-9]{4}$/;

/**
 * Checkout section 2: short national address (or "I don't know it") + a map with a
 * draggable pin, search and "use my location". With Google Maps, a typed short address
 * is found on the map automatically; city / district fill in from the pin.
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
  const T = (ar, en) => (getLang() === 'en' ? en : ar);
  let picker = null;
  let loading = null;
  let failed = false;
  let lookupSeq = 0;
  let lastLooked = '';
  let hits = [];
  let said = null; // [ar, en, kind] so a language switch can repaint it

  const say = (ar = '', en = '', kind = '') => {
    said = [ar, en, kind];
    status.textContent = T(ar, en);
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
    reset() {
      setPinValue(null);
      lastLooked = '';
      hits = [];
      results.hidden = true;
      say();
      noShort.checked = false;
      delete form.city.dataset.auto;
      delete form.district.dataset.auto;
      paint();
    },
  };
}

/* ------------------------------------------------------------- newsletter */
function initNewsletter() {
  $$('[data-newsletter]').forEach((form) => {
    const msg = $('[data-form-msg]', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('input[type="email"]', form);
      const ok = input.checkValidity() && input.value.trim();
      form.classList.toggle('is-invalid', !ok);
      msg.classList.toggle('is-error', !ok);
      if (!ok) {
        msg.textContent = ui('emailInvalid');
        input.focus();
        return;
      }
      msg.textContent = ui('sending');
      try {
        const api = await publicApi();
        const res = await api.subscribe({ email: input.value.trim(), lang: getLang(), source: form.dataset.source || 'footer' });
        msg.textContent = res?.is_new === false ? (getLang() === 'en' ? 'You’re already on the list ✦' : 'أنت أصلًا من الزوووطة ✦') : ui('joined');
        form.reset();
        if (!reduceMotion) gsap.fromTo(msg, { scale: 0.8 }, { scale: 1, ease: 'back.out(3)', duration: 0.5 });
      } catch (err) {
        msg.classList.add('is-error');
        msg.textContent = String(err?.message).startsWith('invalid_email') ? ui('emailInvalid') : getLang() === 'en' ? 'Something went wrong — try again.' : 'صار خطأ — جرّب مرة ثانية.';
      }
    });
  });
}

/* --------------------------------------------------------------- language */
function initLangToggle() {
  $$('[data-lang-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const next = getLang() === 'ar' ? 'en' : 'ar';
      const swap = () => {
        setLang(next);
        resplit();
        ScrollTrigger.refresh();
      };
      if (reduceMotion) return swap();
      const wipe = $('[data-wipe]');
      gsap
        .timeline()
        .fromTo(wipe, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: 'expo.inOut' })
        .add(swap)
        .to(wipe, { yPercent: -100, duration: 0.6, ease: 'expo.inOut', delay: 0.1 });
    }),
  );
}

function initMisc() {
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
  $$('[data-social]').forEach((a) => {
    const url = CONFIG.socials[a.dataset.social];
    if (url) a.href = url;
  });
}

export function initUI() {
  applyLang();
  syncCatalog();
  initHeader();
  initMenu();
  initFavs();
  initSearch();
  initExtras();
  initCart();
  initCheckout();
  initNewsletter();
  initLangToggle();
  initMisc();
}

export { lenis };
