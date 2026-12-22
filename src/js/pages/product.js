import { boot } from '../main.js';
import '../../styles/product.css';
import { gsap, reduceMotion, ScrollTrigger, finePointer, lockScroll } from '../core/motion.js';
import { $, $$, addToCart, esc, toast } from '../core/ui.js';
import { formatPrice, getLang, t, UI, ui } from '../core/i18n.js';
import { byId, COLORWAYS, CONFIG, designOf, FABRICS, liveColorways, liveStatements, LOOKS, productOfDesign, PRODUCTS, productById, STATEMENTS } from '../data.js';
import { createOutfit, HOODIE_COLORS } from '../components/outfit.js';
import { productCard, bindQuickAdd, productCode, sizesOf, TYPE_LABEL } from '../components/productCard.js';
import { FIT_COLS, fitOf } from '../core/fit.js';
import { renderAnatomy } from '../components/hotspots.js';
import { pageProductId, picAttrs, productUrl, smallPic } from '../core/links.js';
import { soldOut, storeSettings, syncCatalog } from '../core/store.js';
import { favs } from '../core/favs.js';
import { publicApi } from '../backend/public.js';
import { ratingLine, renderProductReviews } from '../components/reviews.js';

let product;
const wanted = pageProductId();
/**
 * The piece in the link. One this browser doesn't know yet (just added in the dashboard) is looked up first; an old
 * set link opens that look's hoodie, and a retired piece the first one of the same kind.
 */
async function findProduct() {
  if (wanted && !productById(wanted)) await Promise.race([syncCatalog(), new Promise((r) => setTimeout(r, 6000))]);
  const oldSet = byId(LOOKS, `L${wanted.match(/^set-(\d\d)$/)?.[1]}`);
  return productById(wanted) || (oldSet && productById(`hoodie-${oldSet.statement.slice(1)}`)) || PRODUCTS.find((p) => wanted.startsWith(`${p.type}-`)) || PRODUCTS[0];
}
/** hoodie / sirwal / set with an Issue 01 design (live preview, pickers…); 'plain' = a piece added in the dashboard. */
const kind = () => (designOf(product) ? product.type : 'plain');

let state = {};
let outfit = null;
let galleryIndex = 0;

const isEN = () => getLang() === 'en';
const L = (ar, en) => t({ ar, en });

/* ------------------------------------------------------------ state setup */
function initState() {
  const s = {};
  const k = kind();
  if (k === 'plain') {
    s.size = state.size || null;
  } else if (k === 'hoodie') {
    const st = byId(STATEMENTS, product.ref);
    Object.assign(s, { statement: st.id, hoodie: state.hoodie || '#151515', fabric: 'souq-woven', colorway: 'souq-pop', size: state.size || null });
  } else if (k === 'set') {
    const look = byId(LOOKS, product.ref);
    Object.assign(s, { statement: state.statement || look.statement, hoodie: look.hoodie, fabric: look.fabric, colors: look.fab, colorway: look.colorway, sizeH: state.sizeH || null, sizeS: state.sizeS || null });
  } else {
    const cw = byId(COLORWAYS, product.ref);
    Object.assign(s, { statement: 'S01', hoodie: '#151515', fabric: state.fabric || cw.fabric, colorway: cw.id, size: state.size || null });
  }
  // A size this piece doesn't come in isn't carried over from the last one.
  if (s.size && !sizesOf(product).includes(s.size)) s.size = null;
  state = s;
}

/* ---------------------------------------------------------------- gallery */
function galleryItems() {
  const p = product;
  const k = kind();
  const labels = { hoodie: [L('الظهر', 'Back'), L('الطباعة', 'Print')], sirwal: [L('الظهر', 'Back'), L('من قريب', 'Close-up')], set: [L('الإطلالة', 'The look'), L('القطعتين', 'Both pieces')] }[k] || [];
  const items = p.imgs.map((src, i) => {
    const label = labels[i] || L(`صورة ${i + 1}`, `Picture ${i + 1}`);
    return { kind: 'img', src, label, alt: p.imgs.length > 1 ? `${t(p.name)} — ${label}` : t(p.name) };
  });
  if (k === 'plain') return items;
  const live = { kind: 'outfit', label: L('معاينة حيّة', 'Live preview'), zoom: k === 'sirwal' ? 'sirwal' : '' };
  // Coloured hoodies only exist as a live render — lead with it.
  return k === 'hoodie' && state.hoodie !== '#151515' ? [live, ...items] : [...items, live];
}

