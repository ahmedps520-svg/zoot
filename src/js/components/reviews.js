/**
 * Customer reviews: the product page section (approved reviews only) and the
 * "Rate your order" window. Only a customer whose order was delivered can write
 * one (order number + mobile); nothing shows until the owner approves it.
 */
import { getLang, t } from '../core/i18n.js';
import { lockScroll } from '../core/motion.js';
import { publicApi } from '../backend/public.js';
import { reviewPhotoUrl } from '../backend/config.js';
import { shrinkPhoto } from '../core/photo.js';
import { productById } from '../data.js';
import { savedOrders } from '../core/orders.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const L = (ar, en) => (getLang() === 'en' ? en : ar);

/** ★★★★☆ with a partial last star. */
export const starsHTML = (avg, cls = '') =>
  `<span class="stars ${cls}" role="img" aria-label="${esc(L(`${avg} من 5`, `${avg} out of 5`))}"><span class="stars-bg">${'<svg aria-hidden="true"><use href="#i-rate"/></svg>'.repeat(5)}</span><span class="stars-fg" style="width:${Math.max(0, Math.min(100, (Number(avg) / 5) * 100))}%">${'<svg aria-hidden="true"><use href="#i-rate"/></svg>'.repeat(5)}</span></span>`;

const count = (n) => L(n === 1 ? 'تقييم واحد' : n === 2 ? 'تقييمين' : n <= 10 ? `${n} تقييمات` : `${n} تقييم`, `${n} review${n === 1 ? '' : 's'}`);
export const ratingLine = (r) => (r?.count ? `${starsHTML(r.avg)}<b class="num">${Number(r.avg).toFixed(1)}</b><span>(${esc(count(r.count))})</span>` : '');

const when = (iso) =>
  new Date(iso).toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' });

/* ------------------------------------------------------------------ product page section */
let lightbox = null;
function openPhoto(src) {
  if (!lightbox) {
    lightbox = document.createElement('dialog');
    lightbox.className = 'rv-lightbox';
    lightbox.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('close', () => lockScroll(false));
    document.body.append(lightbox);
  }
  lightbox.innerHTML = `<img src="${esc(src)}" alt=""><button class="icon-btn modal-close" type="button" aria-label="${esc(L('إغلاق', 'Close'))}"><svg aria-hidden="true"><use href="#i-close"/></svg></button>`;
  lightbox.showModal();
  lockScroll(true);
}

/**
 * Renders the reviews block of a product into `host`. Returns the summary
 * ({ avg, count }) so the buy box can show the stars too.
 */
