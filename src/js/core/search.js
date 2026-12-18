/**
 * Product search: a full-screen search sheet opened from the header (and the menu).
 * Matches Arabic and English names, statements, colourways, types and codes
 * (S01 / L01 / B01), forgiving hamza / taa marbuta / alef maqsura spellings.
 */
import { COLORWAYS, LOOKS, PRODUCTS, STATEMENTS, byId } from '../data.js';
import { formatPrice, getLang, t } from './i18n.js';
import { lockScroll } from './motion.js';
import { soldOut } from './store.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Arabic + Latin normaliser: no tashkeel / tatweel, أإآ→ا, ة→ه, ى→ي, ؤ→و, ئ→ي, Arabic digits → 0-9. */
export function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/(.)\1+/g, '$1') // زوووط / زووط / زوط and ZOOOT / ZOOT all match
    .replace(/[«»“”"'’‘.,·:;!?؟،()/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const TYPE_WORDS = {
  set: 'طقم اطقم الاطقم اطلاله set sets look outfit',
  hoodie: 'هودي هوديز هودية hoodie hoodies sweatshirt',
  sirwal: 'شروال شراويل سروال سراويل sirwal sirwals pants trousers',
};

const code = (p) =>
  p.type === 'set' ? `l${byId(LOOKS, p.ref)?.n}` : p.type === 'hoodie' ? `s${byId(STATEMENTS, p.ref)?.n}` : `b0${COLORWAYS.findIndex((c) => c.id === p.ref) + 1}`;

function haystack(p) {
  const bits = [p.name.ar, p.name.en, p.sub?.ar, p.sub?.en, TYPE_WORDS[p.type], code(p), p.id];
  if (p.type === 'hoodie') {
    const s = byId(STATEMENTS, p.ref);
    bits.push(s?.quote?.ar, s?.quote?.en, s?.ar, s?.en);
  } else if (p.type === 'set') {
    const l = byId(LOOKS, p.ref);
    const cw = byId(COLORWAYS, l?.colorway);
    bits.push(l?.ar, l?.en, cw?.ar, cw?.en);
  } else {
    const c = byId(COLORWAYS, p.ref);
    bits.push(c?.ar, c?.en, c?.note?.ar, c?.note?.en);
  }
  return norm(bits.filter(Boolean).join(' '));
}

let index = null;
/** Products matching every word of the query, best matches first. */
export function searchProducts(q) {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  index ||= PRODUCTS.map((p) => ({ p, text: haystack(p), name: norm(`${p.name.ar} ${p.name.en}`) }));
  return index
    .filter((x) => !x.p.hidden && words.every((w) => x.text.includes(w)))
    .map((x) => ({ p: x.p, score: words.reduce((s, w) => s + (x.name.includes(w) ? 2 : 1), 0) + (soldOut(x.p) ? -1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}

/* ------------------------------------------------------------------ the search sheet */
const RECENT = 'zooot-recent-search';
const recent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT) || '[]').slice(0, 5);
  } catch {
    return [];
  }
};
const remember = (q) => {
  try {
    localStorage.setItem(RECENT, JSON.stringify([q, ...recent().filter((x) => x !== q)].slice(0, 5)));
  } catch {
    /* ignore */
  }
};

let dlg = null;
const L = (ar, en) => (getLang() === 'en' ? en : ar);

function renderResults() {
  const q = dlg.querySelector('[data-search-q]').value;
  const host = dlg.querySelector('[data-search-results]');
  if (!norm(q)) {
    const rec = recent();
    host.innerHTML = `
      ${rec.length ? `<p class="srch-h">${esc(L('بحثت عنها قبل', 'Recent searches'))}</p><div class="srch-chips">${rec.map((r) => `<button type="button" class="srch-chip" data-search-try="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
      <p class="srch-h">${esc(L('الأكثر بحثًا', 'Popular'))}</p>
      <div class="srch-chips">${[
        [L('أطقم', 'Sets'), 'shop.html?type=set'],
        [L('هوديز', 'Hoodies'), 'shop.html?type=hoodie'],
        [L('شراويل', 'Sirwals'), 'shop.html?type=sirwal'],
      ]
        .map(([label, href]) => `<a class="srch-chip" href="${href}">${esc(label)}</a>`)
        .join('')}${['زوووط', 'سوق بوب', 'Late Night'].map((r) => `<button type="button" class="srch-chip" data-search-try="${esc(r)}">${esc(r)}</button>`).join('')}</div>`;
    return;
  }
  const hits = searchProducts(q);
  host.innerHTML = hits.length
    ? `<p class="srch-h">${esc(L(`${hits.length} نتيجة`, `${hits.length} result${hits.length === 1 ? '' : 's'}`))}</p>
       <ul class="srch-list">${hits
         .slice(0, 8)
         .map(
           (p) => `<li><a href="product.html?id=${p.id}" class="srch-item">
             <img src="${p.imgs[0]}" alt="" loading="lazy" width="56" height="70">
             <span><b>${esc(t(p.name))}</b><small>${esc(t(p.sub))}</small></span>
             <span class="num srch-price">${soldOut(p) ? esc(L('نفدت', 'Sold out')) : formatPrice(p.price)}</span>
           </a></li>`,
         )
         .join('')}</ul>
       ${hits.length > 8 || hits.length > 1 ? `<a class="btn btn--sm srch-all" href="shop.html?q=${encodeURIComponent(q.trim())}">${esc(L('شوف كل النتائج', 'See all results'))}<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : ''}`
    : `<div class="srch-empty"><p>${esc(L(`ما لقينا شي لـ «${q.trim()}»`, `Nothing found for “${q.trim()}”`))}</p><p class="srch-sub">${esc(L('جرّب كلمة ثانية — مثل «هودي» أو «شروال» أو اسم لون.', 'Try another word — like “hoodie”, “sirwal” or a colour name.'))}</p><a class="btn btn--sm" href="shop.html">${esc(L('تصفّح كل القطع', 'Browse every piece'))}</a></div>`;
}

function build() {
  dlg = document.createElement('dialog');
  dlg.className = 'srch';
  dlg.setAttribute('aria-label', L('البحث', 'Search'));
  dlg.innerHTML = `
    <form class="srch-bar" role="search" data-search-form>
      <svg aria-hidden="true"><use href="#i-search"/></svg>
      <label class="sr-only" for="srch-q">${esc(L('ابحث في المتجر', 'Search the shop'))}</label>
      <input id="srch-q" type="search" data-search-q autocomplete="off" enterkeyhint="search" placeholder="${esc(L('ابحث عن هودي، شروال، عبارة، لون…', 'Search hoodies, sirwals, statements, colours…'))}">
      <button type="button" class="icon-btn" data-search-close aria-label="${esc(L('إغلاق', 'Close'))}"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
    </form>
    <div class="srch-body" data-search-results data-lenis-prevent></div>`;
  document.body.append(dlg);
  const input = dlg.querySelector('[data-search-q]');
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(renderResults, 90);
  });
  dlg.querySelector('[data-search-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    remember(q);
    const hits = searchProducts(q);
    location.href = hits.length === 1 ? `product.html?id=${hits[0].id}` : `shop.html?q=${encodeURIComponent(q)}`;
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('[data-search-close]')) return dlg.close();
    const tryQ = e.target.closest('[data-search-try]');
    if (tryQ) {
      input.value = tryQ.dataset.searchTry;
      renderResults();
      input.focus();
    }
    if (e.target.closest('a.srch-item') && input.value.trim()) remember(input.value.trim());
  });
  dlg.addEventListener('close', () => lockScroll(false));
  window.addEventListener('langchange', () => {
    if (!dlg) return;
    const q = input.value;
    dlg.remove();
    dlg = null;
    build();
    dlg.querySelector('[data-search-q]').value = q;
  });
}

export function openSearch(q = '') {
  if (!dlg) build();
  const input = dlg.querySelector('[data-search-q]');
  if (q) input.value = q;
  renderResults();
  dlg.showModal();
  lockScroll(true);
  input.focus();
}

export function initSearch() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-search-open]')) {
      e.preventDefault();
      openSearch();
    }
  });
  // "/" opens search on computers.
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      openSearch();
    }
  });
}