function renderGallery() {
  const host = $('[data-gallery]');
  const items = galleryItems();
  galleryIndex = Math.min(galleryIndex, items.length - 1);
  const one = items.length > 1 ? '' : ' hidden';
  host.innerHTML = `
    <div class="g-stage" data-g-stage>
      ${items
        .map(
          (it, i) => `
        <div class="g-slide g-slide--${it.kind}${i === galleryIndex ? ' is-active' : ''}" data-g-slide="${i}" ${it.kind !== 'outfit' && finePointer ? 'data-zoom data-cursor="كبّر" data-cursor-en="ZOOM"' : ''}>
          ${it.kind === 'outfit' ? `<div class="g-outfit${it.zoom ? ` g-outfit--${it.zoom}` : ''}" data-g-outfit></div><span class="g-note">${esc(L('معاينة رقمية — الألوان تقريبية', 'Digital preview — colours are approximate'))}</span>` : `<img ${picAttrs(it.src, '(max-width: 900px) 100vw, 50vw')} alt="${esc(it.alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" draggable="false">`}
        </div>`,
        )
        .join('')}
      ${productCode(product) ? `<span class="g-code num">${productCode(product)}</span>` : ''}
      <div class="g-arrows"${one}>
        <button class="icon-btn" type="button" data-g-prev aria-label="${esc(L('السابق', 'Previous'))}"><svg><use href="#i-arrow"/></svg></button>
        <button class="icon-btn" type="button" data-g-next aria-label="${esc(L('التالي', 'Next'))}"><svg><use href="#i-arrow"/></svg></button>
      </div>
    </div>
    <div class="g-thumbs"${one} role="tablist" aria-label="${esc(L('صور القطعة', 'Product images'))}">
      ${items
        .map(
          (it, i) => `<button type="button" class="g-thumb${i === galleryIndex ? ' is-active' : ''}" role="tab" aria-selected="${i === galleryIndex}" data-g-thumb="${i}" aria-label="${esc(it.label)}">
            ${it.kind === 'outfit' ? `<span class="g-thumb-live"><svg><use href="#zooot-logo"/></svg><small>${esc(it.label)}</small></span>` : `<img src="${esc(smallPic(it.src) || it.src)}" alt="" loading="lazy">`}
          </button>`,
        )
        .join('')}
    </div>`;
  const oh = $('[data-g-outfit]', host);
  outfit = oh ? createOutfit(oh, state, { label: L('معاينة القطعة', 'Piece preview') }) : null;
}

function showSlide(i) {
  const slides = $$('[data-g-slide]');
  galleryIndex = (i + slides.length) % slides.length;
  slides.forEach((s, k) => s.classList.toggle('is-active', k === galleryIndex));
  $$('[data-g-thumb]').forEach((b, k) => {
    b.classList.toggle('is-active', k === galleryIndex);
    b.setAttribute('aria-selected', String(k === galleryIndex));
  });
}

function bindGallery() {
  const host = $('[data-gallery]');
  host.addEventListener('click', (e) => {
    const th = e.target.closest('[data-g-thumb]');
    if (th) showSlide(Number(th.dataset.gThumb));
    if (e.target.closest('[data-g-prev]')) showSlide(galleryIndex - 1);
    if (e.target.closest('[data-g-next]')) showSlide(galleryIndex + 1);
  });
  // Hover zoom: the print close-up the e-store concept asks for.
  host.addEventListener('pointermove', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (!z) return;
    const img = z.querySelector('img');
    const r = z.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    z.classList.add('is-zoom');
  });
  host.addEventListener('pointerout', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (z && !z.contains(e.relatedTarget)) z.classList.remove('is-zoom');
  });
  // Swipe on touch.
  let sx = null;
  host.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' && e.target.closest('[data-g-stage]')) sx = e.clientX;
  });
  host.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) < 40) return;
    const forward = document.documentElement.dir === 'rtl' ? dx > 0 : dx < 0;
    showSlide(galleryIndex + (forward ? 1 : -1));
  });
}

/* ------------------------------------------------------------------- info */
const sizeButtons = (key, current) =>
  `<div class="opt-group" role="radiogroup" aria-label="${esc(ui(key === 'size' ? 'size' : key === 'sizeH' ? 'hoodieSize' : 'sirwalSize'))}">${sizesOf(product)
    .map((s) => {
      const out = key === 'size' && soldOut(product, s);
      return `<button type="button" class="opt opt--size" role="radio" aria-checked="${current === s}" data-set="${key}" data-value="${s}" ${out ? `aria-disabled="true" title="${esc(ui('sizeSoldOut'))}"` : ''}>${s}</button>`;
    })
    .join('')}</div>`;

