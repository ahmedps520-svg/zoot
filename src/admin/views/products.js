import { ONE, SIZES } from '../../js/backend/model.js';
import { reload, render, store } from '../main.js';
import { L, bad, confirmDialog, dialog, esc, icon, img, money, moneyHTML, num, tr } from '../ui.js';
import { uploadProductPhoto } from '../photo.js';
import { busy, empty, mount, publicRoot, statTile } from './common.js';

const state = { q: '', filter: '', view: '' };
const FILTERS = [
  { id: '', ar: 'الكل', en: 'All' },
  { id: 'hoodie', ar: 'هوديز', en: 'Hoodies' },
  { id: 'sirwal', ar: 'شراويل', en: 'Sirwals' },
  { id: 'extra', ar: 'إكسسوارات', en: 'Accessories' },
  { id: 'out', ar: 'نفد', en: 'Sold out' },
  { id: 'low', ar: 'قارب يخلص', en: 'Low stock' },
  { id: 'hidden', ar: 'مخفي', en: 'Hidden' },
];
/** What a new product can be. Hoodies and sirwals get the clothing sizes ticked; an accessory is one size. */
const KINDS = [
  { id: 'hoodie', ar: 'هودي', en: 'Hoodie', sizes: SIZES },
  { id: 'sirwal', ar: 'شروال', en: 'Sirwal', sizes: SIZES },
  { id: 'extra', ar: 'إكسسوار', en: 'Accessory', sizes: [] },
];
/** Old sets and the custom set: no longer sold, listed only under "Hidden". */
const retired = (p) => !p.active && ['set', 'custom'].includes(p.type);
const storeUrl = (p) => `${publicRoot()}product.html?id=${encodeURIComponent(p.id)}`;
const LOW = 2;
const keysOf = (p) => (p.sizes?.length ? p.sizes : [ONE]);
const unitsOf = (p) => (p.stock ? Object.values(p.stock).reduce((s, v) => s + Number(v || 0), 0) : null);
const isLow = (p) => p.stock && Object.values(p.stock).some((v) => Number(v) <= LOW);

function visible() {
  const q = state.q.toLowerCase();
  return store.products.filter((p) => {
    if (q && !(JSON.stringify(p.name).toLowerCase().includes(q) || p.id.toLowerCase().includes(q))) return false;
    switch (state.filter) {
      case 'hoodie':
      case 'sirwal':
      case 'extra':
        return p.type === state.filter;
      case 'out':
        return p.out_of_stock || unitsOf(p) === 0;
      case 'low':
        return p.active && (p.out_of_stock || isLow(p));
      case 'hidden':
        return !p.active;
      default:
        return !retired(p);
    }
  }).sort((a, b) => Number(b.active) - Number(a.active)); // what's on sale first, each part in shop order
}

function stockHTML(p) {
  if (p.type === 'custom') return `<small class="muted">${esc(L('حسب الطلب', 'Made to order'))}</small>`;
  if (!p.stock) return `<button class="b b-sm b-ghost" type="button" data-track="${esc(p.id)}">${icon('box')}${esc(L('تتبّع المخزون', 'Track stock'))}</button>`;
  return `<div class="stock-grid">${keysOf(p)
    .map((k) => {
      const v = Number(p.stock[k] ?? 0);
      return `<label class="stock-cell"><span>${k === ONE ? L('الكمية', 'Qty') : k}</span><input type="number" min="0" max="9999" inputmode="numeric" value="${v}" data-stock="${esc(p.id)}" data-key="${esc(k)}" class="${v === 0 ? 'is-zero' : v <= LOW ? 'is-low' : ''}" aria-label="${esc(`${tr(p.name)} ${k}`)}"></label>`;
    })
    .join('')}</div>`;
}