export async function renderProductReviews(host, pid) {
  host.dataset.pid = pid;
  let data = { avg: 0, count: 0, dist: {}, items: [] };
  try {
    const api = await publicApi();
    data = (await api.productReviews?.(pid)) || data;
  } catch (e) {
    console.warn('reviews', e);
  }
  if (host.dataset.pid !== pid) return null; // the shopper switched products meanwhile
  const n = Number(data.count) || 0;
  const photos = data.items.flatMap((r) => (r.photos || []).map((ph) => reviewPhotoUrl(ph))).filter(Boolean);
  host.innerHTML = `
    <div class="container">
      <header class="section-head section-head--split">
        <div>
          <p class="kicker">REVIEWS · ${n}</p>
          <h2 class="h2">${esc(L('آراء الزوووطة', 'What the ZOOOTA say'))}</h2>
        </div>
        <button class="btn btn--sm btn--ghost" type="button" data-review-open><svg aria-hidden="true"><use href="#i-rate"/></svg><span>${esc(L('قيّم طلبك', 'Rate your order'))}</span></button>
      </header>
      ${
        n
          ? `<div class="rv-grid">
        <div class="rv-summary">
          <p class="rv-avg num">${Number(data.avg).toFixed(1)}</p>
          ${starsHTML(data.avg, 'stars--lg')}
          <p class="rv-count">${esc(L(`من ${count(n)} موثّقة`, `from ${count(n)}, all verified`))}</p>
          <ul class="rv-dist">${[5, 4, 3, 2, 1]
            .map((s) => {
              const c = Number(data.dist?.[s]) || 0;
              return `<li><span class="num">${s}</span><svg aria-hidden="true"><use href="#i-rate"/></svg><i><b style="width:${n ? (c / n) * 100 : 0}%"></b></i><span class="num">${c}</span></li>`;
            })
            .join('')}</ul>
          ${photos.length ? `<div class="rv-strip">${photos.slice(0, 6).map((src) => `<button type="button" data-rv-photo="${esc(src)}"><img src="${esc(src)}" alt="${esc(L('صورة من عميل', 'Customer photo'))}" loading="lazy"></button>`).join('')}</div>` : ''}
        </div>
        <ol class="rv-list">${data.items
          .map(
            (r) => `<li class="rv-item">
              <div class="rv-top">${starsHTML(r.rating)}<span class="rv-verified"><svg aria-hidden="true"><use href="#i-check"/></svg>${esc(L('مشتري موثّق', 'Verified buyer'))}</span></div>
              ${r.body ? `<p class="rv-body" dir="auto">${esc(r.body)}</p>` : ''}
              ${(r.photos || []).length ? `<div class="rv-photos">${r.photos.map((ph) => `<button type="button" data-rv-photo="${esc(reviewPhotoUrl(ph))}"><img src="${esc(reviewPhotoUrl(ph))}" alt="${esc(L('صورة من العميل', 'Photo from the customer'))}" loading="lazy"></button>`).join('')}</div>` : ''}
              <p class="rv-meta"><b dir="auto">${esc(r.name)}</b> · ${esc(when(r.at))}</p>
              ${r.reply ? `<div class="rv-reply"><b>${esc(L('رد زوووط', 'ZOOOT replied'))}</b><p dir="auto">${esc(r.reply)}</p></div>` : ''}
            </li>`,
          )
          .join('')}</ol>
      </div>`
          : `<div class="rv-empty">
        ${starsHTML(0, 'stars--lg')}
        <p>${esc(L('ما فيه تقييمات للحين — كن أول زوووطي يقيّم هذي القطعة بعد ما يوصله طلبه.', 'No reviews yet — be the first ZOOOTI to rate this piece once your order arrives.'))}</p>
      </div>`
      }
    </div>`;
  if (!host.dataset.bound) {
    host.dataset.bound = '1';
    host.addEventListener('click', (e) => {
      const ph = e.target.closest('[data-rv-photo]');
      if (ph) openPhoto(ph.dataset.rvPhoto);
      if (e.target.closest('[data-review-open]')) openReviewDialog({ pid: host.dataset.pid });
    });
  }
  return { avg: Number(data.avg) || 0, count: n };
}

/* ------------------------------------------------------------------ "rate your order" window */
let dlg = null;
let ctx = null; // { token, order_no, name, items, focusPid, drafts: { pid: { rating, body, name, photos: [{ name, url }] } } }

const errorText = (m) => {
  const msg = String(m?.message || m);
  if (msg === 'not_found') return L('ما لقينا طلب بهذا الرقم والجوال — تأكد منهم.', 'No order matches that number and mobile — check them.');
  if (msg === 'not_delivered') return L('تقدر تقيّم بعد ما يوصلك طلبك ✦', 'You can rate it once your order has arrived ✦');
  if (msg === 'token_expired') return L('انتهت الجلسة — افتح التقييم من جديد.', 'This session expired — open the review again.');
  if (msg === 'invalid_rating') return L('اختر عدد النجوم.', 'Pick a star rating.');
  if (msg === 'invalid_name') return L('اكتب اسمك (يظهر مع التقييم).', 'Add your name (shown with the review).');
  if (msg === 'too_many') return L('محاولات كثيرة — جرّب بعد شوي.', 'Too many tries — try again later.');
  if (msg === 'photo_failed') return L('ما قدرنا نرفع الصورة — جرّب صورة ثانية.', 'Couldn’t upload that photo — try another one.');
  return L('صار خطأ — جرّب مرة ثانية.', 'Something went wrong — try again.');
};