const statementButtons = (current, navigate) =>
  `<div class="opt-group opt-group--statements" role="radiogroup" aria-label="${esc(ui('statement'))}">${liveStatements().map(
    (s) =>
      `<button type="button" class="st-opt" role="radio" aria-checked="${current === s.id}" ${navigate ? `data-nav-product="${productOfDesign('hoodie', s.id).id}"` : `data-set="statement" data-value="${s.id}"`} title="${esc(`«${s.quote.ar}»`)}">
        <img src="${s.cut}" alt="" loading="lazy"><span class="num">S${s.n}</span>
      </button>`,
  ).join('')}</div>`;

/** "Only 2 left" — from the live stock the owner keeps in the dashboard. */
function stockNote() {
  const p = product;
  if (!p.stock || soldOut(p)) return '';
  const limit = Number(storeSettings.low_stock_at) || 3;
  const low = (n) => n > 0 && n <= limit;
  let text = '';
  if (p.type === 'set') {
    const n = Number(p.stock.ONE);
    if (low(n)) text = L(`باقي ${n} بس من هذا الطقم`, `Only ${n} left of this set`);
  } else if (state.size && state.size in p.stock) {
    const n = Number(p.stock[state.size]);
    if (low(n)) text = L(`باقي ${n} بس من مقاس ${state.size} — لا تفوّتها`, `Only ${n} left in ${state.size} — don’t miss it`);
  } else if (!p.sizes.length) {
    const n = Number(p.stock.ONE);
    if (low(n)) text = L(`باقي ${n} بس — لا تفوّتها`, `Only ${n} left — don’t miss it`);
  } else if (!state.size) {
    const few = p.sizes.filter((s) => s in p.stock && low(Number(p.stock[s])));
    if (few.length) text = L(`كمية قليلة باقية من مقاس ${few.join(' و ')}`, `Low stock in ${few.join(', ')}`);
  }
  return text ? `<p class="pdp-low"><i aria-hidden="true"></i>${esc(text)}</p>` : '';
}

let notifyPhone = '';
try {
  notifyPhone = localStorage.getItem('zooot-notify-phone') || '';
} catch {
  /* ignore */
}

/** "Tell me when it's back" — for a sold-out product or the sold-out size the shopper tapped. */
function notifyBox() {
  const p = product;
  const size = soldOut(p) ? null : p.type !== 'set' && state.notifySize && soldOut(p, state.notifySize) ? state.notifySize : undefined;
  if (size === undefined) return '';
  return `<form class="notify" data-notify data-size="${esc(size || '')}" novalidate>
    <p class="notify-h"><svg aria-hidden="true"><use href="#i-bell"/></svg><span>${esc(size ? L(`مقاس ${size} خلص — نبّهني لما يرجع`, `${size} is sold out — tell me when it’s back`) : L('نبّهني لما ترجع', 'Tell me when it’s back'))}</span></p>
    <p class="notify-sub">${esc(L('نرسل لك رسالة واتساب أول ما يتوفر — بدون أي رسائل ثانية.', 'We’ll WhatsApp you the moment it’s back — nothing else.'))}</p>
    <div class="notify-row">
      <label class="sr-only" for="notify-phone">${esc(L('رقم الجوال', 'Mobile'))}</label>
      <input id="notify-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required placeholder="05X XXX XXXX" value="${esc(notifyPhone)}">
      <button class="btn btn--sm" type="submit"><span>${esc(L('نبّهني', 'Notify me'))}</span></button>
    </div>
    <p class="form-msg" data-notify-msg role="status" aria-live="polite"></p>
  </form>`;
}

