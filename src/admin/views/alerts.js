import { reload, render, store } from '../main.js';
import { L, ago, confirmDialog, esc, icon, img, num, tr } from '../ui.js';
import { busy, empty, mount, publicRoot, statTile, waHref } from './common.js';

/** "Tell me when it's back" requests, grouped by piece + size, with a one-tap WhatsApp message each. */
const state = { show: 'waiting' };

const productOf = (id) => store.products.find((p) => p.id === id);
const inStock = (p, size) => {
  if (!p || !p.active || p.out_of_stock) return false;
  if (!p.stock) return true;
  if (size && size in p.stock) return Number(p.stock[size]) > 0;
  return Object.values(p.stock).some((v) => Number(v) > 0);
};
const productUrl = (id) => `${publicRoot()}product.html?id=${encodeURIComponent(id)}`;

export const waitingAlerts = () => (store.stockAlerts || []).filter((a) => a.status === 'waiting').length;

function message(a, p) {
  const name = (a.name || '').split(' ')[0];
  const piece = p ? tr(p.name) : a.product_id;
  const size = a.size && a.size !== 'ONE' ? (a.lang === 'en' ? ` in ${a.size}` : ` مقاس ${a.size}`) : '';
  return a.lang === 'en'
    ? `Hi${name ? ` ${name}` : ''}! ${piece}${size} is back at ZOOOT ✦ Grab it before it goes again: ${productUrl(a.product_id)}`
    : `هلا${name ? ` ${name}` : ''}! ${piece}${size} رجع متوفر في زوووط ✦ الحق عليه قبل يخلص: ${productUrl(a.product_id)}`;
}