function switches(p) {
  return `<label class="switch" title="${esc(L('يوقف البيع في المتجر ويظهر «نفد»', 'Stops sales and shows “Sold out” in the store'))}"><input type="checkbox" class="is-danger" data-flag="out_of_stock" data-id="${esc(p.id)}" ${p.out_of_stock ? 'checked' : ''}>${esc(L('نفد', 'Sold out'))}</label>
    <label class="switch" title="${esc(L('يظهر في المتجر', 'Shown in the store'))}"><input type="checkbox" data-flag="active" data-id="${esc(p.id)}" ${p.active ? 'checked' : ''}>${esc(L('ظاهر', 'Visible'))}</label>`;
}

function priceHTML(p) {
  return `<div style="display:grid;gap:4px"><input class="in price-in" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.price)}" data-price="${esc(p.id)}" aria-label="${esc(L('السعر', 'Price'))}">
    ${p.compare_at_price ? `<small class="muted" style="text-decoration:line-through;text-align:center">${esc(money(p.compare_at_price))}</small>` : ''}</div>`;
}

const thumb = (p) => (p.images?.[0] ? `<img src="${esc(img(p.images[0]))}" alt="" loading="lazy">` : `<span style="display:block;width:44px;height:54px;border-radius:9px;background:var(--yellow)"></span>`);

function tableHTML(list) {
  return `<div class="card" style="padding-top:6px"><div class="t-wrap"><table class="t p-table">
    <thead><tr><th></th><th>${esc(L('المنتج', 'Product'))}</th><th>${esc(L('السعر', 'Price'))}</th><th>${esc(L('المخزون', 'Stock'))}</th><th>${esc(L('الحالة', 'Status'))}</th><th></th></tr></thead>
    <tbody>${list
      .map(
        (p) => `<tr style="${p.active ? '' : 'opacity:.6'}">
        <td>${thumb(p)}</td>
        <td><strong>${esc(tr(p.name))}</strong><br><small class="muted" dir="ltr">${esc(p.id)}</small>${p.stock ? `<br><small class="muted">${esc(L('المجموع', 'Total'))}: <span class="num">${num(unitsOf(p))}</span></small>` : ''}</td>
        <td>${priceHTML(p)}</td>
        <td>${stockHTML(p)}</td>
        <td><div style="display:grid;gap:8px">${switches(p)}</div></td>
        <td><button class="b b-sm b-ghost" type="button" data-edit="${esc(p.id)}">${icon('edit')}${esc(L('تعديل', 'Edit'))}</button></td>
      </tr>`,
      )
      .join('')}</tbody></table></div></div>`;
}

function cardsHTML(list) {
  return `<div class="p-cards">${list
    .map(
      (p) => `<article class="card p-card2 ${p.active ? '' : 'is-off'}">
      <div class="head">${thumb(p).replace('<img', '<img style="width:54px;height:66px"')}<div><strong style="line-height:1.35">${esc(tr(p.name))}</strong><br><small class="muted">${p.stock ? `${num(unitsOf(p))} ${esc(L('قطعة', 'pcs'))}` : esc(L('بدون تتبّع', 'Not tracked'))}</small></div>
        <button class="b b-sm b-ghost b-icon" type="button" data-edit="${esc(p.id)}" aria-label="${esc(L('تعديل', 'Edit'))}">${icon('edit')}</button></div>
      <div class="spread">${priceHTML(p)}<div class="row">${switches(p)}</div></div>
      ${stockHTML(p)}
    </article>`,
    )
    .join('')}</div>`;
}

