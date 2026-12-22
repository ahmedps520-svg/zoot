import { CONFIG, PRODUCTS, STATEMENTS, COLORWAYS, byId, designOf } from '../data.js';
import { formatPrice, t, UI, ui } from '../core/i18n.js';
import { esc } from '../core/ui.js';
import { addToCart, toast } from '../core/ui.js';
import { soldOut, storeSettings } from '../core/store.js';
import { favs } from '../core/favs.js';
import { picAttrs, productUrl, smallPic } from '../core/links.js';
import { lockScroll } from '../core/motion.js';

export const TYPE_LABEL = { set: UI.typeSet, hoodie: UI.typeHoodie, sirwal: UI.typeSirwal, extra: UI.typeExtra };

/** S01 / B01 / L01 for the pieces of Issue 01; nothing for pieces added in the dashboard. */
export function productCode(p) {
  const d = designOf(p);
  if (!d) return '';
  return p.type === 'set' ? `L${d.n}` : p.type === 'hoodie' ? `S${d.n}` : `B0${COLORWAYS.indexOf(d) + 1}`;
}

/** Sizes to choose from; [] = one size. (Sets ask for two sizes instead.) */
export const sizesOf = (p) => (p.type === 'set' ? CONFIG.sizes : p.sizes);
const sizeOption = (size) => (size ? [{ label: UI.size, value: size }] : []);

const priceHTML = (p) =>
  `${p.compareAt && p.compareAt > p.price ? `<s class="p-was">${formatPrice(p.compareAt)}</s> ` : ''}${formatPrice(p.price)}`;

const quickHTML = (p) =>
  soldOut(p)
    ? ''
    : p.type === 'set'
      ? `<div class="p-quick"><button type="button" class="btn btn--sm btn--block" data-quick-open="${p.id}">${esc(ui('pickSizes'))}</button></div>`
      : !p.sizes.length
        ? `<div class="p-quick"><button type="button" class="btn btn--sm btn--block" data-quick="${p.id}" data-size="">${esc(ui('addToBag'))}</button></div>`
        : `<div class="p-quick" role="group" aria-label="${esc(ui('quickAdd'))}"><span class="p-quick-label">${esc(ui('quickAdd'))} · ${esc(ui('size'))}</span>${p.sizes
          .map((s) => `<button type="button" data-quick="${p.id}" data-size="${s}" ${soldOut(p, s) ? `disabled aria-disabled="true" title="${esc(ui('sizeSoldOut'))}"` : ''}>${s}</button>`)
          .join('')}</div>`;

/** Total pieces left when the owner tracks stock and it's running low (else null). */
export function lowLeft(p) {
  if (!p.stock || soldOut(p)) return null;
  const total = Object.values(p.stock).reduce((a, n) => a + Math.max(0, Number(n) || 0), 0);
  return total > 0 && total <= (Number(storeSettings.low_stock_at) || 3) ? total : null;
}

/** Width of a card on screen: two per row on phones, four on computers. */
const CARD_SIZES = '(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 25vw';

