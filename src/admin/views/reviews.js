import { reload, render, store } from '../main.js';
import { L, ago, confirmDialog, dateTime, dialog, esc, icon, img, num, tr } from '../ui.js';
import { busy, empty, mount, statTile, waHref } from './common.js';
import { reviewPhotoUrl } from '../../js/backend/config.js';

/** Reviews from real buyers: nothing shows on the shop until the owner approves it. */
const state = { status: 'pending' };

const stars = (n) => `<span class="rv-stars" aria-label="${esc(L(`${n} من 5`, `${n} of 5`))}">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></span>`;
const productOf = (id) => store.products.find((p) => p.id === id);

const STATUS = {
  pending: { ar: 'بانتظار موافقتك', en: 'Waiting for you', c: 'var(--warn, #f5a400)' },
  approved: { ar: 'منشور', en: 'Published', c: 'var(--ok)' },
  hidden: { ar: 'مخفي', en: 'Hidden', c: 'var(--muted)' },
};
const badge = (s) => `<span class="badge" style="--c:${STATUS[s]?.c || 'var(--muted)'}"><i></i>${esc(L(STATUS[s]?.ar || s, STATUS[s]?.en || s))}</span>`;

export const pendingReviews = () => (store.reviews || []).filter((r) => r.status === 'pending').length;

