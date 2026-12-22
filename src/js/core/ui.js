import { gsap, lenis, lockScroll, reduceMotion, resplit, ScrollTrigger } from './motion.js';
import { cart } from './cart.js';
import { CONFIG, PRODUCTS } from '../data.js';
import { smallPic } from './links.js';
import { applyLang, formatPrice, getLang, setLang, t, ui } from './i18n.js';
import { publicApi } from '../backend/public.js';
import { storeSettings, syncCatalog } from './store.js';
import { couponLabel, savedCoupon } from './coupon.js';
import { favs } from './favs.js';
import { initSearch } from './search.js';
import { initExtras } from './extras.js';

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
        <span class="xsell-img"><img src="${esc(smallPic(p.imgs[0]) || p.imgs[0])}" alt="" loading="lazy"></span>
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
    if (e.target.closest('[data-checkout-open]') && !cart.count()) e.preventDefault(); // nothing to check out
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
  // "Return to bag" from the checkout page lands on shop.html#bag.
  if (location.hash === '#bag') {
    history.replaceState(null, '', location.pathname + location.search);
    setTimeout(openCart, 450);
  }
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
        msg.textContent = String(err?.message).startsWith('invalid_email') ? ui('emailInvalid') : String(err?.message) === 'too_many' ? (getLang() === 'en' ? 'Too many tries — try again in an hour.' : 'محاولات كثيرة — جرّب بعد ساعة.') : getLang() === 'en' ? 'Something went wrong — try again.' : 'صار خطأ — جرّب مرة ثانية.';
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
  initNewsletter();
  initLangToggle();
  initMisc();
}

export { lenis };