export function productCard(p, { quick = true } = {}) {
  if (p.hidden) return '';
  const name = t(p.name);
  const out = soldOut(p);
  const fav = favs.has(p.id);
  const left = lowLeft(p);
  const code = productCode(p);
  return `
  <article class="p-card${out ? ' is-soldout' : ''}" data-id="${p.id}" data-type="${p.type}" data-price="${p.price}"${quick ? ' data-q="1"' : ''}>
    <div class="p-media">
      <img ${picAttrs(p.imgs[0], CARD_SIZES)} alt="${esc(name)}" loading="lazy" decoding="async">
      ${p.imgs[1] ? `<img ${picAttrs(p.imgs[1], CARD_SIZES)} alt="" loading="lazy" decoding="async">` : ''}
      <div class="p-badges"><span class="tag ${p.type === 'set' ? 'tag--yellow' : p.type === 'hoodie' ? 'tag--ink' : ''}">${esc(t(TYPE_LABEL[p.type]))}</span>${code ? `<span class="p-num">${code}</span>` : ''}</div>
      ${out ? `<span class="p-soldout">${esc(ui('soldOut'))}</span>` : ''}
      ${left ? `<span class="p-low">${esc(t({ ar: `باقي ${left} بس`, en: `Only ${left} left` }))}</span>` : ''}
      <button type="button" class="p-fav" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${esc(t({ ar: `أضف ${name} للمفضلة`, en: `Save ${name} to favourites` }))}"><svg aria-hidden="true"><use href="#i-heart${fav ? '-fill' : ''}"/></svg></button>
      ${quick ? quickHTML(p) : ''}
      ${quick && !out ? `<button type="button" class="p-plus" data-quick-open="${p.id}" aria-label="${esc(`${ui('addToBag')} — ${name}`)}"><svg aria-hidden="true"><use href="#i-bag"/></svg><span>+</span></button>` : ''}
    </div>
    <div class="p-info">
      <h3 class="p-name">${esc(name)}</h3>
      <span class="p-price">${priceHTML(p)}</span>
      ${p.rating?.count ? `<span class="p-rate" aria-label="${esc(t({ ar: `${p.rating.avg} من 5 · ${p.rating.count} تقييم`, en: `${p.rating.avg} out of 5 · ${p.rating.count} reviews` }))}"><svg aria-hidden="true"><use href="#i-rate"/></svg><b class="num">${Number(p.rating.avg).toFixed(1)}</b><small class="num">(${p.rating.count})</small></span>` : ''}
      <p class="p-sub">${esc(t(p.sub))}</p>
      <span class="sw-row" aria-hidden="true">${p.swatches.map((c) => `<i class="sw" style="--c:${c}"></i>`).join('')}</span>
    </div>
    <a class="p-link" href="${productUrl(p)}" aria-label="${esc(name)}" data-cursor="شوفها" data-cursor-en="VIEW"></a>
  </article>`;
}

/* --------------------------------------------------------- quick-add sheet
   Pick the size(s) and add to the bag without leaving the grid: the only quick
   add on phones (no hover), and how look sets (two sizes) are added everywhere. */
let sheet = null;
let sheetState = null;

const sizeRow = (p, key, current) =>
  `<div class="opt-group" role="radiogroup" aria-label="${esc(ui(key))}">${sizesOf(p)
    .map((s) => {
      const out = key === 'size' && soldOut(p, s);
      return `<button type="button" class="opt opt--size" role="radio" aria-checked="${current === s}" data-qs-set="${key}" data-value="${s}"${out ? ` aria-disabled="true" title="${esc(ui('sizeSoldOut'))}"` : ''}>${s}</button>`;
    })
    .join('')}</div>`;

function renderSheet() {
  const { p, statement, size, hoodieSize, sirwalSize } = sheetState;
  const name = t(p.name);
  const st = p.type === 'set' ? byId(STATEMENTS, statement) : null;
  const block = (title, value, body) => `<div class="qs-block"><p class="qs-title"><span>${esc(title)}</span>${value ? `<b>${value}</b>` : ''}</p>${body}</div>`;
  sheet.innerHTML = `
    <button class="icon-btn modal-close" type="button" data-qs-close aria-label="${esc(t({ ar: 'إغلاق', en: 'Close' }))}"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
    <div class="qs-head">
      <img src="${esc(smallPic(p.imgs[0]) || p.imgs[0])}" alt="" width="120" height="150">
      <div>
        <p class="kicker">${esc([t(TYPE_LABEL[p.type]), productCode(p)].filter(Boolean).join(' · '))}</p>
        <h2 class="qs-name" id="qs-title">${esc(name)}</h2>
        <p class="qs-price num">${priceHTML(p)}</p>
      </div>
    </div>
    ${
      p.type === 'set'
        ? block(
            ui('statement'),
            `<span lang="ar">«${esc(st.quote.ar)}»</span>`,
            `<div class="qs-statements" role="radiogroup" aria-label="${esc(ui('statement'))}">${STATEMENTS.map(
              (s) => `<button type="button" class="qs-st" role="radio" aria-checked="${s.id === statement}" data-qs-set="statement" data-value="${s.id}" title="${esc(`«${s.quote.ar}»`)}"><img src="${s.cut}" alt="" loading="lazy"><span class="num">S${s.n}</span></button>`,
            ).join('')}</div>`,
          ) +
          block(ui('hoodieSize'), '', sizeRow(p, 'hoodieSize', hoodieSize)) +
          block(ui('sirwalSize'), '', sizeRow(p, 'sirwalSize', sirwalSize))
        : p.sizes.length
          ? block(ui('size'), '', sizeRow(p, 'size', size))
          : ''
    }
    <button class="btn btn--block qs-add" type="button" data-qs-add><svg aria-hidden="true"><use href="#i-bag"/></svg><span>${esc(ui('addToBag'))} — ${formatPrice(p.price)}</span></button>
    <a class="qs-more" href="${productUrl(p)}">${esc(t({ ar: 'كل تفاصيل القطعة', en: 'Full product details' }))}<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`;
}