/** The product's photos in order (first = main), with upload and the photos other products use. Lives in the dialog. */
function photoPicker(initial) {
  let picked = [...(initial || [])];
  let uploading = 0;
  const library = [...new Set(store.products.filter((p) => !retired(p)).flatMap((p) => p.images || []))].filter((s) => !/^data:/.test(s));
  const paint = (d) => {
    const rest = library.filter((s) => !picked.includes(s));
    d.querySelector('[data-photos]').innerHTML = `${picked
      .map(
        (s, i) => `<div class="photo ${i ? '' : 'is-main'}"><img src="${esc(img(s))}" alt="">
          ${i ? `<button type="button" class="photo-main" data-photo-main="${i}">${esc(L('خلها الرئيسية', 'Make main'))}</button>` : `<span class="photo-main">${esc(L('الرئيسية', 'Main'))}</span>`}
          <button type="button" class="photo-x" data-photo-x="${i}" aria-label="${esc(L('شيل الصورة', 'Remove photo'))}">${icon('x')}</button></div>`,
      )
      .join('')}${'<div class="photo is-loading" role="status"><span class="spin"></span></div>'.repeat(uploading)}
      <label class="photo photo-add">${icon('upload')}<span>${esc(picked.length ? L('أضف صور', 'Add photos') : L('ارفع الصور', 'Upload photos'))}</span><input type="file" accept="image/*" multiple data-upload></label>`;
    const lib = d.querySelector('[data-library]');
    lib.closest('details').hidden = !rest.length;
    lib.innerHTML = rest.map((s) => `<button type="button" data-photo-add="${esc(s)}"><img src="${esc(img(s))}" alt="" loading="lazy"></button>`).join('');
    d.querySelectorAll('.dlg-foot [type=submit]').forEach((b) => (b.disabled = uploading > 0));
  };
  const upload = async (d, files) => {
    files = [...files].filter((f) => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
    uploading += files.length;
    paint(d);
    for (const f of files) {
      try {
        picked.push(await uploadProductPhoto(f));
      } catch (ex) {
        bad(ex);
      }
      uploading -= 1;
      paint(d);
    }
  };
  return {
    html: `<div class="f"><span>${esc(L('الصور — الأولى تظهر في المتجر، والأفضل صور طولية', 'Photos — the first one shows in the shop; upright photos look best'))}</span><div class="photos" data-photos></div>
      <details class="photo-lib"><summary>${esc(L('أو اختر من صور المتجر', 'Or pick from the shop’s photos'))}</summary><div class="img-picker" data-library></div></details></div>`,
    bind(d) {
      paint(d);
      d.addEventListener('click', (e) => {
        const b = e.target.closest('[data-photo-main], [data-photo-x], [data-photo-add]');
        if (!b) return;
        if (b.dataset.photoAdd) picked.push(b.dataset.photoAdd);
        else {
          const [s] = picked.splice(Number(b.dataset.photoMain ?? b.dataset.photoX), 1);
          if (b.dataset.photoMain) picked.unshift(s);
        }
        paint(d);
      });
      d.addEventListener('change', (e) => e.target.matches('[data-upload]') && upload(d, e.target.files));
      const zone = d.querySelector('[data-photos]');
      zone.addEventListener('dragover', (e) => e.preventDefault());
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        upload(d, e.dataTransfer.files);
      });
    },
    value: () => picked,
  };
}

/** A readable, unused address for a new product: hoodie-midnight, cap-black, or p-xxxx when there's no English name. */
function newId(type, nameEn) {
  const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w && w !== type && w !== 'zooot').join('-').slice(0, 40).replace(/-$/, '');
  const base = [type === 'extra' ? '' : type, slug || Date.now().toString(36)].filter(Boolean).join('-');
  let id = base;
  for (let n = 2; store.products.some((p) => p.id === id); n++) id = `${base}-${n}`;
  return id;
}