function shell(body) {
  dlg.innerHTML = `
    <button class="icon-btn modal-close" type="button" data-rv-close aria-label="${esc(L('إغلاق', 'Close'))}"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
    <p class="kicker">RATE YOUR ORDER</p>
    <h2 class="h2" id="rv-title">${esc(L('قيّم طلبك', 'Rate your order'))}</h2>
    ${body}`;
}

function renderStart(prefill = {}, error = '') {
  shell(`
    <p class="rv-lead">${esc(L('التقييم للي وصلهم طلبهم بس — عشان كل رأي هنا حقيقي. اكتب رقم طلبك وجوالك.', 'Only customers whose order arrived can review — so every review here is real. Enter your order number and mobile.'))}</p>
    <form class="rv-start" data-rv-start novalidate>
      <div class="field"><label for="rv-no">${esc(L('رقم الطلب', 'Order number'))}</label><input id="rv-no" name="no" dir="ltr" required placeholder="ZT-1001" autocomplete="off" value="${esc(prefill.orderNo || '')}"></div>
      <div class="field"><label for="rv-phone">${esc(L('رقم الجوال', 'Mobile'))}</label><input id="rv-phone" name="phone" type="tel" inputmode="tel" dir="ltr" required placeholder="05X XXX XXXX" value="${esc(prefill.phone || '')}"></div>
      <p class="form-msg${error ? ' is-error' : ''}" data-rv-msg role="status" aria-live="polite">${esc(error)}</p>
      <button class="btn btn--block" type="submit"><span>${esc(L('كمّل', 'Continue'))}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
    </form>`);
}

const draftOf = (it) => {
  ctx.drafts[it.pid] ||= {
    rating: it.review?.rating || 0,
    body: it.review?.body || '',
    name: it.review?.name || ctx.name || '',
    photos: (it.review?.photos || []).map((n) => ({ name: n, url: reviewPhotoUrl(n) })),
  };
  return ctx.drafts[it.pid];
};

function renderItems() {
  const items = [...ctx.items].sort((a, b) => (a.pid === ctx.focusPid ? -1 : b.pid === ctx.focusPid ? 1 : 0));
  shell(`
    <p class="rv-lead">${esc(L(`طلب ${ctx.order_no} — اختر النجوم واكتب رأيك. يظهر تقييمك بعد ما نراجعه.`, `Order ${ctx.order_no} — pick the stars and tell us what you think. Your review appears once we’ve checked it.`))}</p>
    <form class="rv-form" data-rv-form novalidate>
      ${items
        .map((it) => {
          const d = draftOf(it);
          const p = productById(it.pid);
          const img = it.image || p?.imgs?.[0] || '';
          return `<fieldset class="rv-piece" data-rv-pid="${esc(it.pid)}">
            <legend class="rv-piece-head">${img ? `<img src="${esc(img)}" alt="" width="56" height="70">` : ''}<span><b>${esc(t(it.name))}</b>${it.review ? `<small>${esc(it.review.status === 'approved' ? L('قيّمتها قبل — تقدر تعدّل', 'Reviewed — you can edit it') : L('بانتظار المراجعة — تقدر تعدّل', 'Waiting for review — you can edit it'))}</small>` : ''}</span></legend>
            <div class="rv-stars-in" role="radiogroup" aria-label="${esc(L('عدد النجوم', 'Star rating'))}">${[1, 2, 3, 4, 5]
              .map((s) => `<button type="button" role="radio" aria-checked="${d.rating === s}" class="${d.rating >= s ? 'on' : ''}" data-rv-star="${s}" aria-label="${s}"><svg aria-hidden="true"><use href="#i-rate"/></svg></button>`)
              .join('')}<span class="rv-star-word">${esc(['', L('ما عجبني', 'Didn’t like it'), L('عادي', 'It’s OK'), L('حلو', 'Good'), L('حلو مرة', 'Really good'), L('زوووط!', 'ZOOOT!')][d.rating] || '')}</span></div>
            <label class="sr-only" for="rv-body-${esc(it.pid)}">${esc(L('رأيك', 'Your review'))}</label>
            <textarea id="rv-body-${esc(it.pid)}" data-rv-body rows="3" maxlength="1000" dir="auto" placeholder="${esc(L('المقاس، الخامة، كيف طلعت عليك…', 'Fit, fabric, how it looks on you…'))}">${esc(d.body)}</textarea>
            <div class="rv-photo-row">
              ${d.photos.map((ph, i) => `<span class="rv-thumb"><img src="${esc(ph.url)}" alt=""><button type="button" data-rv-unphoto="${i}" aria-label="${esc(L('احذف الصورة', 'Remove photo'))}"><svg aria-hidden="true"><use href="#i-close"/></svg></button></span>`).join('')}
              ${d.photos.length < 3 ? `<label class="rv-add-photo"><input type="file" accept="image/*" data-rv-file hidden><svg aria-hidden="true"><use href="#i-camera"/></svg><span>${esc(L('أضف صورة', 'Add a photo'))}</span></label>` : ''}
            </div>
          </fieldset>`;
        })
        .join('')}
      <div class="field"><label for="rv-name">${esc(L('اسمك مثل ما يظهر', 'Your name as shown'))}</label><input id="rv-name" data-rv-name maxlength="40" required value="${esc(Object.values(ctx.drafts)[0]?.name || ctx.name || '')}" dir="auto"></div>
      <p class="form-msg" data-rv-msg role="status" aria-live="polite"></p>
      <button class="btn btn--block" type="submit"><span>${esc(L('أرسل التقييم', 'Send review'))}</span><svg aria-hidden="true"><use href="#i-check"/></svg></button>
    </form>`);
}

