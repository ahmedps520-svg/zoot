import { VAPID_PUBLIC_KEY } from '../../js/backend/config.js';
import { FIT_COLS, PAYMENT_METHODS, SIZES } from '../../js/backend/model.js';
import { installApp, reload, render, store } from '../main.js';
import { L, bad, chime, confirmDialog, dialog, download, esc, icon, lang, ok, setLang, tr } from '../ui.js';
import { busy, mount } from './common.js';

const SOUND = 'zooot-hq-sound';
const soundOn = () => {
  try {
    return localStorage.getItem(SOUND) !== 'off';
  } catch {
    return true;
  }
};

function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function enablePush() {
  if (!('Notification' in window)) throw new Error(L('المتصفح ما يدعم التنبيهات', 'This browser doesn’t support notifications'));
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(L('ما سمحت بالتنبيهات — فعّلها من إعدادات المتصفح', 'Notifications were blocked — allow them in browser settings'));
  if (store.mode === 'supabase' && VAPID_PUBLIC_KEY && 'serviceWorker' in navigator && store.api.push) {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) }));
    await store.api.push.save(sub);
    return 'push';
  }
  return 'local';
}

let ping = null;
/** What the storefront checkout can offer (manual payments can still use any method). */
const CHECKOUT_METHODS = ['online', 'cod'];
const FIT_KINDS = [
  { id: 'hoodie', ar: 'الهودي', en: 'Hoodies', hint: 'مثال: قطن ١٠٠٪، ٤٠٠ جرام' },
  { id: 'sirwal', ar: 'الشروال', en: 'Sirwals', hint: 'مثال: قطن منسوج مع بطانة خفيفة' },
];