function cardHTML(r) {
  const p = productOf(r.product_id);
  const photos = (r.photos || []).map(reviewPhotoUrl).filter(Boolean);
  return `<article class="card rv-card" data-id="${esc(r.id)}">
    <div class="rv-card-head">
      ${p?.images?.[0] ? `<img src="${esc(img(p.images[0]))}" alt="" width="48" height="60">` : ''}
      <div class="grow"><b>${esc(p ? tr(p.name) : r.product_id)}</b><div class="row" style="gap:8px">${stars(r.rating)} ${badge(r.status)}</div></div>
      <small class="muted" title="${esc(dateTime(r.created_at))}">${esc(ago(r.created_at))}</small>
    </div>
    ${r.body ? `<p class="rv-card-body" dir="auto">${esc(r.body)}</p>` : `<p class="muted">${esc(L('بدون تعليق — نجوم فقط', 'No comment — stars only'))}</p>`}
    ${photos.length ? `<div class="rv-card-photos">${photos.map((src) => `<a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(L('صورة من العميل', 'Customer photo'))}" loading="lazy"></a>`).join('')}</div>` : ''}
    <p class="muted rv-card-who">${esc(L('باسم', 'Shown as'))} <b dir="auto">${esc(r.name)}</b>${
      r.order ? ` · <a href="#/orders/${esc(r.order.order_no)}" dir="ltr">${esc(r.order.order_no)}</a> · ${esc(r.order.customer_name || '')}` : ''
    }</p>
    ${r.reply ? `<div class="rv-card-reply"><b>${esc(L('ردّك', 'Your reply'))}</b><p dir="auto">${esc(r.reply)}</p></div>` : ''}
    <div class="row rv-card-actions">
      ${r.status !== 'approved' ? `<button class="b b-sm b-primary" type="button" data-approve>${icon('check')}${esc(L('انشر', 'Publish'))}</button>` : ''}
      ${r.status !== 'hidden' ? `<button class="b b-sm" type="button" data-hide>${icon('eyeoff')}${esc(L('أخفِ', 'Hide'))}</button>` : ''}
      <button class="b b-sm" type="button" data-reply>${icon('note')}${esc(r.reply ? L('عدّل الرد', 'Edit reply') : L('رد', 'Reply'))}</button>
      ${r.order?.customer_phone ? `<a class="b b-sm b-wa b-icon" href="${esc(waHref(r.order.customer_phone, L(`هلا ${(r.order.customer_name || '').split(' ')[0]}! شكرًا على تقييمك لزوووط ✦`, `Hi ${(r.order.customer_name || '').split(' ')[0]}! Thanks for reviewing ZOOOT ✦`)))}" target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp">${icon('wa')}</a>` : ''}
      <button class="b b-sm b-ghost b-icon" type="button" data-remove title="${esc(L('حذف', 'Delete'))}" aria-label="${esc(L('حذف', 'Delete'))}">${icon('trash')}</button>
    </div>
  </article>`;
}

export default {
  render(host) {
    const all = store.reviews || [];
    const list = all.filter((r) => !state.status || r.status === state.status);
    const approved = all.filter((r) => r.status === 'approved');
    const avg = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0;
    const withPhotos = all.filter((r) => r.photos?.length).length;
    const chip = (id, label, n) => `<button class="chip" type="button" data-status="${id}" aria-pressed="${state.status === id}">${esc(label)} <b>${num(n)}</b></button>`;
    const el = mount(
      host,
      `<p class="muted">${esc(L('التقييمات تجي من عملاء وصلهم طلبهم فقط (برقم الطلب والجوال). ما يظهر شي في المتجر إلا لما تنشره.', 'Reviews only come from customers whose order was delivered (order number + mobile). Nothing shows on the shop until you publish it.'))}</p>
      <div class="kpis">
        ${statTile({ label: L('بانتظار موافقتك', 'Waiting for you'), value: `<span class="num">${num(pendingReviews())}</span>` })}
        ${statTile({ label: L('منشورة', 'Published'), value: `<span class="num">${num(approved.length)}</span>` })}
        ${statTile({ label: L('متوسط النجوم', 'Average stars'), value: `<span class="num">${avg ? avg.toFixed(1) : '—'}</span> <small>/ 5</small>` })}
        ${statTile({ label: L('مع صور', 'With photos'), value: `<span class="num">${num(withPhotos)}</span>` })}
      </div>
      <section class="card" style="display:grid;gap:14px">
        <div class="chips">${chip('pending', L('بانتظارك', 'Waiting'), pendingReviews())}${chip('approved', L('منشورة', 'Published'), approved.length)}${chip('hidden', L('مخفية', 'Hidden'), all.filter((r) => r.status === 'hidden').length)}${chip('', L('الكل', 'All'), all.length)}</div>
        ${
          list.length
            ? `<div class="rv-cards">${list.map(cardHTML).join('')}</div>`
            : empty(
                state.status === 'pending'
                  ? L('ما فيه تقييمات تنتظرك ✦ أول ما يقيّم عميل طلبه يظهر هنا.', 'Nothing waiting ✦ New reviews appear here as soon as a customer rates their order.')
                  : L('ما فيه تقييمات هنا', 'No reviews here'),
              )
        }
      </section>`,
    );

    el.addEventListener('click', async (e) => {
      const chipBtn = e.target.closest('[data-status]');
      if (chipBtn) {
        state.status = chipBtn.dataset.status;
        return render({ soft: true, force: true });
      }
      const card = e.target.closest('[data-id]');
      if (!card) return;
      const r = all.find((x) => x.id === card.dataset.id);
      const save = (btn, patch, msg) =>
        busy(
          btn,
          async () => {
            await store.api.reviews.save(r.id, patch);
            await reload(['reviews']);
          },
          msg,
        ).then(() => render({ soft: true, force: true }));
      const a = e.target.closest('[data-approve]');
      if (a) return save(a, { status: 'approved' }, L('انشر التقييم في المتجر ✓', 'Published on the shop ✓'));
      const h = e.target.closest('[data-hide]');
      if (h) return save(h, { status: 'hidden' }, L('انخفى التقييم', 'Review hidden'));
      const rp = e.target.closest('[data-reply]');
      if (rp) {
        const res = await dialog({
          title: L('رد زوووط', 'Reply as ZOOOT'),
          body: `<p class="muted" style="margin-bottom:10px">${esc(L('يظهر تحت التقييم في صفحة القطعة. اتركه فاضي لحذف الرد.', 'Shown under the review on the product page. Leave it empty to remove the reply.'))}</p><textarea class="in" name="reply" rows="4" maxlength="600" dir="auto" style="width:100%">${esc(r.reply || '')}</textarea>`,
          actions: [
            { label: L('إلغاء', 'Cancel'), cls: 'b-ghost' },
            { label: L('احفظ', 'Save'), value: 'save', cls: 'b-primary' },
          ],
        });
        if (res?.value === 'save') return save(rp, { reply: res.data.reply }, L('انحفظ الرد', 'Reply saved'));
        return;
      }
      const rm = e.target.closest('[data-remove]');
      if (rm && (await confirmDialog(L('نحذف هذا التقييم وصوره نهائيًا؟', 'Delete this review and its photos for good?'), { danger: true, okLabel: L('احذف', 'Delete') }))) {
        await busy(
          rm,
          async () => {
            await store.api.reviews.remove(r.id);
            await reload(['reviews']);
          },
          L('انحذف', 'Deleted'),
        );
        render({ soft: true, force: true });
      }
    });
    return null;
  },
};