function sheetAdd() {
  const { p, statement, size, hoodieSize, sirwalSize } = sheetState;
  if (soldOut(p)) return toast(ui('soldOutLong'));
  const missing = p.type === 'set' ? !hoodieSize || !sirwalSize : p.sizes.length && !size;
  if (missing) {
    toast(p.type === 'set' ? ui('pickSizes') : ui('pickSize'));
    const row = sheet.querySelector(p.type === 'set' ? `[data-qs-set="${hoodieSize ? 'sirwalSize' : 'hoodieSize'}"]` : '[data-qs-set="size"]');
    row?.closest('.qs-block')?.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 300 });
    return;
  }
  const options =
    p.type === 'set'
      ? [{ label: UI.statement, value: `S${byId(STATEMENTS, statement).n}` }, { label: UI.hoodieSize, value: hoodieSize }, { label: UI.sirwalSize, value: sirwalSize }]
      : sizeOption(size);
  sheet.close();
  addToCart({ pid: p.id, name: p.name, img: p.imgs[0], price: p.price, options });
}

export function openQuickSheet(p) {
  if (!p || soldOut(p)) return toast(ui('soldOutLong'));
  if (!sheet) {
    sheet = document.createElement('dialog');
    sheet.className = 'modal qsheet';
    sheet.setAttribute('aria-labelledby', 'qs-title');
    document.body.append(sheet);
    sheet.addEventListener('close', () => lockScroll(false));
    sheet.addEventListener('click', (e) => {
      if (e.target === sheet || e.target.closest('[data-qs-close]')) return sheet.close();
      const set = e.target.closest('[data-qs-set]');
      if (set) {
        if (set.getAttribute('aria-disabled') === 'true') return toast(ui('sizeSoldOut'));
        sheetState[set.dataset.qsSet] = set.dataset.value;
        const keep = sheet.scrollTop;
        renderSheet();
        sheet.scrollTop = keep;
        sheet.querySelector(`[data-qs-set="${set.dataset.qsSet}"][data-value="${set.dataset.value}"]`)?.focus();
        return;
      }
      if (e.target.closest('[data-qs-add]')) sheetAdd();
    });
    window.addEventListener('langchange', () => sheet.open && renderSheet());
  }
  sheetState = { p, statement: 'S01', size: null, hoodieSize: null, sirwalSize: null };
  renderSheet();
  sheet.showModal();
  lockScroll(true);
}

/** Delegated quick-add handler for any grid of product cards. */
export function bindQuickAdd(root, products) {
  root.addEventListener('click', (e) => {
    const open = e.target.closest('[data-quick-open]');
    if (open) {
      e.preventDefault();
      return openQuickSheet(products.find((x) => x.id === open.dataset.quickOpen));
    }
    const b = e.target.closest('[data-quick]');
    if (!b) return;
    e.preventDefault();
    const p = products.find((x) => x.id === b.dataset.quick);
    if (!p) return;
    if (soldOut(p, b.dataset.size)) return toast(ui('sizeSoldOut'));
    addToCart({ pid: p.id, name: p.name, img: p.imgs[0], price: p.price, options: sizeOption(b.dataset.size) });
  });
}

/** The owner changed a price / stock / visibility: patch every card on the page in place. */
window.addEventListener('catalog:change', () => {
  document.querySelectorAll('.p-card[data-id]').forEach((card) => {
    const p = PRODUCTS.find((x) => x.id === card.dataset.id);
    if (!p) return card.remove();
    const fresh = document.createElement('div');
    fresh.innerHTML = productCard(p, { quick: card.dataset.q === '1' });
    const next = fresh.firstElementChild;
    if (next) {
      next.className = card.className.replace(/\bis-soldout\b/g, '').trim() + (soldOut(p) ? ' is-soldout' : '');
      next.style.cssText = card.style.cssText;
      next.hidden = card.hidden;
      card.replaceWith(next);
    }
  });
});