async function editProduct(p) {
  const isNew = !p;
  p ||= { type: 'hoodie', name: {}, sub: {}, description: {}, price: '', compare_at_price: null, sizes: [...SIZES], images: [], stock: null, active: true };
  const pics = photoPicker(p.images);
  const v = (o, k) => esc(o?.[k] || '');
  const fixedSizes = ['set', 'custom'].includes(p.type);
  const qty = (k) => esc(p.stock ? (p.stock[k] ?? 0) : '');
  const cell = (k, label) => `<label class="stock-cell" data-qty-cell="${k}"><span>${esc(label)}</span><input name="qty_${k}" type="number" min="0" max="9999" step="1" inputmode="numeric" value="${qty(k)}" placeholder="∞"></label>`;
  const r = await dialog({
    title: isNew ? L('منتج جديد', 'New product') : tr(p.name),
    wide: true,
    body: `
      ${
        p.ref || fixedSizes
          ? ''
          : `<div class="f"><span>${esc(L('وش نوعه؟', 'What is it?'))}</span><div class="chips">${KINDS.map((k) => `<label class="check chip"><input type="radio" name="type" value="${k.id}" ${p.type === k.id ? 'checked' : ''}>${esc(L(k.ar, k.en))}</label>`).join('')}</div></div>`
      }
      ${pics.html}
      <div class="grid-2">
        <label class="f"><span>${esc(L('الاسم بالعربي *', 'Name (Arabic) *'))}</span><input name="name_ar" required maxlength="80" value="${v(p.name, 'ar')}" placeholder="هودي «زوووط الليل»"></label>
        <label class="f"><span>${esc(L('الاسم بالإنجليزي', 'Name (English)'))}</span><input name="name_en" dir="ltr" maxlength="80" value="${v(p.name, 'en')}" placeholder="Midnight Hoodie"></label>
        <label class="f"><span>${esc(L('السعر (ر.س) *', 'Price (SAR) *'))}</span><input name="price" type="number" min="1" step="0.01" inputmode="decimal" required value="${esc(p.price)}"></label>
        <label class="f"><span>${esc(L('السعر قبل الخصم (اختياري)', 'Price before discount (optional)'))}</span><input name="compare_at_price" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.compare_at_price ?? '')}"></label>
      </div>
      ${
        fixedSizes
          ? ''
          : `<div class="f"><span>${esc(L('المقاسات', 'Sizes'))}</span><div class="chips">${SIZES.map((s) => `<label class="check chip"><input type="checkbox" name="size_${s}" ${p.sizes?.includes(s) ? 'checked' : ''}>${s}</label>`).join('')}</div>
        <small class="muted" data-one-size>${esc(L('ما اخترت مقاس = مقاس واحد يناسب الكل.', 'No size ticked = one size for everyone.'))}</small></div>
      <div class="f"><span>${esc(L('كم قطعة عندك؟', 'How many do you have?'))}</span><div class="stock-grid stock-grid--form">${SIZES.map((s) => cell(s, s)).join('')}${cell(ONE, L('الكمية', 'Quantity'))}</div>
        <small class="muted">${esc(L('كل طلب ينقص العدد لحاله، ولما يوصل صفر يصير «نفد». خلها فاضية كلها لو ما تبي تحسب الكمية.', 'Every order lowers the count, and at zero the size shows “Sold out”. Leave them all empty to sell without counting.'))}</small></div>`
      }
      <div class="grid-2">
        <label class="f"><span>${esc(L('سطر قصير تحت الاسم', 'Short line under the name'))}</span><input name="sub_ar" maxlength="90" value="${v(p.sub, 'ar')}"></label>
        <label class="f"><span>${esc(L('السطر القصير بالإنجليزي', 'Short line (English)'))}</span><input name="sub_en" dir="ltr" maxlength="90" value="${v(p.sub, 'en')}"></label>
        <label class="f"><span>${esc(L('الوصف', 'Description'))}</span><textarea name="desc_ar" maxlength="800">${v(p.description, 'ar')}</textarea></label>
        <label class="f"><span>${esc(L('الوصف بالإنجليزي', 'Description (English)'))}</span><textarea name="desc_en" dir="ltr" maxlength="800">${v(p.description, 'en')}</textarea></label>
      </div>
      <div class="spread">
        <label class="switch"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}>${esc(L('ظاهر في المتجر', 'Visible in the shop'))}</label>
        ${isNew ? '' : `<label class="row"><span class="muted">${esc(L('الترتيب في المتجر', 'Order in the shop'))}</span><input class="in" name="sort" type="number" step="1" value="${esc(p.sort)}" style="width:90px"></label>`}
        ${!isNew && p.active ? `<a class="b b-sm b-ghost" href="${esc(storeUrl(p))}" target="_blank" rel="noopener">${esc(L('شوفه في المتجر', 'View in the shop'))}</a>` : ''}
      </div>`,
    actions: [
      ...(!isNew && !p.builtin ? [{ label: L('حذف', 'Delete'), value: 'delete', cls: 'b-danger' }] : []),
      { label: L('إلغاء', 'Cancel'), value: '', cls: 'b-ghost' },
      { label: isNew ? L('أضف المنتج', 'Add product') : L('حفظ', 'Save'), value: 'ok', cls: 'b-primary', submit: true, run: (d, btn) => submit(d, btn) },
    ],
    onOpen(d) {
      pics.bind(d);
      const form = d.querySelector('form');
      const sync = () => {
        const on = SIZES.filter((s) => form.elements[`size_${s}`]?.checked);
        d.querySelectorAll('[data-qty-cell]').forEach((c) => (c.hidden = c.dataset.qtyCell === ONE ? on.length > 0 : !on.includes(c.dataset.qtyCell)));
        const hint = d.querySelector('[data-one-size]');
        if (hint) hint.hidden = on.length > 0;
      };
      form.addEventListener('change', (e) => {
        if (e.target.name === 'type') SIZES.forEach((s) => (form.elements[`size_${s}`].checked = KINDS.find((k) => k.id === e.target.value).sizes.includes(s)));
        sync();
      });
      sync();
    },
  });

  async function submit(d, btn) {
    const sizes = fixedSizes ? p.sizes || [] : SIZES.filter((s) => d[`size_${s}`]);
    const price = Number(d.price);
    const before = d.compare_at_price === '' ? null : Number(d.compare_at_price);
    if (before !== null && before <= price) {
      bad(new Error(L('السعر قبل الخصم لازم يكون أعلى من السعر', 'The price before discount must be higher than the price')));
      return false;
    }
    if (!pics.value().length && d.active && !(await confirmDialog(L('ما أضفت صورة. ينعرض في المتجر بدون صورة؟', 'There’s no photo. Show it in the shop without one?'), { okLabel: L('إيه', 'Yes') }))) return false;
    const name_ar = d.name_ar.trim();
    const patch = {
      name: { ar: name_ar, en: d.name_en.trim() || name_ar },
      sub: { ar: d.sub_ar.trim(), en: d.sub_en.trim() || d.sub_ar.trim() },
      description: d.desc_ar.trim() || d.desc_en.trim() ? { ar: d.desc_ar.trim(), en: d.desc_en.trim() } : null,
      price,
      compare_at_price: before,
      images: pics.value(),
      sizes,
      active: Boolean(d.active),
      ...(d.type ? { type: d.type } : {}),
      ...(isNew ? {} : { sort: Math.round(Number(d.sort)) || p.sort }),
    };
    if (!fixedSizes) {
      const keys = keysOf({ sizes });
      const count = (k) => String(d[`qty_${k}`] ?? '').trim();
      const stock = keys.some((k) => count(k) !== '') ? Object.fromEntries(keys.map((k) => [k, Math.max(0, Math.round(Number(count(k)) || 0))])) : null;
      // Orders may have come in while this was open: counts are only written when they were changed here.
      const same = p.stock ? stock && keys.length === Object.keys(p.stock).length && keys.every((k) => k in p.stock && stock[k] === Number(p.stock[k])) : !stock;
      if (isNew || !same) patch.stock = stock;
    }
    if (isNew) {
      patch.id = newId(d.type, d.name_en);
      patch.sort = Math.max(0, ...store.products.map((x) => x.sort || 0)) + 10;
    }
    return busy(btn, () => (isNew ? store.api.productsApi.create(patch) : store.api.productsApi.save(p.id, patch)), isNew ? (patch.active ? L('انضاف وصار في المتجر', 'Added, it’s in the shop now') : L('انضاف (مخفي)', 'Added (hidden)')) : L('انحفظ', 'Saved'));
  }

  if (!r) return;
  if (r.value === 'delete') {
    if (!(await confirmDialog(L('حذف المنتج نهائيًا؟ الطلبات القديمة ما تتأثر.', 'Delete this product for good? Past orders are kept.'), { danger: true, okLabel: L('حذف', 'Delete') }))) return;
    await busy(null, () => store.api.productsApi.remove(p.id).then(() => true), L('انحذف المنتج', 'Product deleted'));
  }
  await reload(['products']);
  render({ soft: true, force: true });
}