export default {
  render(host) {
    const pub = store.settings.public || {};
    const nt = store.settings.notifications || {};
    const methods = pub.payment_methods || ['cod'];
    const pk = String(pub.moyasar_pk || '');
    const pkMode = /^pk_live_/.test(pk) ? 'live' : /^pk_test_/.test(pk) ? 'test' : '';
    const ann = pub.announcement || {};
    const annItems = Array.isArray(ann.items) ? ann.items : [];
    const demo = store.mode === 'demo';
    const notif = 'Notification' in window ? Notification.permission : 'unsupported';
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

    const el = mount(
      host,
      `<div class="cols">
        <div style="display:grid;gap:18px;min-width:0">
          <form class="card" data-form="public" style="display:grid;gap:12px">
            <div class="card-h" style="margin:0"><h2>${esc(L('المتجر', 'Store'))}</h2><small>${esc(L('يظهر للعملاء في السلة', 'Customers see this at checkout'))}</small></div>
            <div class="grid-2">
              <label class="f"><span>${esc(L('رسوم الشحن (ر.س)', 'Shipping fee (SAR)'))}</span><input name="shipping_fee" type="number" min="0" step="0.01" value="${esc(pub.shipping_fee ?? 0)}"></label>
              <label class="f"><span>${esc(L('شحن مجاني فوق (ر.س، 0 = لا)', 'Free shipping over (SAR, 0 = off)'))}</span><input name="free_shipping_over" type="number" min="0" step="1" value="${esc(pub.free_shipping_over ?? 0)}"></label>
            </div>
            <div class="f"><span>${esc(L('طرق الدفع المتاحة في المتجر', 'Payment methods offered at checkout'))}</span><div class="chips">${PAYMENT_METHODS.filter((m) => CHECKOUT_METHODS.includes(m.id))
              .map((m) => `<label class="check chip"><input type="checkbox" name="pm_${m.id}" ${methods.includes(m.id) ? 'checked' : ''}>${esc(tr(m))}</label>`)
              .join('')}</div></div>
            <fieldset class="f" style="border:1.5px dashed var(--line);border-radius:14px;padding:12px;display:grid;gap:10px">
              <legend style="padding:0 6px;font-weight:800">${esc(L('الدفع الإلكتروني — ميسّر', 'Online payments — Moyasar'))}</legend>
              <p class="muted" style="font-size:13px;margin:0">${esc(L('من لوحة ميسّر: Settings → API Keys. انسخ «Publishable key» فقط (يبدأ بـ pk_). المفتاح السري (sk_) ما ينكتب هنا أبدًا — مكانه أسرار Supabase.', 'From the Moyasar dashboard: Settings → API Keys. Copy only the “Publishable key” (starts with pk_). The secret key (sk_) never goes here — it belongs in Supabase secrets.'))}</p>
              <label class="f"><span>${esc(L('المفتاح العام (Publishable key)', 'Publishable key'))}</span><input name="moyasar_pk" dir="ltr" autocomplete="off" spellcheck="false" pattern="pk_(test|live)_[A-Za-z0-9]+" placeholder="pk_live_…" value="${esc(pk)}"></label>
              <p style="font-size:13px;margin:0">${
                pkMode === 'live'
                  ? `<span class="badge" style="--c:#2e9e5b"><i></i>${esc(L('مفعّل — دفع حقيقي', 'On — real payments'))}</span>`
                  : pkMode === 'test'
                    ? `<span class="badge" style="--c:var(--yellow)"><i></i>${esc(L('وضع التجربة — ما ينخصم شي', 'Test mode — no real charges'))}</span>`
                    : `<span class="badge" style="--c:#bbb"><i></i>${esc(L('غير مربوط', 'Not connected'))}</span>`
              }</p>
            </fieldset>
            <fieldset class="f" style="border:1.5px dashed var(--line);border-radius:14px;padding:12px;display:grid;gap:10px">
              <legend style="padding:0 6px;font-weight:800">${esc(L('خرائط Google (اختياري)', 'Google Maps (optional)'))}</legend>
              <p class="muted" style="font-size:13px;margin:0">${esc(L('بدونه تشتغل خريطة OpenStreetMap المجانية. مع مفتاح Google: الخريطة أدق، والعنوان المختصر يتحدد تلقائيًا على الخريطة.', 'Without it the free OpenStreetMap map is used. With a Google key the map is sharper and short addresses are found on the map automatically.'))}</p>
              <label class="f"><span>${esc(L('مفتاح المتصفح (Browser key)', 'Browser key'))}</span><input name="google_maps_key" dir="ltr" autocomplete="off" spellcheck="false" pattern="AIza[0-9A-Za-z_\-]{35}" placeholder="AIza…" value="${esc(pub.google_maps_key || '')}"></label>
              <label class="f"><span>${esc(L('Map ID (اختياري)', 'Map ID (optional)'))}</span><input name="google_map_id" dir="ltr" autocomplete="off" spellcheck="false" value="${esc(pub.google_map_id || '')}"></label>
            </fieldset>
            <div class="grid-3">
              <label class="f"><span>${esc(L('واتساب المتجر', 'Store WhatsApp'))}</span><input name="whatsapp" dir="ltr" inputmode="tel" placeholder="9665XXXXXXXX" value="${esc(pub.whatsapp || '')}"></label>
              <label class="f"><span>Instagram</span><input name="instagram" dir="ltr" type="url" placeholder="https://instagram.com/…" value="${esc(pub.instagram || '')}"></label>
              <label class="f"><span>TikTok</span><input name="tiktok" dir="ltr" type="url" placeholder="https://tiktok.com/@…" value="${esc(pub.tiktok || '')}"></label>
            </div>
            <div class="row"><button class="b b-primary" type="submit">${icon('check')}${esc(L('حفظ', 'Save'))}</button></div>
          </form>

          <form class="card" data-form="shop" style="display:grid;gap:12px">
            <div class="card-h" style="margin:0"><h2>${esc(L('واجهة المتجر', 'Shop front'))}</h2><small>${esc(L('شريط الإعلان، بيانات المتجر، الهدايا والسياسات', 'Announcement bar, store details, gifts and policies'))}</small></div>
            <fieldset class="f" style="border:1.5px dashed var(--line);border-radius:14px;padding:12px;display:grid;gap:10px">
              <legend style="padding:0 6px;font-weight:800">${esc(L('شريط الإعلان أعلى الموقع', 'Announcement bar'))}</legend>
              <label class="switch"><input type="checkbox" name="ann_on" ${ann.on !== false && annItems.length ? 'checked' : ''}>${esc(L('أظهر الشريط', 'Show the bar'))}</label>
              <p class="muted" style="font-size:13px;margin:0">${esc(L('لين ٣ رسائل تتبدّل كل ٤ ثواني. الرابط اختياري (مثل shop.html أو رابط https).', 'Up to 3 messages that rotate every 4 seconds. The link is optional (e.g. shop.html or an https link).'))}</p>
              ${[0, 1, 2]
                .map(
                  (i) => `<div class="grid-3" style="align-items:end">
                <label class="f"><span>${esc(L(`رسالة ${i + 1} — عربي`, `Message ${i + 1} — Arabic`))}</span><input name="ann_ar_${i}" maxlength="90" value="${esc(annItems[i]?.ar || '')}" placeholder="${i === 0 ? 'دروب رمضان نزل ✦' : ''}"></label>
                <label class="f"><span>${esc(L('بالإنجليزي', 'English'))}</span><input name="ann_en_${i}" dir="ltr" maxlength="90" value="${esc(annItems[i]?.en || '')}" placeholder="${i === 0 ? 'The Ramadan drop is live ✦' : ''}"></label>
                <label class="f"><span>${esc(L('رابط (اختياري)', 'Link (optional)'))}</span><input name="ann_link_${i}" dir="ltr" maxlength="200" value="${esc(annItems[i]?.link || '')}" placeholder="shop.html"></label>
              </div>`,
                )
                .join('')}
            </fieldset>
            <fieldset class="f" style="border:1.5px dashed var(--line);border-radius:14px;padding:12px;display:grid;gap:10px">
              <legend style="padding:0 6px;font-weight:800">${esc(L('بيانات المتجر الرسمية (تظهر أسفل الموقع)', 'Official store details (shown in the footer)'))}</legend>
              <div class="grid-2">
                <label class="f"><span>${esc(L('رقم السجل التجاري', 'Commercial Registration no.'))}</span><input name="cr_number" dir="ltr" inputmode="numeric" maxlength="20" value="${esc(pub.cr_number || '')}"></label>
                <label class="f"><span>${esc(L('أو رقم وثيقة العمل الحر', 'or Freelance Certificate no.'))}</span><input name="freelance_number" dir="ltr" maxlength="24" value="${esc(pub.freelance_number || '')}"></label>
                <label class="f"><span>${esc(L('الرقم الضريبي (إذا مسجّل)', 'VAT number (if registered)'))}</span><input name="vat_number" dir="ltr" inputmode="numeric" maxlength="15" value="${esc(pub.vat_number || '')}"></label>
                <label class="f"><span>${esc(L('بريد التواصل للعملاء', 'Customer contact email'))}</span><input name="contact_email" type="email" dir="ltr" value="${esc(pub.contact_email || '')}" placeholder="support@zooot.shop"></label>
              </div>
              <label class="f"><span>${esc(L('رابط توثيق المركز السعودي للأعمال (اختياري)', 'Saudi Business Center verification link (optional)'))}</span><input name="sbc_url" type="url" dir="ltr" value="${esc(pub.sbc_url || '')}" placeholder="https://…"></label>
            </fieldset>
            <div class="grid-3">
              <label class="f"><span>${esc(L('أيام الاستبدال والاسترجاع', 'Exchange / return days'))}</span><input name="return_days" type="number" min="1" max="60" step="1" value="${esc(pub.return_days ?? 7)}"></label>
              <label class="f"><span>${esc(L('مدة التوصيل (أيام عمل)', 'Delivery time (working days)'))}</span><input name="delivery_days" maxlength="12" value="${esc(pub.delivery_days || '')}" placeholder="2–5"></label>
              <label class="f"><span>${esc(L('«باقي قليل» لما يوصل المخزون', '“Only a few left” at'))}</span><input name="low_stock_at" type="number" min="0" max="20" step="1" value="${esc(pub.low_stock_at ?? 3)}"></label>
            </div>
            <div class="grid-2" style="align-items:end">
              <label class="switch"><input type="checkbox" name="gift_on" ${pub.gift_on === false || String(pub.gift_on) === 'false' ? '' : 'checked'}>${esc(L('خيار «هذا الطلب هدية» في الدفع', '“This order is a gift” at checkout'))}</label>
              <label class="f"><span>${esc(L('سعر تغليف الهدية (ر.س، 0 = مجاني)', 'Gift wrap price (SAR, 0 = free)'))}</span><input name="gift_wrap_fee" type="number" min="0" step="1" value="${esc(pub.gift_wrap_fee ?? 0)}"></label>
            </div>
            <label class="switch"><input type="checkbox" name="demo_notice" ${pub.demo_notice === false ? '' : 'checked'}>${esc(L('تنبيه «متجر تجريبي» في صفحة الدفع (طفّه لما تبدأ البيع فعليًا)', '“Demo store” notice at checkout (switch it off when you really start selling)'))}</label>
            <label class="switch"><input type="checkbox" name="whatsapp_button" ${pub.whatsapp_button === false ? '' : 'checked'}>${esc(L('زر واتساب العائم في كل الصفحات (يحتاج رقم واتساب المتجر)', 'Floating WhatsApp button on every page (needs the store WhatsApp number)'))}</label>
            <div class="row"><button class="b b-primary" type="submit">${icon('check')}${esc(L('حفظ', 'Save'))}</button><a class="b b-ghost" href="../help.html" target="_blank" rel="noopener">${icon('out')}${esc(L('شوف صفحة السياسات', 'View the policies page'))}</a></div>
          </form>

          <form class="card" data-form="fit" style="display:grid;gap:12px">
            <div class="card-h" style="margin:0"><h2>${esc(L('الخامة ودليل المقاسات', 'Fabric & size guide'))}</h2><small>${esc(L('يظهر في صفحة كل منتج', 'Shown on every product page'))}</small></div>
            <p class="muted" style="font-size:13px;margin:0">${esc(L('قيس القطعة وهي مفرودة على الطاولة، واكتب الأرقام بالسنتيمتر. الخانة الفاضية ما تظهر للعملاء.', 'Measure the piece laid flat on a table, in centimetres. Customers don’t see empty boxes.'))}</p>
            ${FIT_KINDS.map((k) => {
              const f = pub.fit?.[k.id] || {};
              return `<fieldset class="f" style="border:1.5px dashed var(--line);border-radius:14px;padding:12px;display:grid;gap:10px">
              <legend style="padding:0 6px;font-weight:800">${esc(L(k.ar, k.en))}</legend>
              <div class="grid-2">
                <label class="f"><span>${esc(L('الخامة', 'Fabric'))}</span><input name="fab_${k.id}_ar" maxlength="140" value="${esc(f.fabric_ar || '')}" placeholder="${esc(k.hint)}"></label>
                <label class="f"><span>${esc(L('الخامة بالإنجليزي', 'Fabric (English)'))}</span><input name="fab_${k.id}_en" dir="ltr" maxlength="140" value="${esc(f.fabric_en || '')}"></label>
              </div>
              <table class="fit-table"><thead><tr><th></th>${FIT_COLS[k.id].map((c) => `<th scope="col">${esc(tr(c))}</th>`).join('')}</tr></thead>
              <tbody>${SIZES.map(
                (s) => `<tr><th scope="row">${s}</th>${FIT_COLS[k.id].map((c, i) => `<td><input name="fit_${k.id}_${s}_${i}" type="number" min="0" max="250" step="0.5" inputmode="decimal" value="${esc(f.sizes?.[s]?.[i] || '')}" aria-label="${esc(`${s} · ${tr(c)}`)}"></td>`).join('')}</tr>`,
              ).join('')}</tbody></table>
            </fieldset>`;
            }).join('')}
            <button class="b b-primary" type="submit" style="justify-self:start">${esc(L('حفظ', 'Save'))}</button>
          </form>

          <form class="card" data-form="notifications" style="display:grid;gap:12px">
            <div class="card-h" style="margin:0"><h2>${esc(L('التنبيهات والإيميلات', 'Alerts & emails'))}</h2></div>
            <label class="f"><span>${esc(L('بريد المالك (يوصله تنبيه كل طلب)', 'Owner email (gets every new-order alert)'))}</span><input name="owner_email" type="email" dir="ltr" value="${esc(nt.owner_email || '')}"></label>
            <label class="switch"><input type="checkbox" name="owner_new_order" ${nt.owner_new_order !== false ? 'checked' : ''}>${esc(L('أرسل لي إيميل مع كل طلب جديد', 'Email me on every new order'))}</label>
            <label class="switch"><input type="checkbox" name="status_emails" ${nt.status_emails !== false ? 'checked' : ''}>${esc(L('أرسل للعميل إيميل لما تتغير حالة طلبه (افتراضيًا)', 'Email customers when their order status changes (default)'))}</label>
            <div class="row"><button class="b b-primary" type="submit">${icon('check')}${esc(L('حفظ', 'Save'))}</button></div>
          </form>
        </div>

        <div style="display:grid;gap:18px;min-width:0">
          <section class="card" style="display:grid;gap:12px">
            <div class="card-h" style="margin:0"><h2>${esc(L('هذا الجهاز', 'This device'))}</h2></div>
            <div class="spread"><span class="row" style="gap:8px">${icon('bell')}${esc(L('تنبيهات الطلبات الجديدة', 'New-order notifications'))}</span>${
              notif === 'granted'
                ? `<span class="badge" style="--c:var(--ok)"><i></i>${esc(L('مفعّلة', 'On'))}</span>`
                : notif === 'unsupported'
                  ? `<span class="badge"><i></i>${esc(L('غير مدعومة', 'Unsupported'))}</span>`
                  : `<button class="b b-sm b-dark" type="button" data-push>${esc(L('فعّل', 'Turn on'))}</button>`
            }</div>
            <label class="switch"><input type="checkbox" data-sound ${soundOn() ? 'checked' : ''}>${esc(L('صوت تنبيه للطلبات الجديدة', 'Chime on new orders'))}</label>
            <div class="spread"><span class="row" style="gap:8px">${icon('install')}${esc(L('ثبّت اللوحة كتطبيق', 'Install as an app'))}</span>${standalone ? `<span class="badge" style="--c:var(--ok)"><i></i>${esc(L('مثبّتة', 'Installed'))}</span>` : `<button class="b b-sm" type="button" data-install-app>${esc(L('ثبّت', 'Install'))}</button>`}</div>
            <div class="spread"><span class="row" style="gap:8px">${icon('globe')}${esc(L('اللغة', 'Language'))}</span><div class="seg"><button type="button" data-setlang="ar" aria-pressed="${lang === 'ar'}">عربي</button><button type="button" data-setlang="en" aria-pressed="${lang === 'en'}">English</button></div></div>
          </section>

          <section class="card" style="display:grid;gap:10px">
            <div class="card-h" style="margin:0"><h2>${esc(L('الربط', 'Connections'))}</h2></div>
            <div class="spread"><span>${esc(L('قاعدة البيانات', 'Database'))}</span>${demo ? `<span class="badge" style="--c:var(--warn)"><i></i>${esc(L('تجريبي (هذا المتصفح)', 'Demo (this browser)'))}</span>` : `<span class="badge" style="--c:var(--ok)"><i></i>Supabase · LIVE</span>`}</div>
            <div class="spread"><span>${esc(L('الإيميلات', 'Emails'))} (Brevo)</span><span data-resend class="muted">…</span></div>
            <div class="spread"><span>${esc(L('تنبيهات الجوال', 'Phone push'))}</span><span data-pushstate class="muted">…</span></div>
            ${
              demo
                ? `<p class="muted" style="font-size:13px">${esc(L('عشان تصير الطلبات حقيقية ومشتركة بين أجهزتكم: أنشئ مشروع Supabase مجاني وحط رابطه ومفتاحه العام في إعدادات GitHub — الخطوات في README تحت «لوحة التحكم».', 'To make orders real and shared across your devices: create a free Supabase project and add its URL + public key in the GitHub settings — steps in the README under “Owner dashboard”.'))}</p>`
                : ''
            }
          </section>

          <section class="card" style="display:grid;gap:10px">
            <div class="card-h" style="margin:0"><h2>${esc(L('المناديب', 'Couriers'))}</h2><a class="b b-sm" href="../courier/" target="_blank" rel="noopener">${icon('truck')}${esc(L('تطبيق المندوب', 'Courier app'))}</a></div>
            ${
              store.couriers.length
                ? store.couriers
                    .map((c) => {
                      const l = c.location;
                      const fresh = l && Date.now() - Date.parse(l.updated_at) < 10 * 60000;
                      return `<div class="spread" style="padding:6px 0;border-bottom:1px solid #f0ebe1">
                        <span class="row" style="gap:10px;flex-wrap:nowrap">${icon('user')}<span style="line-height:1.4"><strong>${esc(c.name || c.email)}</strong><br><small class="muted" dir="ltr">${esc(c.email || '')}${c.phone ? ` · ${esc(c.phone)}` : ''}</small><br><small style="color:${fresh ? 'var(--ok)' : 'var(--muted)'}">${esc(l ? `${fresh ? L('يشارك موقعه', 'Live now') : L('آخر موقع', 'Last seen')} · ${new Date(l.updated_at).toLocaleString(lang === 'en' ? 'en-GB' : 'ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : L('ما شارك موقع للحين', 'No location yet'))}</small></span></span>
                        <span class="row" style="flex-wrap:nowrap"><label class="switch" title="${esc(L('نشط', 'Active'))}"><input type="checkbox" data-courier-active="${esc(c.id)}" ${c.active ? 'checked' : ''}><span class="sr">${esc(L('نشط', 'Active'))}</span></label><button class="b b-sm b-icon b-ghost" type="button" data-courier-edit="${esc(c.id)}" aria-label="${esc(L('تعديل', 'Edit'))}">${icon('edit')}</button></span>
                      </div>`;
                    })
                    .join('')
                : `<p class="muted">${esc(L('ما فيه مناديب للحين.', 'No couriers yet.'))}</p>`
            }
            <button class="b" type="button" data-courier-add>${icon('plus')}${esc(L('أضف مندوب', 'Add a courier'))}</button>
            <p class="muted" style="font-size:13px">${esc(
              demo
                ? L('وضع تجريبي: المندوب التجريبي يدخل بـ courier1demo@zooot.sa. بعد ربط Supabase كل مندوب يدخل بحسابه.', 'Demo mode: the demo courier signs in as courier1demo@zooot.sa. With Supabase, every courier gets their own account.')
                : L('المندوب يحتاج حساب في Supabase أولًا (Authentication → Users أو npm run create-admin -- --courier)، بعدها أضفه هنا ببريده.', 'A courier needs a Supabase account first (Authentication → Users, or npm run create-admin -- --courier); then add them here by email.'),
            )}</p>
          </section>

          <section class="card" style="display:grid;gap:12px">
            <div class="card-h" style="margin:0"><h2>${esc(L('الحساب', 'Account'))}</h2></div>
            <div class="spread"><span dir="ltr">${esc(store.me.email)}</span><button class="b b-sm" type="button" data-signout>${icon('logout')}${esc(L('خروج', 'Sign out'))}</button></div>
            ${
              demo
                ? `<p class="muted" style="font-size:13px">${esc(L('في الوضع التجريبي كلمة المرور ثابتة ومحفوظة كبصمة مشفّرة فقط. بعد ربط Supabase تقدر تغيّرها من هنا وتضيف شريك.', 'In demo mode the password is fixed (stored only as a hash). Once Supabase is connected you can change it here and add a partner.'))}</p>`
                : `<button class="b" type="button" data-password>${icon('lock')}${esc(L('غيّر كلمة المرور', 'Change password'))}</button>`
            }
          </section>

          ${
            demo
              ? `<section class="card" style="display:grid;gap:10px">
            <div class="card-h" style="margin:0"><h2>${esc(L('البيانات التجريبية', 'Demo data'))}</h2></div>
            <div class="row">
              <button class="b" type="button" data-data="export">${icon('download')}${esc(L('نسخة احتياطية', 'Back up'))}</button>
              <label class="b">${icon('upload')}${esc(L('استرجاع', 'Restore'))}<input type="file" accept="application/json" hidden data-import></label>
              ${store.api.demo.hasDemo() ? `<button class="b" type="button" data-data="clear">${icon('trash')}${esc(L('امسح التجريبي', 'Clear samples'))}</button>` : `<button class="b" type="button" data-data="seed">${icon('star')}${esc(L('عبّي بيانات تجريبية', 'Load samples'))}</button>`}
              <button class="b b-danger" type="button" data-data="reset">${icon('refresh')}${esc(L('صفّر كل شي', 'Reset everything'))}</button>
            </div>
          </section>`
              : ''
          }
        </div>
      </div>`,
    );

    const resendEl = el.querySelector('[data-resend]');
    const pushEl = el.querySelector('[data-pushstate]');
    const showPing = (p) => {
      resendEl.outerHTML = demo
        ? `<span class="badge" style="--c:var(--blue)"><i></i>${esc(L('معاينة فقط', 'Preview only'))}</span>`
        : p?.resend
          ? `<span class="badge" style="--c:var(--ok)"><i></i>${esc(p.from || 'Brevo')}</span>`
          : `<span class="badge" style="--c:var(--bad)"><i></i>${esc(p?.missing ? L('الدالة غير منشورة', 'Function not deployed') : L('المفتاح ناقص', 'API key missing'))}</span>`;
      pushEl.outerHTML =
        !demo && p?.push && VAPID_PUBLIC_KEY
          ? `<span class="badge" style="--c:var(--ok)"><i></i>${esc(L('جاهزة', 'Ready'))}</span>`
          : `<span class="badge"><i></i>${esc(demo ? L('داخل المتصفح فقط', 'In-browser only') : L('غير مفعّلة (VAPID)', 'Off (VAPID)'))}</span>`;
    };
    if (ping) showPing(ping);
    else store.api.emails.ping().then((p) => showPing((ping = p)));

    el.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const key = form.dataset.form;
      const d = Object.fromEntries(new FormData(form));
      let value;
      if (key === 'public') {
        value = {
          shipping_fee: Math.max(0, Number(d.shipping_fee) || 0),
          free_shipping_over: Math.max(0, Number(d.free_shipping_over) || 0),
          payment_methods: CHECKOUT_METHODS.filter((id) => d[`pm_${id}`]),
          moyasar_pk: (d.moyasar_pk || '').trim(),
          google_maps_key: (d.google_maps_key || '').trim(),
          google_map_id: (d.google_map_id || '').trim(),
          bank_details: '',
          whatsapp: d.whatsapp.replace(/\D/g, ''),
          instagram: d.instagram.trim(),
          tiktok: d.tiktok.trim(),
        };
        if (!value.payment_methods.length) return bad(new Error(L('اختر طريقة دفع وحدة على الأقل', 'Pick at least one payment method')));
        if (value.moyasar_pk && !/^pk_(test|live)_[A-Za-z0-9]+$/.test(value.moyasar_pk))
          return bad(new Error(L('المفتاح العام لازم يبدأ بـ pk_test_ أو pk_live_ — لا تحط المفتاح السري هنا', 'The publishable key starts with pk_test_ or pk_live_ — never paste the secret key here')));
        if (value.payment_methods.includes('online') && !value.moyasar_pk)
          return bad(new Error(L('أضف مفتاح ميسّر العام أول عشان يشتغل الدفع الإلكتروني', 'Add your Moyasar publishable key first to switch on online payments')));
        if (value.google_maps_key && !/^AIza[0-9A-Za-z_-]{35}$/.test(value.google_maps_key)) return bad(new Error(L('مفتاح Google يبدأ بـ AIza', 'A Google key starts with AIza')));
      } else if (key === 'shop') {
        const items = [0, 1, 2]
          .map((i) => ({ ar: (d[`ann_ar_${i}`] || '').trim(), en: (d[`ann_en_${i}`] || '').trim(), link: (d[`ann_link_${i}`] || '').trim() }))
          .filter((x) => x.ar || x.en);
        const badLink = items.find((x) => x.link && !/^https:\/\//i.test(x.link) && !/^[\w-]+\.html([?#].*)?$/.test(x.link));
        if (badLink) return bad(new Error(L('الرابط لازم يكون صفحة من المتجر (مثل shop.html) أو يبدأ بـ https://', 'A link must be a shop page (like shop.html) or start with https://')));
        value = {
          announcement: { on: Boolean(d.ann_on) && items.length > 0, items },
          cr_number: (d.cr_number || '').trim(),
          freelance_number: (d.freelance_number || '').trim(),
          vat_number: (d.vat_number || '').replace(/\s/g, ''),
          contact_email: (d.contact_email || '').trim().toLowerCase(),
          sbc_url: (d.sbc_url || '').trim(),
          return_days: Math.min(60, Math.max(1, Math.round(Number(d.return_days) || 7))),
          delivery_days: (d.delivery_days || '').trim(),
          low_stock_at: Math.min(20, Math.max(0, Math.round(Number(d.low_stock_at) || 0))),
          gift_on: Boolean(d.gift_on),
          gift_wrap_fee: Math.max(0, Math.round((Number(d.gift_wrap_fee) || 0) * 100) / 100),
          whatsapp_button: Boolean(d.whatsapp_button),
          demo_notice: Boolean(d.demo_notice),
        };
        if (value.sbc_url && !/^https:\/\//i.test(value.sbc_url)) return bad(new Error(L('رابط التوثيق لازم يبدأ بـ https://', 'The verification link must start with https://')));
      } else if (key === 'fit') {
        value = {
          fit: Object.fromEntries(
            FIT_KINDS.map(({ id }) => [
              id,
              {
                fabric_ar: d[`fab_${id}_ar`].trim(),
                fabric_en: d[`fab_${id}_en`].trim(),
                sizes: Object.fromEntries(SIZES.map((s) => [s, FIT_COLS[id].map((_, i) => String(d[`fit_${id}_${s}_${i}`] || '').trim())]).filter(([, row]) => row.some(Boolean))),
              },
            ]),
          ),
        };
      } else {
        value = { owner_email: d.owner_email.trim().toLowerCase(), owner_new_order: Boolean(d.owner_new_order), status_emails: Boolean(d.status_emails) };
      }
      const target = ['shop', 'fit'].includes(key) ? 'public' : key;
      const out = await busy(form.querySelector('[type=submit]'), () => store.api.settings.save(target, value), L('انحفظت الإعدادات', 'Settings saved'));
      if (out) store.settings = out;
    });

    el.addEventListener('change', async (e) => {
      if (e.target.matches('[data-courier-active]')) {
        const out = await busy(null, () => store.api.couriers.save(e.target.dataset.courierActive, { active: e.target.checked }), L('انحفظ', 'Saved'));
        if (out) await reload(['couriers']);
        else e.target.checked = !e.target.checked;
        return;
      }
      if (e.target.matches('[data-sound]')) {
        try {
          localStorage.setItem(SOUND, e.target.checked ? 'on' : 'off');
        } catch {
          /* ignore */
        }
        if (e.target.checked) chime();
      }
      if (e.target.matches('[data-import]') && e.target.files[0]) {
        try {
          const data = JSON.parse(await e.target.files[0].text());
          if (!(await confirmDialog(L('استرجاع النسخة يستبدل كل البيانات الحالية بهذا المتصفح. متأكد؟', 'Restoring replaces all current data in this browser. Continue?'), { danger: true }))) return;
          store.api.demo.import(data);
          await reload();
          ok(L('تم الاسترجاع', 'Restored'));
          render();
        } catch (ex) {
          bad(ex);
        }
      }
    });

    el.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-courier-add], [data-courier-edit]')) {
        const c = store.couriers.find((x) => x.id === b.dataset.courierEdit);
        const r = await dialog({
          title: c ? L('تعديل المندوب', 'Edit courier') : L('أضف مندوب', 'Add a courier'),
          body: `${c ? '' : `<label class="f"><span>${esc(L('بريد حسابه', 'Their account email'))}</span><input name="email" type="email" dir="ltr" required></label>`}
            <label class="f"><span>${esc(L('الاسم (يظهر للعميل)', 'Name (customers see it)'))}</span><input name="name" required value="${esc(c?.name || '')}"></label>
            <label class="f"><span>${esc(L('الجوال', 'Mobile'))}</span><input name="phone" dir="ltr" inputmode="tel" value="${esc(c?.phone || '')}"></label>`,
          actions: [
            { label: L('إلغاء', 'Cancel'), value: '', cls: 'b-ghost' },
            { label: L('حفظ', 'Save'), value: 'ok', cls: 'b-primary', submit: true },
          ],
        });
        if (!r) return;
        const out = await busy(null, () => (c ? store.api.couriers.save(c.id, { name: r.data.name, phone: r.data.phone }) : store.api.couriers.add(r.data)), L('انحفظ', 'Saved'));
        if (out) {
          await reload(['couriers']);
          render();
        }
        return;
      }
      if (b.matches('[data-push]')) {
        const mode = await busy(b, enablePush);
        if (mode) {
          ok(mode === 'push' ? L('بتوصلك تنبيهات حتى لو اللوحة مقفلة', 'You’ll get alerts even when the dashboard is closed') : L('بتوصلك تنبيهات وهذي اللوحة مفتوحة', 'You’ll get alerts while the dashboard is open'));
          render();
        }
      } else if (b.matches('[data-install-app]')) installApp();
      else if (b.matches('[data-setlang]')) {
        setLang(b.dataset.setlang);
        location.reload();
      } else if (b.matches('[data-signout]')) {
        await store.api.auth.signOut();
        location.hash = '#/';
        location.reload();
      } else if (b.matches('[data-password]')) {
        const r = await dialog({
          title: L('كلمة مرور جديدة', 'New password'),
          body: `<label class="f"><span>${esc(L('كلمة المرور الجديدة (١٠ أحرف على الأقل)', 'New password (at least 10 characters)'))}</span><input name="pw" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label>
            <label class="f"><span>${esc(L('أعد كتابتها', 'Repeat it'))}</span><input name="pw2" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label>`,
          actions: [
            { label: L('إلغاء', 'Cancel'), value: '', cls: 'b-ghost' },
            { label: L('غيّر', 'Change'), value: 'ok', cls: 'b-primary', submit: true },
          ],
        });
        if (!r) return;
        if (r.data.pw !== r.data.pw2) return bad(new Error(L('الكلمتين مو متطابقة', 'Passwords don’t match')));
        await busy(null, () => store.api.auth.changePassword(r.data.pw), L('تغيّرت كلمة المرور', 'Password changed'));
      } else if (b.dataset.data === 'export') {
        download(`zooot-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(store.api.demo.export(), null, 2), 'application/json');
      } else if (b.dataset.data) {
        const act = b.dataset.data;
        if (act === 'reset' && !(await confirmDialog(L('حذف كل الطلبات والمشتركين والإعدادات من هذا المتصفح؟', 'Delete every order, subscriber and setting in this browser?'), { danger: true, okLabel: L('صفّر', 'Reset') })))
          return;
        await busy(b, async () => {
          store.api.demo[act]();
          await reload();
        });
        render();
      }
    });
    return null;
  },
};