export default {
  render(host) {
    const all = store.stockAlerts || [];
    const list = all.filter((a) => !state.show || a.status === state.show);
    const groups = new Map();
    list.forEach((a) => {
      const k = `${a.product_id}|${a.size || ''}`;
      if (!groups.has(k)) groups.set(k, { product_id: a.product_id, size: a.size, rows: [] });
      groups.get(k).rows.push(a);
    });
    const sorted = [...groups.values()].sort((x, y) => Number(inStock(productOf(y.product_id), y.size)) - Number(inStock(productOf(x.product_id), x.size)) || y.rows.length - x.rows.length);
    const backNow = sorted.filter((g) => inStock(productOf(g.product_id), g.size) && g.rows.some((r) => r.status === 'waiting')).length;
    const chip = (id, label, n) => `<button class="chip" type="button" data-show="${id}" aria-pressed="${state.show === id}">${esc(label)} <b>${num(n)}</b></button>`;

    const el = mount(
      host,
      `<p class="muted">${esc(L('عملاء ضغطوا «نبّهني لما يرجع» على مقاس أو قطعة خلصت. لما ترجّع المخزون، اضغط واتساب جنب كل اسم — الرسالة جاهزة مع رابط القطعة.', 'Customers who tapped “Tell me when it’s back” on a sold-out size or piece. When you restock, tap WhatsApp next to each name — the message is ready with the product link.'))}</p>
      <div class="kpis">
        ${statTile({ label: L('ينتظرون', 'Waiting'), value: `<span class="num">${num(waitingAlerts())}</span>` })}
        ${statTile({ label: L('رجعت متوفرة الحين', 'Back in stock now'), value: `<span class="num" style="color:${backNow ? 'var(--ok)' : 'inherit'}">${num(backNow)}</span>`, hint: backNow ? L('بلّغهم!', 'Let them know!') : '' })}
        ${statTile({ label: L('تم تبليغهم', 'Notified'), value: `<span class="num">${num(all.filter((a) => a.status === 'notified').length)}</span>` })}
      </div>
      <section class="card" style="display:grid;gap:14px">
        <div class="chips">${chip('waiting', L('ينتظرون', 'Waiting'), waitingAlerts())}${chip('notified', L('تم تبليغهم', 'Notified'), all.filter((a) => a.status === 'notified').length)}${chip('', L('الكل', 'All'), all.length)}</div>
        ${
          sorted.length
            ? sorted
                .map((g) => {
                  const p = productOf(g.product_id);
                  const back = inStock(p, g.size);
                  return `<article class="al-group${back ? ' is-back' : ''}">
              <div class="al-head">
                ${p?.images?.[0] ? `<img src="${esc(img(p.images[0]))}" alt="" width="44" height="54">` : ''}
                <div class="grow"><b>${esc(p ? tr(p.name) : g.product_id)}</b><small class="muted">${g.size && g.size !== 'ONE' ? `${esc(L('المقاس', 'Size'))} <b dir="ltr">${esc(g.size)}</b> · ` : ''}${esc(L(`${g.rows.length} شخص`, `${g.rows.length} ${g.rows.length === 1 ? 'person' : 'people'}`))}</small></div>
                ${
                  back
                    ? `<span class="badge" style="--c:var(--ok)"><i></i>${esc(L('رجع متوفر', 'Back in stock'))}</span>`
                    : `<a class="b b-sm" href="#/products">${icon('box')}${esc(L('عدّل المخزون', 'Edit stock'))}</a>`
                }
              </div>
              <ul class="al-rows">${g.rows
                .map(
                  (a) => `<li data-id="${esc(a.id)}">
                  <div class="grow"><b dir="auto">${esc(a.name || L('بدون اسم', 'No name'))}</b> <small class="muted" dir="ltr">${esc(a.phone)}</small><br><small class="muted">${esc(ago(a.created_at))}${a.status === 'notified' ? ` · ${esc(L('تم التبليغ', 'Notified'))} ${esc(ago(a.notified_at))}` : ''}</small></div>
                  <a class="b b-sm b-wa" href="${esc(waHref(a.phone, message(a, p)))}" target="_blank" rel="noopener" data-wa>${icon('wa')}<span class="hide-s">${esc(a.status === 'notified' ? L('أرسل ثانية', 'Send again') : L('بلّغه', 'Notify'))}</span></a>
                  ${a.status === 'waiting' ? `<button class="b b-sm b-ghost b-icon" type="button" data-done title="${esc(L('علّمه كمبلّغ', 'Mark notified'))}" aria-label="${esc(L('علّمه كمبلّغ', 'Mark notified'))}">${icon('check')}</button>` : ''}
                  <button class="b b-sm b-ghost b-icon" type="button" data-remove aria-label="${esc(L('حذف', 'Remove'))}">${icon('trash')}</button>
                </li>`,
                )
                .join('')}</ul>
            </article>`;
                })
                .join('')
            : empty(state.show === 'waiting' ? L('ما أحد ينتظر قطعة حاليًا ✦', 'Nobody is waiting on a piece right now ✦') : L('ما فيه طلبات تنبيه هنا', 'No alerts here'))
        }
      </section>`,
    );

    const mark = async (id, btn) => {
      await busy(btn, async () => {
        await store.api.stockAlerts.save(id, { status: 'notified' });
        await reload(['stockAlerts']);
      });
      render({ soft: true, force: true });
    };
    el.addEventListener('click', async (e) => {
      const c = e.target.closest('[data-show]');
      if (c) {
        state.show = c.dataset.show;
        return render({ soft: true, force: true });
      }
      const row = e.target.closest('li[data-id]');
      if (!row) return;
      const a = all.find((x) => x.id === row.dataset.id);
      // Opening WhatsApp counts as notified (the link itself still opens).
      if (e.target.closest('[data-wa]') && a.status === 'waiting') return setTimeout(() => mark(a.id, null), 400);
      const d = e.target.closest('[data-done]');
      if (d) return mark(a.id, d);
      const rm = e.target.closest('[data-remove]');
      if (rm && (await confirmDialog(L('نحذف هذا الطلب من القائمة؟', 'Remove this request from the list?'), { okLabel: L('احذف', 'Remove') }))) {
        await busy(rm, async () => {
          await store.api.stockAlerts.remove(a.id);
          await reload(['stockAlerts']);
        });
        render({ soft: true, force: true });
      }
    });
    return null;
  },
};