async function trackStock(p) {
  const keys = keysOf(p);
  const r = await dialog({
    title: L('كم القطع المتوفرة؟', 'How many do you have?'),
    body: `<p class="muted">${esc(tr(p.name))}</p><div class="stock-grid" style="gap:10px">${keys
      .map((k) => `<label class="stock-cell"><span>${k === ONE ? L('الكمية', 'Qty') : k}</span><input name="k_${esc(k)}" type="number" min="0" inputmode="numeric" value="0" required style="width:64px;min-height:40px"></label>`)
      .join('')}</div><p class="muted" style="font-size:13px">${esc(L('بعدها كل طلب ينقص المخزون تلقائيًا، والإلغاء يرجّعه. لما يوصل صفر يتوقف البيع لذاك المقاس.', 'From now on every order deducts stock and cancellations add it back. At zero, that size stops selling.'))}</p>`,
    actions: [
      { label: L('إلغاء', 'Cancel'), value: '', cls: 'b-ghost' },
      { label: L('ابدأ التتبّع', 'Start tracking'), value: 'ok', cls: 'b-primary', submit: true },
    ],
  });
  if (!r) return;
  const stock = Object.fromEntries(keys.map((k) => [k, Math.max(0, Number(r.data[`k_${k}`]) || 0)]));
  await save(p.id, { stock }, L('بدأ تتبّع المخزون', 'Stock tracking on'));
  render({ soft: true, force: true });
}

