/**
 * Shop-wide extras the owner switches on from the dashboard:
 * announcement bar · floating WhatsApp button · first-order welcome popup · payment / store-info trust strip.
 * Everything reads `storeSettings` (settings.public) and repaints when the catalogue syncs or the language flips.
 */
import { CONFIG, PRODUCTS } from '../data.js';
import { pageProductId } from './links.js';
import { formatPrice, getLang, t } from './i18n.js';
import { shopExtras, storeSettings } from './store.js';
import { publicApi } from '../backend/public.js';
import { savedCoupon, saveCoupon } from './coupon.js';
import { onlineReady } from './pay.js';
import { lockScroll, reduceMotion } from './motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const en = () => getLang() === 'en';
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null');
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};

/** Only same-site pages or https links are followed from owner-typed settings. */
const safeLink = (v) => {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^https:\/\//i.test(s)) return s;
  if (/^[\w-]+\.html([?#].*)?$/.test(s) || /^#[\w-]+$/.test(s)) return s;
  return '';
};

/* ------------------------------------------------------- announcement bar */
let annTimer = null;
let annSig = '';
function paintAnnouncement() {
  const bar = $('[data-announce]');
  if (!bar) return;
  const a = storeSettings.announcement || {};
  const items = (Array.isArray(a.items) ? a.items : []).map((x) => ({ text: t({ ar: x.ar || x.en || '', en: x.en || x.ar || '' }).trim(), link: safeLink(x.link) })).filter((x) => x.text);
  const on = a.on !== false && items.length > 0;
  const root = document.documentElement;
  root.classList.toggle('has-announce', on);
  bar.hidden = !on;
  const sig = JSON.stringify([on, items, getLang()]);
  if (sig === annSig) return;
  annSig = sig;
  clearInterval(annTimer);
  if (!on) return;
  bar.innerHTML = `<div class="announce-track">${items
    .map((x, i) => (x.link ? `<a class="announce-item${i ? '' : ' is-on'}" href="${esc(x.link)}">${esc(x.text)}<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : `<p class="announce-item${i ? '' : ' is-on'}">${esc(x.text)}</p>`))
    .join('')}</div>`;
  if (items.length < 2 || reduceMotion) return;
  let i = 0;
  annTimer = setInterval(() => {
    const els = $$('.announce-item', bar);
    if (!els.length || bar.matches(':hover, :focus-within')) return;
    els[i % els.length].classList.remove('is-on');
    i += 1;
    els[i % els.length].classList.add('is-on');
  }, 4500);
}
function initAnnouncement() {
  if (!$('[data-announce]')) return;
  paintAnnouncement();
  // The bar scrolls away with the first bit of the page; the header then sits at the very top.
  const onScroll = () => document.documentElement.classList.toggle('announce-off', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* --------------------------------------------------------- WhatsApp button */
function waText() {
  const page = document.body.dataset.page;
  if (page === 'product') {
    const p = PRODUCTS.find((x) => x.id === pageProductId());
    if (p) return en() ? `Hi ZOOOT, I have a question about ${t(p.name)}: ${location.href}` : `السلام عليكم، عندي سؤال عن ${t(p.name)}: ${location.href}`;
  }
  return en() ? 'Hi ZOOOT, I have a question 👋' : 'السلام عليكم، عندي سؤال عن زوووط 👋';
}
function paintWhatsApp() {
  const page = document.body.dataset.page;
  let fab = $('[data-wa-fab]');
  const show = Boolean(CONFIG.whatsapp) && storeSettings.whatsapp_button !== false && !['ramadan', '404', 'checkout'].includes(page);
  if (!show) return fab?.remove();
  if (!fab) {
    fab = document.createElement('a');
    fab.className = 'wa-fab';
    fab.dataset.waFab = '';
    fab.target = '_blank';
    fab.rel = 'noopener';
    fab.innerHTML = '<svg aria-hidden="true"><use href="#i-whatsapp"/></svg><span></span>';
    document.body.append(fab);
    fab.addEventListener('click', () => (fab.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(waText())}`));
  }
  fab.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(waText())}`;
  fab.setAttribute('aria-label', en() ? 'Chat with us on WhatsApp' : 'كلّمنا على واتساب');
  fab.lastElementChild.textContent = en() ? 'Chat with us' : 'كلّمنا';
}

/* ---------------------------------------------------------- welcome popup */
const WELCOME_KEY = 'zooot-welcome';
const welcomeLabel = (w) => {
  const v = w.kind === 'percent' ? `${Number(w.value)}%` : formatPrice(w.value);
  return en() ? `${v} off` : `خصم ${v}`;
};
let welcomeDlg = null;
function welcomeHTML(w) {
  const min = Number(w.min_subtotal) > 0 ? (en() ? ` on orders of ${formatPrice(w.min_subtotal)}+` : ` على الطلبات من ${formatPrice(w.min_subtotal)} وفوق`) : '';
  return `
  <button class="icon-btn modal-close" type="button" data-welcome-close aria-label="${en() ? 'Close' : 'إغلاق'}"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
  <div class="welcome-art" aria-hidden="true"><svg><use href="#zooot-logo"/></svg><span class="welcome-burst">${esc(w.kind === 'percent' ? `${Number(w.value)}%` : formatPrice(w.value))}</span></div>
  <div class="welcome-body" data-welcome-step="ask">
    <p class="kicker">${en() ? 'FIRST ORDER' : 'أول طلب'}</p>
    <h2 class="h3" id="welcome-title">${en() ? `Join the ZOOOTA — get ${esc(welcomeLabel(w))}` : `انضم للزوووطة — وخذ ${esc(welcomeLabel(w))}`}</h2>
    <p class="welcome-sub">${en() ? `Your code for your first order${esc(min)}, plus first word on every drop.` : `كود لطلبك الأول${esc(min)}، وأول من يدري بكل دروب.`}</p>
    <form class="welcome-form" data-welcome-form novalidate>
      <label class="sr-only" for="welcome-email">${en() ? 'Email' : 'البريد الإلكتروني'}</label>
      <input id="welcome-email" type="email" inputmode="email" autocomplete="email" required placeholder="${en() ? 'Your email' : 'بريدك الإلكتروني'}">
      <button class="btn btn--block" type="submit"><span>${en() ? 'Get my code' : 'أبي الكود'}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
      <p class="form-msg" data-welcome-msg role="status" aria-live="polite"></p>
    </form>
    <button class="welcome-skip" type="button" data-welcome-close>${en() ? 'No thanks' : 'لا، شكرًا'}</button>
  </div>
  <div class="welcome-body" data-welcome-step="code" hidden>
    <p class="kicker">${en() ? 'YOU’RE IN ✦' : 'صرت منّا ✦'}</p>
    <h2 class="h3">${en() ? 'Here’s your code' : 'هذا كودك'}</h2>
    <button class="welcome-code" type="button" data-welcome-copy><b dir="ltr" data-welcome-code></b><span>${en() ? 'Copy' : 'انسخ'}</span></button>
    <p class="welcome-sub">${en() ? 'We’ve added it to your bag — it applies automatically at checkout on your first order.' : 'حطّيناه في سلتك — يتطبّق تلقائيًا عند إتمام طلبك الأول.'}</p>
    <a class="btn btn--block" href="shop.html" data-welcome-close><span>${en() ? 'Shop the drop' : 'تسوّق الدروب'}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
  </div>`;
}
function openWelcome() {
  const w = shopExtras.welcome;
  if (!w || document.querySelector('dialog[open]') || document.body.classList.contains('menu-open') || !$('[data-cart-drawer]')?.hidden) return false;
  if (!welcomeDlg) {
    welcomeDlg = document.createElement('dialog');
    welcomeDlg.className = 'modal welcome';
    welcomeDlg.setAttribute('aria-labelledby', 'welcome-title');
    document.body.append(welcomeDlg);
    welcomeDlg.addEventListener('close', () => {
      lockScroll(false);
      const s = store.get(WELCOME_KEY) || {};
      if (!s.joined) store.set(WELCOME_KEY, { ...s, dismissed: Date.now() });
    });
    welcomeDlg.addEventListener('click', async (e) => {
      if (e.target === welcomeDlg || e.target.closest('[data-welcome-close]')) {
        if (!e.target.closest('a')) e.preventDefault();
        return welcomeDlg.close();
      }
      const copy = e.target.closest('[data-welcome-copy]');
      if (copy) {
        try {
          await navigator.clipboard.writeText($('[data-welcome-code]', welcomeDlg).textContent);
          copy.lastElementChild.textContent = en() ? 'Copied ✓' : 'تم النسخ ✓';
        } catch {
          /* selection still works */
        }
      }
    });
    welcomeDlg.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const input = $('input', form);
      const msg = $('[data-welcome-msg]', form);
      const btn = $('button[type="submit"]', form);
      msg.classList.remove('is-error');
      if (!input.checkValidity() || !input.value.trim()) {
        msg.textContent = en() ? 'Check your email.' : 'تأكد من البريد.';
        msg.classList.add('is-error');
        return input.focus();
      }
      btn.classList.add('is-busy');
      btn.disabled = true;
      try {
        const api = await publicApi();
        const res = await api.subscribe({ email: input.value.trim(), lang: getLang(), source: 'popup' });
        const code = res?.welcome?.code;
        store.set(WELCOME_KEY, { joined: Date.now() });
        if (!code) {
          msg.textContent = en() ? 'You’re on the list ✦' : 'صرت من الزوووطة ✦';
          return setTimeout(() => welcomeDlg.open && welcomeDlg.close(), 1600);
        }
        saveCoupon(res.welcome);
        $('[data-welcome-code]', welcomeDlg).textContent = code;
        $('[data-welcome-step="ask"]', welcomeDlg).hidden = true;
        $('[data-welcome-step="code"]', welcomeDlg).hidden = false;
      } catch (err) {
        msg.classList.add('is-error');
        msg.textContent = String(err?.message).startsWith('invalid_email') ? (en() ? 'Check your email.' : 'تأكد من البريد.') : String(err?.message) === 'too_many' ? (en() ? 'Too many tries — try again in an hour.' : 'محاولات كثيرة — جرّب بعد ساعة.') : en() ? 'Something went wrong — try again.' : 'صار خطأ — جرّب مرة ثانية.';
      } finally {
        btn.classList.remove('is-busy');
        btn.disabled = false;
      }
    });
  }
  welcomeDlg.innerHTML = welcomeHTML(w);
  welcomeDlg.showModal();
  lockScroll(true);
  return true;
}
function initWelcome() {
  const page = document.body.dataset.page;
  if (!['home', 'shop', 'product', 'story'].includes(page)) return;
  const s = store.get(WELCOME_KEY) || {};
  if (s.joined || (s.dismissed && Date.now() - s.dismissed < 14 * 864e5)) return;
  if (new URLSearchParams(location.search).has('nopopup')) return;
  let done = false;
  const tryOpen = () => {
    if (done || !shopExtras.welcome || savedCoupon()) return;
    if (openWelcome()) {
      done = true;
      window.removeEventListener('scroll', onScroll);
    }
  };
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY / max > 0.45) tryOpen();
  };
  // After a little browsing: 25 s on the site, or nearly halfway down a page.
  setTimeout(() => {
    window.addEventListener('scroll', onScroll, { passive: true });
  }, 6000);
  setTimeout(tryOpen, 25000);
}

/* ------------------------------------------------------------ trust strip */
export const PAY_MARKS = {
  mada: '<span class="pm pm--mada" title="mada"><i></i><i></i><b>mada</b></span>',
  applepay: '<span class="pm pm--apple" title="Apple Pay"><b>Apple&nbsp;Pay</b></span>',
  visa: '<span class="pm pm--visa" title="Visa"><b>VISA</b></span>',
  mastercard: '<span class="pm pm--mc" title="Mastercard"><i></i><i></i></span>',
  stcpay: '<span class="pm pm--stc" title="STC Pay"><b>stc&nbsp;pay</b></span>',
};
export function payMarksHTML() {
  const marks = onlineReady(storeSettings) ? ['mada', 'applepay', 'visa', 'mastercard', 'stcpay'].map((k) => PAY_MARKS[k]) : [];
  const cod = (storeSettings.payment_methods || ['cod']).includes('cod') || !marks.length;
  if (cod) marks.push(`<span class="pm pm--cod"><svg aria-hidden="true"><use href="#i-cash"/></svg><b>${en() ? 'Cash on delivery' : 'الدفع عند الاستلام'}</b></span>`);
  return marks.join('');
}
function storeInfoHTML() {
  const s = storeSettings;
  const ids = [
    s.cr_number && [en() ? 'Commercial Registration' : 'السجل التجاري', s.cr_number],
    s.freelance_number && [en() ? 'Freelance Certificate' : 'وثيقة العمل الحر', s.freelance_number],
    s.vat_number && [en() ? 'VAT No.' : 'الرقم الضريبي', s.vat_number],
  ].filter(Boolean);
  const sbc = safeLink(s.sbc_url);
  return (
    ids.map(([k, v]) => `<span class="trust-id"><svg aria-hidden="true"><use href="#i-doc"/></svg>${esc(k)}: <b class="num" dir="ltr">${esc(v)}</b></span>`).join('') +
    (sbc
      ? `<a class="trust-sbc" href="${esc(sbc)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-shield"/></svg><span>${en() ? 'Verified by the Saudi Business Center' : 'موثّق لدى المركز السعودي للأعمال'}</span></a>`
      : '')
  );
}
function paintTrust() {
  $$('[data-pay-marks]').forEach((el) => (el.innerHTML = payMarksHTML()));
  $$('[data-store-info]').forEach((el) => {
    el.innerHTML = storeInfoHTML();
    el.hidden = !el.innerHTML;
  });
  $$('[data-contact-email]').forEach((a) => {
    const v = String(storeSettings.contact_email || CONFIG.emails.support).trim();
    a.hidden = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
    if (!a.hidden) {
      a.href = `mailto:${v}`;
      const out = $('[data-contact-email-text]', a);
      if (out) out.textContent = v;
    }
  });
  $$('[data-contact-wa]').forEach((a) => {
    a.hidden = !CONFIG.whatsapp;
    if (CONFIG.whatsapp) a.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(waText())}`;
  });
}

/* -------------------------------------------------------------------- init */
function repaint() {
  paintAnnouncement();
  paintWhatsApp();
  paintTrust();
}
export function initExtras() {
  initAnnouncement();
  paintWhatsApp();
  paintTrust();
  initWelcome();
  window.addEventListener('catalog:change', repaint);
  window.addEventListener('langchange', () => {
    repaint();
    if (welcomeDlg?.open && !$('[data-welcome-step="ask"]', welcomeDlg)?.hidden) {
      welcomeDlg.innerHTML = welcomeHTML(shopExtras.welcome);
    }
  });
}