function renderThanks() {
  shell(`
    <div class="rv-thanks">
      <span class="rv-thanks-stars">${starsHTML(5, 'stars--lg')}</span>
      <p class="h3">${esc(L('شكرًا! وصلنا تقييمك ✦', 'Thank you! We got your review ✦'))}</p>
      <p>${esc(L('نراجعه ويظهر في صفحة القطعة خلال وقت قصير.', 'We’ll check it and it’ll appear on the product page shortly.'))}</p>
      <button class="btn" type="button" data-rv-close>${esc(L('تمام', 'Done'))}</button>
    </div>`);
}

async function start(orderNo, phone) {
  const api = await publicApi();
  const r = await api.reviewStart(orderNo, phone);
  ctx = { ...r, focusPid: ctx?.focusPid || null, drafts: {} };
  if (!ctx.items.length) throw new Error('not_found');
  renderItems();
}

function bind() {
  dlg.addEventListener('close', () => lockScroll(false));
  dlg.addEventListener('click', async (e) => {
    if (e.target === dlg || e.target.closest('[data-rv-close]')) return dlg.close();
    const piece = e.target.closest('[data-rv-pid]');
    const star = e.target.closest('[data-rv-star]');
    if (star && piece) {
      const d = ctx.drafts[piece.dataset.rvPid];
      d.rating = Number(star.dataset.rvStar);
      [...piece.querySelectorAll('[data-rv-star]')].forEach((b) => {
        const on = Number(b.dataset.rvStar) <= d.rating;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', String(Number(b.dataset.rvStar) === d.rating));
      });
      piece.querySelector('.rv-star-word').textContent = ['', L('ما عجبني', 'Didn’t like it'), L('عادي', 'It’s OK'), L('حلو', 'Good'), L('حلو مرة', 'Really good'), L('زوووط!', 'ZOOOT!')][d.rating];
      return;
    }
    const un = e.target.closest('[data-rv-unphoto]');
    if (un && piece) {
      ctx.drafts[piece.dataset.rvPid].photos.splice(Number(un.dataset.rvUnphoto), 1);
      keepText();
      renderItems();
    }
  });
  dlg.addEventListener('input', (e) => {
    const piece = e.target.closest('[data-rv-pid]');
    if (e.target.matches('[data-rv-body]') && piece) ctx.drafts[piece.dataset.rvPid].body = e.target.value;
  });
  dlg.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-rv-file]')) return;
    const piece = e.target.closest('[data-rv-pid]');
    const file = e.target.files?.[0];
    if (!file || !piece) return;
    const label = e.target.closest('.rv-add-photo');
    label.classList.add('is-busy');
    const msg = dlg.querySelector('[data-rv-msg]');
    try {
      const api = await publicApi();
      const blob = await shrinkPhoto(file, 1280, 0.74);
      const name = await api.uploadReviewPhoto(ctx.token, blob);
      ctx.drafts[piece.dataset.rvPid].photos.push({ name, url: reviewPhotoUrl(name) || URL.createObjectURL(blob) });
      keepText();
      renderItems();
    } catch (err) {
      console.error(err);
      label.classList.remove('is-busy');
      msg.textContent = errorText(err?.message === 'token_expired' ? err : 'photo_failed');
      msg.classList.add('is-error');
    }
  });
  dlg.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const msg = form.querySelector('[data-rv-msg]');
    const btn = form.querySelector('[type=submit]');
    msg.classList.remove('is-error');
    if (form.matches('[data-rv-start]')) {
      const no = form.no.value.trim();
      const phone = form.phone.value.trim();
      if (!no || phone.replace(/\D/g, '').length < 9) {
        msg.textContent = L('اكتب رقم الطلب والجوال.', 'Enter the order number and mobile.');
        msg.classList.add('is-error');
        return;
      }
      btn.classList.add('is-busy');
      try {
        await start(no, phone);
      } catch (err) {
        btn.classList.remove('is-busy');
        msg.textContent = errorText(err);
        msg.classList.add('is-error');
      }
      return;
    }
    // send every rated piece
    keepText();
    const name = form.querySelector('[data-rv-name]').value.trim();
    const rated = Object.entries(ctx.drafts).filter(([, d]) => d.rating > 0);
    if (!rated.length) {
      msg.textContent = L('اختر النجوم لقطعة وحدة على الأقل.', 'Pick the stars for at least one piece.');
      msg.classList.add('is-error');
      return;
    }
    if (!name) {
      msg.textContent = errorText('invalid_name');
      msg.classList.add('is-error');
      form.querySelector('[data-rv-name]').focus();
      return;
    }
    btn.classList.add('is-busy');
    try {
      const api = await publicApi();
      for (const [pid, d] of rated) {
        d.name = name;
        await api.submitReview({ token: ctx.token, pid, rating: d.rating, body: d.body.trim(), name, photos: d.photos.map((p) => p.name), lang: getLang() });
      }
      renderThanks();
      window.dispatchEvent(new CustomEvent('reviews:sent'));
    } catch (err) {
      btn.classList.remove('is-busy');
      msg.textContent = errorText(err);
      msg.classList.add('is-error');
    }
  });
}