async function save(id, patch, msg = L('انحفظ', 'Saved')) {
  const out = await busy(null, () => store.api.productsApi.save(id, patch), msg);
  if (out) {
    const i = store.products.findIndex((p) => p.id === id);
    if (i >= 0) store.products[i] = out;
  }
  return out;
}

export default {
  render(host, { query, soft }) {
    if (!soft) {
      state.q = query.q || '';
      state.filter = query.filter || '';
    }
    state.view ||= matchMedia('(max-width: 960px)').matches ? 'cards' : 'table';
    const list = visible();
    const sellable = store.products.filter((p) => p.active && p.type !== 'custom');
    const tracked = store.products.filter((p) => p.stock);
    const units = tracked.reduce((s, p) => s + unitsOf(p), 0);
    const value = tracked.reduce((s, p) => s + unitsOf(p) * Number(p.price), 0);
    const soldOut = sellable.filter((p) => p.out_of_stock || unitsOf(p) === 0).length;
    const low = sellable.filter((p) => !p.out_of_stock && isLow(p) && unitsOf(p) !== 0).length;

    const el = mount(
      host,
      `<div class="kpis">
        ${statTile({ label: L('منتجات معروضة', 'Live products'), value: `<span class="num">${num(sellable.length)}</span>`, hint: L(`من ${store.products.length}`, `of ${store.products.length}`) })}
        ${statTile({ label: L('قطع بالمخزون', 'Units in stock'), value: `<span class="num">${num(units)}</span>`, hint: tracked.length ? L(`${tracked.length} منتج متتبّع`, `${tracked.length} tracked`) : L('ما فيه تتبّع للحين', 'Nothing tracked yet') })}
        ${statTile({ label: L('قيمة المخزون', 'Stock value'), value: moneyHTML(value), hint: L('بسعر البيع', 'at retail price') })}
        <button class="card stat" type="button" data-filter="out" style="text-align:start"><span class="stat-label">${esc(L('نفد', 'Sold out'))}</span><span class="stat-value" style="color:${soldOut ? 'var(--bad)' : 'inherit'}">${num(soldOut)}</span><span class="delta">${esc(L(`${low} قارب يخلص`, `${low} running low`))}</span></button>
      </div>
      <div class="toolbar">
        <label class="search grow" style="width:auto"><span class="sr">${esc(L('بحث', 'Search'))}</span>${icon('search')}<input class="in" type="search" data-q value="${esc(state.q)}" placeholder="${esc(L('ابحث عن منتج…', 'Search products…'))}"></label>
        <div class="seg" role="group" aria-label="${esc(L('طريقة العرض', 'View'))}">
          <button type="button" data-view="table" aria-pressed="${state.view === 'table'}">${icon('list')}${esc(L('جدول', 'Table'))}</button>
          <button type="button" data-view="cards" aria-pressed="${state.view === 'cards'}">${icon('board')}${esc(L('بطاقات', 'Cards'))}</button>
        </div>
        <button class="b b-primary" type="button" data-new>${icon('plus')}${esc(L('منتج جديد', 'New product'))}</button>
      </div>
      <div class="chips">${FILTERS.map((f) => `<button class="chip" type="button" data-filter="${f.id}" aria-pressed="${state.filter === f.id}">${esc(L(f.ar, f.en))}</button>`).join('')}</div>
      <div data-list>${list.length ? (state.view === 'cards' ? cardsHTML(list) : tableHTML(list)) : `<div class="card">${empty(L('ما فيه منتجات هنا', 'Nothing here'))}</div>`}</div>`,
    );

    let t;
    el.querySelector('[data-q]').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.q = e.target.value.trim();
        const l = visible();
        el.querySelector('[data-list]').innerHTML = l.length ? (state.view === 'cards' ? cardsHTML(l) : tableHTML(l)) : `<div class="card">${empty(L('ما فيه منتجات هنا', 'Nothing here'))}</div>`;
      }, 140);
    });

    el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-filter]');
      if (f) {
        state.filter = state.filter === f.dataset.filter && f.dataset.filter ? '' : f.dataset.filter;
        history.replaceState(null, '', `#/products${state.filter ? `?filter=${state.filter}` : ''}`);
        return render({ soft: true, force: true });
      }
      const v = e.target.closest('[data-view]');
      if (v) {
        state.view = v.dataset.view;
        return render({ soft: true, force: true });
      }
      if (e.target.closest('[data-new]')) return editProduct(null);
      const ed = e.target.closest('[data-edit]');
      if (ed) return editProduct(store.products.find((p) => p.id === ed.dataset.edit));
      const tr_ = e.target.closest('[data-track]');
      if (tr_) return trackStock(store.products.find((p) => p.id === tr_.dataset.track));
    });

    el.addEventListener('change', async (e) => {
      const t2 = e.target;
      if (t2.matches('[data-flag]')) {
        const k = t2.dataset.flag;
        const out = await save(t2.dataset.id, { [k]: t2.checked }, k === 'out_of_stock' ? (t2.checked ? L('صار «نفد» في المتجر', 'Now “Sold out” in the store') : L('رجع متوفر في المتجر', 'Back on sale')) : t2.checked ? L('ظاهر في المتجر', 'Visible in the store') : L('مخفي من المتجر', 'Hidden from the store'));
        if (!out) t2.checked = !t2.checked;
      } else if (t2.matches('[data-price]')) {
        const v = Number(t2.value);
        if (t2.value === '' || v < 0) return bad(new Error(L('سعر غير صحيح', 'Invalid price')));
        await save(t2.dataset.price, { price: v }, L(`السعر الجديد ${money(v)}`, `New price ${money(v)}`));
      } else if (t2.matches('[data-stock]')) {
        const p = store.products.find((x) => x.id === t2.dataset.stock);
        const v = Math.max(0, Math.round(Number(t2.value) || 0));
        t2.value = v;
        t2.className = v === 0 ? 'is-zero' : v <= LOW ? 'is-low' : '';
        await save(p.id, { stock: { ...p.stock, [t2.dataset.key]: v } }, L('تحدّث المخزون', 'Stock updated'));
      }
    });
    return () => clearTimeout(t);
  },
};