function details() {
  const p = product;
  const k = kind();
  const fabric = (type) => {
    const f = fitOf(type).fabric;
    return f ? [[L('الخامة', 'Fabric'), f]] : [];
  };
  const hoodie = [
    [L('القصّة', 'Cut'), L('أوفرسايز · كتف ساقط · قبعة مزدوجة', 'Oversized · dropped shoulder · double-layer hood')],
    ...fabric('hoodie'),
    [L('الطباعة', 'Print'), L('الظهر: شعار صغير تحت الرقبة وتحته العبارة · الصدر: شعار صغير', 'Back: a small logo below the neck, then the statement · Chest: small logo')],
  ];
  const sirwal = [
    [L('القصّة', 'Cut'), L('منطقة وسطى نازلة (قصّة تقليدية) · ساق واسعة · كف ريب عند الكاحل · جيوب جانبية عميقة', 'Dropped crotch (traditional cut) · wide leg · rib ankle cuff · deep side pockets')],
    ...fabric('sirwal'),
    [L('الحزام', 'Waist'), L('حزام مطاطي بعرض مريح مع رباط · لسان «زوووط» المنسوج', 'Comfortable elastic waistband with drawstring · woven «ZOOOT» tongue')],
    [L('التوقيع', 'Signature'), L('«زوووط» الكبيرة أعلى الخلف', 'The big «ZOOOT» across the top of the back')],
  ];
  const rows = { hoodie, sirwal, set: [...hoodie, ...sirwal], plain: fabric(p.type) }[k];
  return `
    ${
      rows.length
        ? `<details class="acc" open>
      <summary>${esc(L('التفاصيل', 'Details'))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <dl class="spec">${rows.map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join('')}</dl>
    </details>`
        : ''
    }
    <details class="acc">
      <summary>${esc(L('التغليف', 'Packaging'))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <p>${esc(L('صندوق أسود بشريط أصفر، بطاقة شكر وستيكر الإصدار الأول.', 'A black box with a yellow band, a thank-you card and the first-drop sticker.'))}</p>
    </details>`;
}

/** The fit guide: how the piece sits, and the owner's measurements (dashboard → Settings) once they're in. */
function renderFitGuide() {
  const type = product.type;
  const { sizes } = fitOf(type);
  const rows = CONFIG.sizes.filter((s) => product.sizes.includes(s) && sizes[s]?.some(Boolean));
  const cols = (FIT_COLS[type] || []).map((c, i) => ({ ...c, i })).filter((c) => rows.some((s) => sizes[s][c.i]));
  const how = {
    hoodie: L('قصّة أوفرسايز بكتف ساقط وقبعة مزدوجة. خذ مقاسك المعتاد للقصّة الواسعة، أو أصغر بمقاس لقصّة أقرب.', 'Oversized cut with dropped shoulders and a double-layer hood. Take your usual size for the loose ZOOOT fit, or one size down for a closer fit.'),
    sirwal: L('منطقة وسطى نازلة بالقصّة التقليدية، ساق واسعة، حزام مطاطي مع رباط، وكف ريب عند الكاحل. خذ مقاسك المعتاد — الرباط يضبط الباقي.', 'Traditional dropped crotch, wide legs, elastic waistband with a drawstring and rib cuffs at the ankle. Take your usual size — the drawstring does the rest.'),
  }[type];
  $('[data-fit-body]').innerHTML = `
    ${how ? `<p>${esc(how)}</p>` : ''}
    ${
      rows.length
        ? `<div class="fit-wrap"><table class="fit">
        <caption>${esc(L('القياسات بالسنتيمتر، والقطعة مفرودة', 'Centimetres, with the piece laid flat'))}</caption>
        <thead><tr><th scope="col">${esc(ui('size'))}</th>${cols.map((c) => `<th scope="col">${esc(t(c))}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((s) => `<tr><th scope="row">${s}</th>${cols.map((c) => `<td class="num">${esc(sizes[s][c.i] || '—')}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`
        : ''
    }
    <p class="sg-note">${esc(L('محتار بين مقاسين؟ راسلنا ونساعدك:', 'Between two sizes? Write to us and we’ll help:'))} <a href="mailto:${CONFIG.emails.support}" dir="ltr">${CONFIG.emails.support}</a></p>`;
}

function renderInfo() {
  const p = product;
  const host = $('[data-info]');
  const name = t(p.name);
  document.title = `${name} — ${isEN() ? 'ZOOOT' : 'زوووط'}`;
  $('[data-crumbs]').innerHTML = `<a href="shop.html">${esc(L('المتجر', 'Shop'))}</a><span aria-hidden="true">/</span><a href="shop.html?type=${p.type}">${esc(t(TYPE_LABEL[p.type]))}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(name)}</span>`;

  let kicker = '';
  let blurb = '';
  let options = '';
  const k = kind();
  const sizeBlock = (no) => `
      <div class="opt-block">
        <p class="opt-title"><span>${no}${esc(ui('size'))}</span>${p.type === 'extra' ? '' : `<button type="button" class="link-btn" data-size-guide-open>${esc(L('دليل المقاسات', 'Fit guide'))}</button>`}</p>
        ${sizeButtons('size', state.size)}
      </div>`;
  if (k === 'plain') {
    kicker = `ZOOOT · ${(TYPE_LABEL[p.type]?.en || '').toUpperCase()}`;
    blurb = t(p.sub);
    options = p.sizes.length ? sizeBlock('') : '';
  } else if (k === 'hoodie') {
    const st = byId(STATEMENTS, p.ref);
    const look = HOODIE_COLORS.find((h) => h.hex === state.hoodie)?.look;
    kicker = `STATEMENT S${st.n} · ${st.en.toUpperCase()}`;
    blurb = L(`عبارة «${st.quote.ar}» على ظهر هودي أوفرسايز. الظهر هو القطعة — والعبارة تحكي عنك قبل ما تتكلم.`, `“${st.quote.en}” on the back of an oversized hoodie. The back is the piece — the statement speaks before you do.`);
    options = `
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${esc(ui('hoodieColor'))}</span><b>${esc(look ? t({ ar: look.ar, en: look.en }) : '')}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${esc(ui('hoodieColor'))}">${HOODIE_COLORS.map(
          (h) => `<button type="button" class="swatch-btn" role="radio" aria-checked="${h.hex === state.hoodie}" data-set="hoodie" data-value="${h.hex}" aria-label="${esc(t({ ar: h.look.ar, en: h.look.en }))}" title="${esc(t({ ar: h.look.ar, en: h.look.en }))}"><i class="sw" style="--c:${h.hex}"></i></button>`,
        ).join('')}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${esc(ui('statement'))}</span><b lang="ar">«${esc(st.quote.ar)}»</b></p>
        ${statementButtons(st.id, true)}
      </div>${p.sizes.length ? sizeBlock('03 · ') : ''}`;
  } else if (k === 'set') {
    const look = byId(LOOKS, p.ref);
    const st = byId(STATEMENTS, state.statement);
    kicker = `LOOK ${look.n} · ${look.en.toUpperCase()}`;
    blurb = L(`إطلالة ${look.ar} كاملة: هودي بلونها، شروال من قماش السوق، و«زوووط» الكبيرة على الظهر. اختر العبارة اللي تبيها على الهودي.`, `The full ${look.en} look: a hoodie in its colour, a souq-fabric sirwal and the big «ZOOOT» across the back. Pick the statement for your hoodie.`);
    options = `
      <div class="opt-block">
        <p class="opt-title"><span>${esc(L('وصفة الألوان', 'Colour recipe'))}</span></p>
        <div class="recipe">
          <span>${esc(L('الهودي', 'Hoodie'))}</span><span class="sw-strip"><i style="--c:${look.hoodie}"></i></span>
          <span>${esc(L('الطباعة', 'Print'))}</span><span class="sw-strip">${look.print.map((c) => `<i style="--c:${c}"></i>`).join('')}</span>
          <span>${esc(L('الشروال', 'Sirwal'))}</span><span class="sw-strip">${look.sirwal.map((c) => `<i style="--c:${c}"></i>`).join('')}</span>
        </div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${esc(ui('statement'))}</span><b lang="ar">«${esc(st.quote.ar)}»</b></p>
        ${statementButtons(st.id, false)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${esc(ui('hoodieSize'))}</span><button type="button" class="link-btn" data-size-guide-open>${esc(L('دليل المقاسات', 'Fit guide'))}</button></p>
        ${sizeButtons('sizeH', state.sizeH)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${esc(ui('sirwalSize'))}</span></p>
        ${sizeButtons('sizeS', state.sizeS)}
      </div>`;
  } else {
    const cw = byId(COLORWAYS, p.ref);
    const fab = byId(FABRICS, state.fabric);
    kicker = `THE ICONIC BACK · ${cw.en.toUpperCase()}`;
    blurb = L(`شروال من أقمشة السوق بقصّة تقليدية، و«زوووط» الكبيرة أعلى الخلف بألوان ${cw.ar}: ${cw.note.ar}.`, `A traditional-cut sirwal in souq fabric, with the big «ZOOOT» across the back in the ${cw.en} colourway: ${cw.note.en.toLowerCase()}.`);
    options = `
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${esc(ui('backLogo'))}</span><b>${esc(t({ ar: cw.ar, en: cw.en }))}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${esc(ui('backLogo'))}">${liveColorways().map(
          (c) => `<button type="button" class="cw-opt" role="radio" aria-checked="${c.id === cw.id}" data-nav-product="${productOfDesign('sirwal', c.id).id}" aria-label="${esc(t({ ar: c.ar, en: c.en }))}" style="--zl-fill:${c.fill};--zl-edge:${c.edge};--zl-shadow:${c.shadow}"><svg aria-hidden="true"><use href="#zooot-logo"/></svg></button>`,
        ).join('')}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${esc(ui('fabric'))}</span><b>${esc(t({ ar: fab.ar, en: fab.en }))}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${esc(ui('fabric'))}">${FABRICS.map(
          (f) => `<button type="button" class="fab-opt" role="radio" aria-checked="${f.id === state.fabric}" data-set="fabric" data-value="${f.id}" aria-label="${esc(t({ ar: f.ar, en: f.en }))}" title="${esc(t({ ar: f.ar, en: f.en }))}" style="background-image:url(${f.img.replace(".webp", "-sm.webp")})"></button>`,
        ).join('')}</div>
      </div>${p.sizes.length ? sizeBlock('03 · ') : ''}`;
  }

  // The owner's own words win over the built-in text.
  if (p.description) blurb = t(p.description);

  const fav = favs.has(p.id);
  host.innerHTML = `
    <p class="kicker">${esc(kicker)}</p>
    <div class="pdp-title-row">
      <h1 class="pdp-title">${esc(name)}</h1>
      <button class="fav-btn fav-btn--lg" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${esc(L('أضف للمفضلة', 'Save to favourites'))}"><svg aria-hidden="true"><use href="#i-heart${fav ? '-fill' : ''}"/></svg></button>
    </div>
    <p class="pdp-price num">${p.compareAt && p.compareAt > p.price ? `<s class="p-was">${formatPrice(p.compareAt)}</s> ` : ''}${formatPrice(p.price)}${soldOut(p) ? ` <span class="tag" style="--tag-bg:var(--magenta);vertical-align:middle">${esc(ui('soldOut'))}</span>` : ''}</p>
    ${p.rating?.count ? `<a class="pdp-rating" href="#reviews">${ratingLine(p.rating)}</a>` : ''}
    ${blurb ? `<p class="pdp-blurb">${esc(blurb)}</p>` : ''}
    <div class="pdp-options">${options}</div>
    ${stockNote()}
    <div class="pdp-actions">
      ${
        soldOut(p)
          ? `<button class="btn btn--block" type="button" disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed"><span>${esc(ui('soldOutLong'))}</span></button>`
          : `<button class="btn btn--block" type="button" data-add data-magnetic="0.15"><svg aria-hidden="true"><use href="#i-bag"/></svg><span>${esc(ui('addToBag'))} — ${formatPrice(p.price)}</span></button>`
      }
    </div>
    ${notifyBox()}
    <p class="pdp-perk"><svg aria-hidden="true"><use href="#i-crown"/></svg><span>${esc(L('تجيك في صندوق زوووط الأسود مع ستيكر الإصدار الأول.', 'Ships in the black ZOOOT box with a first-drop sticker.'))}</span></p>
    <div class="pdp-acc">${details()}</div>`;

  $('[data-buy-name]').textContent = name;
  $('[data-buy-price]').textContent = formatPrice(p.price);
  renderFitGuide();
}

/* -------------------------------------------------------------- sections */
function renderWear() {
  const p = product;
  $('[data-wear]').hidden = kind() === 'plain';
  const steps =
    p.type === 'sirwal'
      ? [
          [L('شدّ الرباط', 'Tie the drawstring'), L('الحزام مطاطي — والرباط يضبطه على مزاجك.', 'The waist is elastic — the drawstring sets it to your mood.')],
          [L('خلّ الكف عند الكاحل', 'Cuffs at the ankle'), L('الساق واسعة والكف يجمعها فوق السنيكرز.', 'Wide legs, gathered by the cuff right above your sneakers.')],
          [L('فوقه هودي', 'Hoodie on top'), L('لون الهودي من أفتح لون في النقشة — أو أسود دايم.', 'Pick the hoodie from the lightest colour in the pattern — or black, always.')],
        ]
      : [
          [L('أوفرسايز دايم', 'Oversized, always'), L('الهودي واسع وكتفه ساقط — خله يرتاح.', 'Wide body, dropped shoulder — let it hang.')],
          [L('الحافة فوق الحزام', 'Hem above the waist'), L('خلّ لسان «زوووط» يبان من تحت الهودي.', 'Let the «ZOOOT» tongue peek out under the hem.')],
          [L('الظهر للشارع', 'The back is for the street'), L('لا تغطي العبارة بشنطة ظهر — الشارع يقرأ الظهر.', 'Don’t cover the statement with a backpack — the street reads the back.')],
        ];
  $('[data-wear]').innerHTML = `
    <div class="container wear-grid">
      <div class="wear-head">
        <p class="kicker">HOW TO WEAR IT</p>
        <h2 class="h1">${esc(L('كيف تلبسه؟', 'How to wear it'))}</h2>
      </div>
      <ol class="wear-steps">${steps.map(([h, d], i) => `<li><span class="num">0${i + 1}</span><h3 class="h3">${esc(h)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
    </div>`;
}

function renderAnatomySection() {
  const sec = $('[data-anatomy]');
  if (!['sirwal', 'set'].includes(kind())) {
    sec.hidden = true;
    return;
  }
  sec.hidden = false;
  sec.innerHTML = `
    <div class="container anatomy-grid">
      <div class="anatomy-copy">
        <p class="kicker">COLORS &amp; FABRICS · TECH</p>
        <h2 class="h1">${esc(L('تشريح الشروال', 'Sirwal anatomy'))}</h2>
        <p class="lead">${esc(L('قصّة تقليدية بروح الشارع: كل تفصيلة لها سبب — من لسان «زوووط» في الحزام إلى الكف عند الكاحل.', 'A traditional cut with a street soul: every detail has a reason — from the «ZOOOT» tongue on the waist to the cuff at the ankle.'))}</p>
      </div>
      <div data-anatomy-figure></div>
    </div>`;
  renderAnatomy($('[data-anatomy-figure]', sec), { colorway: byId(COLORWAYS, state.colorway), fabric: state.fabric, colors: state.colors });
}

function renderRelated() {
  const p = product;
  // First its pair (hoodie i ↔ sirwal i in the dashboard's order), then a mix of everything else.
  const same = PRODUCTS.filter((x) => x.type === p.type);
  const partners = PRODUCTS.filter((x) => x.type === (p.type === 'hoodie' ? 'sirwal' : 'hoodie'));
  const i = Math.max(0, same.indexOf(p));
  const pool = [partners[i % (partners.length || 1)]];
  for (let k = 1; k < PRODUCTS.length; k++) pool.push(same[(i + k) % same.length], partners[(i + k) % (partners.length || 1)]);
  const items = [...new Set([...pool, ...PRODUCTS])].filter((x) => x && x !== p).slice(0, 4);
  $('.pdp-related').hidden = !items.length;
  $('[data-related]').innerHTML = items.map((x) => productCard(x)).join('');
}

function renderAll() {
  initState();
  renderGallery();
  renderInfo();
  renderWear();
  renderAnatomySection();
  renderRelated();
  renderProductReviews($('[data-reviews]'), product.id);
}

/* ---------------------------------------------------------------- actions */
function bindInfo() {
  const info = $('[data-info]');
  info.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav-product]');
    if (nav) {
      const next = productById(nav.dataset.navProduct);
      if (!next || next.id === product.id) return;
      product = next;
      document.body.dataset.pid = next.id;
      history.replaceState(null, '', productUrl(next));
      galleryIndex = 0;
      renderAll();
      if (!reduceMotion) gsap.from('.g-slide.is-active', { opacity: 0, scale: 1.04, duration: 0.6, ease: 'power2.out' });
      return;
    }
    const set = e.target.closest('[data-set]');
    if (set?.getAttribute('aria-disabled') === 'true') {
      // A sold-out size: offer to tell them when it's back.
      state.notifySize = set.dataset.value;
      const keep = window.scrollY;
      renderInfo();
      window.scrollTo(0, keep);
      $('[data-notify] input')?.focus({ preventScroll: true });
      $('[data-notify]')?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    if (set) {
      const key = set.dataset.set;
      state[key] = set.dataset.value;
      if (key === 'size') state.notifySize = null;
      if (key === 'hoodie') {
        // jump to the live render when the colour can't be photographed
        renderGallery();
        if (state.hoodie !== '#151515') showSlide(0);
      } else if (outfit && ['statement', 'fabric'].includes(key)) {
        outfit.update(state);
        if (key === 'fabric') renderAnatomySection();
        const liveIdx = $$('[data-g-slide]').findIndex((s) => s.classList.contains('g-slide--outfit'));
        if (liveIdx > -1) showSlide(liveIdx);
      }
      const keep = window.scrollY;
      renderInfo();
      window.scrollTo(0, keep);
      return;
    }
    if (e.target.closest('[data-size-guide-open]')) {
      $('[data-size-guide]').showModal();
      lockScroll(true);
      return;
    }
    if (e.target.closest('[data-add]')) add();
  });
  info.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-notify]');
    if (!form) return;
    e.preventDefault();
    const msg = $('[data-notify-msg]', form);
    const phone = form.phone.value.trim();
    msg.classList.remove('is-error');
    if (phone.replace(/\D/g, '').length < 9) {
      msg.textContent = L('اكتب رقم جوال صحيح، مثل 0551234567', 'Enter a valid mobile, e.g. 0551234567');
      msg.classList.add('is-error');
      form.phone.focus();
      return;
    }
    const btn = $('[type=submit]', form);
    btn.classList.add('is-busy');
    try {
      const api = await publicApi();
      await api.stockAlert({ pid: product.id, size: form.dataset.size || null, phone, lang: getLang() });
      notifyPhone = phone;
      try {
        localStorage.setItem('zooot-notify-phone', phone);
      } catch {
        /* ignore */
      }
      form.innerHTML = `<p class="notify-h notify-done"><svg aria-hidden="true"><use href="#i-check"/></svg><span>${esc(L('تم! بنرسل لك واتساب أول ما يرجع ✦', 'Done! We’ll WhatsApp you as soon as it’s back ✦'))}</span></p>`;
    } catch (err) {
      btn.classList.remove('is-busy');
      msg.textContent = String(err?.message).includes('invalid_phone')
        ? L('اكتب رقم جوال صحيح، مثل 0551234567', 'Enter a valid mobile, e.g. 0551234567')
        : L('ما قدرنا نسجّل طلبك — جرّب مرة ثانية.', 'We couldn’t save that — try again.');
      msg.classList.add('is-error');
    }
  });
}