/** Keep what was typed when the form re-renders (photo added / removed). */
function keepText() {
  dlg.querySelectorAll('[data-rv-pid]').forEach((piece) => {
    const d = ctx.drafts[piece.dataset.rvPid];
    const body = piece.querySelector('[data-rv-body]');
    if (d && body) d.body = body.value;
  });
  const n = dlg.querySelector('[data-rv-name]');
  if (n) Object.values(ctx.drafts).forEach((d) => (d.name = n.value));
}

/** Open the review window. With orderNo + phone (tracking page) it skips straight to the pieces. */
export async function openReviewDialog({ orderNo = '', phone = '', pid = null } = {}) {
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'modal rv-dialog';
    dlg.setAttribute('aria-labelledby', 'rv-title');
    dlg.setAttribute('data-lenis-prevent', '');
    document.body.append(dlg);
    bind();
  }
  ctx = { focusPid: pid, drafts: {} };
  // Prefill with the newest order remembered on this device ("My orders").
  const mine = orderNo ? null : savedOrders()[0];
  renderStart(orderNo ? { orderNo, phone } : mine ? { orderNo: mine.order_no, phone: mine.phone } : {});
  dlg.showModal();
  lockScroll(true);
  if (orderNo && phone) {
    try {
      await start(orderNo, phone);
    } catch (err) {
      renderStart({ orderNo, phone }, errorText(err));
    }
  }
}