function add() {
  const p = product;
  if (soldOut(p) || (p.type !== 'set' && state.size && soldOut(p, state.size))) {
    toast(soldOut(p) ? ui('soldOutLong') : ui('sizeSoldOut'));
    return;
  }
  const k = kind();
  const missing = k === 'set' ? !state.sizeH || !state.sizeS : p.sizes.length && !state.size;
  if (missing) {
    toast(k === 'set' ? ui('pickSizes') : ui('pickSize'));
    const group = $('[data-info] [data-set^="size"]')?.closest('.opt-block');
    if (group && !reduceMotion) gsap.fromTo(group, { x: -10 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
    group?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    return;
  }
  const st = byId(STATEMENTS, state.statement);
  const options = [];
  const size = state.size ? [{ label: UI.size, value: state.size }] : [];
  if (k === 'plain') {
    options.push(...size);
  } else if (k === 'hoodie') {
    const look = HOODIE_COLORS.find((h) => h.hex === state.hoodie)?.look;
    options.push({ label: UI.hoodieColor, value: { ar: look.ar, en: look.en }, swatch: state.hoodie }, ...size);
  } else if (k === 'set') {
    options.push({ label: UI.statement, value: `S${st.n}` }, { label: UI.hoodieSize, value: state.sizeH }, { label: UI.sirwalSize, value: state.sizeS });
  } else {
    const fab = byId(FABRICS, state.fabric);
    options.push({ label: UI.fabric, value: { ar: fab.ar, en: fab.en } }, ...size);
  }
  addToCart({ pid: p.id, name: p.name, img: p.imgs[0], price: p.price, options });
}

function bindBuyBar() {
  const bar = $('[data-buy-bar]');
  const io = new IntersectionObserver(([en]) => (bar.hidden = en.isIntersecting || en.boundingClientRect.top > 0), { threshold: 0 });
  const watch = () => {
    const btn = $('[data-add]');
    if (btn) io.observe(btn);
  };
  watch();
  $('[data-buy-scroll]').addEventListener('click', () => add());
  return watch;
}

boot({
  async setup() {
    product = await findProduct();
    if (!product) return location.replace('shop.html'); // everything is hidden right now
    document.body.dataset.pid = product.id;
    let pics = product.imgs.join();
    renderAll();
    bindGallery();
    bindInfo();
    const rewatch = bindBuyBar();
    bindQuickAdd($('[data-related]'), PRODUCTS);
    const sg = $('[data-size-guide]');
    sg.addEventListener('close', () => lockScroll(false));
    sg.addEventListener('click', (e) => {
      if (e.target === sg || e.target.closest('[data-size-guide-close]')) sg.close();
    });
    window.addEventListener('langchange', () => {
      renderAll();
      rewatch();
      ScrollTrigger.refresh();
    });
    // Price / stock changed in the owner dashboard → refresh the buy box in place.
    window.addEventListener('catalog:change', () => {
      const keep = window.scrollY;
      if (product.imgs.join() !== pics) renderGallery();
      pics = product.imgs.join();
      renderInfo();
      renderRelated();
      window.scrollTo(0, keep);
    });
    const mo = new MutationObserver(rewatch);
    mo.observe($('[data-info]'), { childList: true });
  },
  intro() {
    if (reduceMotion) return;
    gsap.from('.g-stage', { clipPath: 'inset(0 0 100% 0 round 24px)', duration: 1.2, ease: 'expo.out' });
    gsap.from('.pdp-info > *', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06, delay: 0.15 });
  },
});
