import { boot } from '../main.js';
import '../../styles/help.css';
import { $, $$, esc } from '../core/ui.js';
import { formatPrice, getLang } from '../core/i18n.js';
import { CONFIG } from '../data.js';
import { storeSettings } from '../core/store.js';
import { onlineReady } from '../core/pay.js';
import { lenis, reduceMotion } from '../core/motion.js';

/**
 * Help & policies. The wording is a draft the owner signs off; the numbers in it
 * (exchange days, delivery time, fees, contact details) come from dashboard Settings.
 */
const L = (ar, en) => (getLang() === 'en' ? en : ar);
const UPDATED = '2026-12-20';

const rules = () => {
  const s = storeSettings;
  const days = Math.max(1, Math.round(Number(s.return_days) || 7));
  const fee = Number(s.shipping_fee) || 0;
  const free = Number(s.free_shipping_over) || 0;
  return {
    // ١ يوم واحد، ٢ يومين، ٣–١٠ أيام، ١١+ يوم
    daysText: L(days === 1 ? 'يوم واحد' : days === 2 ? 'يومين' : `${days} ${days <= 10 ? 'أيام' : 'يوم'}`, `${days} day${days === 1 ? '' : 's'}`),
    deliveryDays: String(s.delivery_days || '').trim() || L('٢ إلى ٥', '2–5'),
    fee,
    free,
    online: onlineReady(s),
    cod: (s.payment_methods || ['cod']).includes('cod'),
    wa: CONFIG.whatsapp,
    email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s.contact_email || '').trim()) ? String(s.contact_email).trim() : CONFIG.emails.support,
    gift: !(s.gift_on === false || String(s.gift_on) === 'false'),
    wrapFee: Math.max(0, Number(s.gift_wrap_fee) || 0),
  };
};

const shipLine = (r) =>
  r.fee
    ? L(
        `رسوم التوصيل ${formatPrice(r.fee)}${r.free ? `، ومجاني للطلبات من ${formatPrice(r.free)} وفوق` : ''}.`,
        `Delivery costs ${formatPrice(r.fee)}${r.free ? `, and it’s free on orders of ${formatPrice(r.free)} or more` : ''}.`,
      )
    : L('التوصيل مجاني حاليًا.', 'Delivery is currently free.');

const payLine = (r) =>
  [r.online && L('Apple Pay أو مدى أو بطاقة (فيزا / ماستركارد) أو STC Pay عن طريق «ميسّر»', 'Apple Pay, mada, card (Visa / Mastercard) or STC Pay through Moyasar'), r.cod && L('الدفع عند الاستلام', 'cash on delivery')]
    .filter(Boolean)
    .join(L(' أو ', ' or '));

const contactLine = (r) =>
  r.wa || r.email
    ? L(`كلّمنا ${r.wa ? 'على واتساب' : ''}${r.wa && r.email ? ' أو ' : ''}${r.email ? `على ${r.email}` : ''}`, `message us ${r.wa ? 'on WhatsApp' : ''}${r.wa && r.email ? ' or ' : ''}${r.email ? `at ${r.email}` : ''}`)
    : L('كلّمنا على حساباتنا في إنستقرام أو تيك توك', 'message us on Instagram or TikTok');

/** Each section: id, icon, title, intro, blocks of [heading, [paragraphs or bullet lists]]. */
function sections() {
  const r = rules();
  return [
    {
      id: 'returns',
      icon: 'i-return',
      title: L('الاستبدال والاسترجاع', 'Exchange & returns'),
      intro: L(
        `تقدر تستبدل أو ترجّع أي قطعة خلال ${r.daysText} من يوم ما توصلك.`,
        `You can exchange or return any piece within ${r.daysText} of receiving it.`,
      ),
      blocks: [
        [
          L('الشروط', 'Conditions'),
          [
            [
              L('القطعة ما انلبست ولا انغسلت، وفيها البطاقات (التاقات) الأصلية.', 'The piece is unworn and unwashed, with its original tags.'),
              L('ترجع في تغليفها الأصلي قدر الإمكان، ومعها رقم الطلب.', 'It comes back in its original packaging where possible, with the order number.'),
              L('القطع المعدّلة أو المفصّلة على طلبك ما تُسترجع إلا إذا فيها عيب.', 'Pieces altered or made to your request can only be returned if faulty.'),
            ],
          ],
        ],
        [
          L('كيف أطلب استبدال أو استرجاع؟', 'How do I start an exchange or return?'),
          [
            [
              L(`${contactLine(r)} برقم طلبك (مثل ZT-1001) واذكر القطعة والسبب.`, `${contactLine(r).replace(/^./, (c) => c.toUpperCase())} with your order number (e.g. ZT-1001), the piece and the reason.`),
              L('نرتّب معك موعد استلام القطعة أو توصيل البديل.', 'We arrange a time to collect the piece or deliver the replacement.'),
              L('للاستبدال: نرسل لك المقاس أو القطعة البديلة إذا متوفرة، وإذا مو متوفرة نرجّع لك المبلغ.', 'Exchanges: we send the other size or piece if it’s in stock; if not, we refund you.'),
            ],
          ],
        ],
        [
          L('المبلغ متى يرجع؟', 'When do I get my money back?'),
          [
            L(
              'بعد ما توصلنا القطعة ونتأكد من حالتها، نرجّع المبلغ خلال ٥ أيام عمل بنفس طريقة الدفع: البطاقة أو Apple Pay يرجع لنفس البطاقة (قد يأخذ البنك أيام إضافية)، والدفع عند الاستلام نرجّعه تحويل لحسابك.',
              'Once the piece reaches us and we’ve checked it, we refund within 5 working days to the way you paid: card or Apple Pay back to the same card (your bank may take a few more days), cash on delivery by transfer to your account.',
            ),
            L(
              'رسوم التوصيل الأصلية وتوصيل الإرجاع على العميل، إلا إذا القطعة فيها عيب أو وصلك غلط — هنا كل شي علينا.',
              'The original delivery fee and return delivery are on you, unless the piece is faulty or we sent the wrong one — then everything is on us.',
            ),
          ],
        ],
        [
          L('وصلتك قطعة فيها عيب أو غلط؟', 'Faulty or wrong piece?'),
          [L('صوّرها و' + contactLine(r) + ' خلال ٤٨ ساعة من الاستلام، ونبدّلها أو نرجّع مبلغها كامل مع التوصيل.', `Take a photo and ${contactLine(r)} within 48 hours of delivery — we replace it or refund it in full, delivery included.`)],
        ],
      ],
    },
    {
      id: 'delivery',
      icon: 'i-truck',
      title: L('التوصيل', 'Delivery'),
      intro: L(`نوصّل داخل السعودية عادةً خلال ${r.deliveryDays} أيام عمل من تأكيد الطلب.`, `We deliver inside Saudi Arabia, usually within ${r.deliveryDays} working days of confirming your order.`),
      blocks: [
        [L('الرسوم', 'Fees'), [shipLine(r)]],
        [
          L('العنوان', 'Your address'),
          [
            L(
              'نطلب عنوانك الوطني المختصر (٤ حروف و٤ أرقام) أو موقعك على الخريطة، عشان يوصلك المندوب بدون لف. تلقى عنوانك المختصر في تطبيق «توكلنا» أو «سبل».',
              'We ask for your short national address (4 letters + 4 numbers) or your spot on the map, so the courier finds you first time. Find your short address in the Tawakkalna or SPL app.',
            ),
          ],
        ],
        [
          L('تتبّع طلبك', 'Tracking'),
          [
            L(
              'كل طلب له صفحة تتبّع مباشرة: تشوف حالة الطلب، ولما يطلع المندوب تشوفه على الخريطة. طلباتك تنحفظ في «طلباتي» على نفس الجهاز.',
              'Every order has a live tracking page: see its status and, once the courier sets off, follow them on the map. Your orders are saved under “My orders” on the same device.',
            ),
            L('لما يوصلك الطلب، المندوب يصوّره عند الباب والصورة تظهر لك في صفحة التتبّع.', 'When it’s delivered, the courier takes a photo at the door and it shows on your tracking page.'),
          ],
        ],
        [
          L('ما كنت موجود؟', 'Not home?'),
          [L('المندوب يتصل عليك قبل ما يوصل. إذا ما ردّيت نحاول مرة ثانية بموعد يناسبك.', 'The courier calls before arriving. If we can’t reach you, we try again at a time that suits you.')],
        ],
      ],
    },
    {
      id: 'faq',
      icon: 'i-help',
      title: L('الأسئلة الشائعة', 'FAQ'),
      faq: [
        [L('وش المقاس المناسب لي؟', 'Which size should I pick?'), L('الهوديز قصّتها أوفرسايز (واسعة) — اختر مقاسك المعتاد للّبسة الواسعة، أو أصغر بمقاس لو تبيها أضبط. الشروال واسع ومريح بخصر مطاط.', 'Hoodies are an oversized cut — pick your usual size for the roomy look, or one size down for a closer fit. Sirwals are relaxed with an elastic waist.')],
        [L('كيف أدفع؟', 'How can I pay?'), L(`تقدر تدفع ${payLine(r)}. ما نشوف بيانات بطاقتك ولا نحفظها.`, `You can pay by ${payLine(r)}. We never see or store your card details.`)],
        [L('متى يوصلني طلبي؟ وكم التوصيل؟', 'When will it arrive, and what does delivery cost?'), `${L(`عادةً خلال ${r.deliveryDays} أيام عمل.`, `Usually within ${r.deliveryDays} working days.`)} ${shipLine(r)}`],
        [L('أبي أعدّل أو ألغي طلبي', 'I want to change or cancel my order'), L(`${contactLine(r)} برقم الطلب قبل ما يطلع مع المندوب، ونعدّله أو نلغيه لك.`, `${contactLine(r).replace(/^./, (c) => c.toUpperCase())} with your order number before it leaves with the courier and we’ll change or cancel it.`)],
        ...(r.gift
          ? [[L('أقدر أرسل الطلب هدية؟', 'Can I send it as a gift?'), L(`أكيد. في صفحة الدفع اختر «هذا الطلب هدية»: تغليف هدية${r.wrapFee ? ` (${formatPrice(r.wrapFee)})` : ' مجاني'}، بطاقة برسالتك، وبدون أسعار في الصندوق. اكتب عنوان اللي بيستلمها.`, `Sure. At checkout tick “This order is a gift”: gift wrap${r.wrapFee ? ` (${formatPrice(r.wrapFee)})` : ' for free'}, a card with your message and no prices in the box. Enter the recipient’s address.`)]]
          : []),
        [L('القطعة اللي أبيها خلصت', 'The piece I want sold out'), L('افتح صفحة القطعة واضغط على المقاس اللي خلص، واكتب رقم جوالك في «علّمني إذا رجع» — نرسل لك أول ما يتوفر.', 'Open the piece, tap the sold-out size and leave your mobile under “Tell me when it’s back” — we’ll message you as soon as it is.')],
        [L('كيف أستخدم كود الخصم؟', 'How do I use a discount code?'), L('اكتب الكود في «عندك كود خصم؟» بصفحة الدفع. كود واحد لكل طلب، وبعض الأكواد لأول طلب فقط أو لها حد أدنى.', 'Enter it under “Have a discount code?” at checkout. One code per order; some codes are for first orders only or need a minimum spend.')],
        [L('كيف أقيّم طلبي؟', 'How do I review my order?'), L('بعد ما يوصلك الطلب، افتح صفحة تتبّعه واضغط «قيّم طلبك». التقييمات من مشترين حقيقيين بس، ونراجعها قبل ما تنشر.', 'Once it’s delivered, open its tracking page and tap “Rate your order”. Reviews come only from real buyers and we check them before they’re published.')],
        [L('أبي أتعاون معكم أو أرعى فعالية', 'I want to collab or sponsor an event'), L(`راسلنا على ${CONFIG.emails.sponsor} وعرّفنا بنفسك وبالفكرة.`, `Email ${CONFIG.emails.sponsor} and tell us who you are and what you have in mind.`)],
        [L('عندكم وظائف؟', 'Are you hiring?'), L(`أرسل نبذة عنك وأعمالك على ${CONFIG.emails.hr}، ونتواصل معك إذا فيه فرصة تناسبك.`, `Send a few lines about you and your work to ${CONFIG.emails.hr} and we’ll get in touch when there’s a fit.`)],
        [L('ما وصلتني رسالة تأكيد', 'I didn’t get a confirmation message'), L('طلبك محفوظ في «طلباتي» على نفس الجهاز اللي طلبت منه، وتقدر تتبّعه من أي جهاز برقم الطلب ورقم الجوال.', 'Your order is saved under “My orders” on the device you ordered from, and you can track it anywhere with the order number and mobile.')],
      ],
    },
    {
      id: 'privacy',
      icon: 'i-lock',
      title: L('سياسة الخصوصية', 'Privacy policy'),
      intro: L('نجمع أقل قدر من بياناتك، ونستخدمها بس عشان نوصلك طلبك.', 'We collect as little as we can, and use it only to get your order to you.'),
      blocks: [
        [
          L('وش نجمع؟', 'What we collect'),
          [
            [
              L('اسمك ورقم جوالك، وبريدك إذا كتبته.', 'Your name and mobile, and your email if you give it.'),
              L('عنوان التوصيل: العنوان المختصر أو موقعك على الخريطة، والمدينة والحي.', 'Your delivery address: short address or map pin, city and district.'),
              L('تفاصيل طلبك وطريقة الدفع وحالته.', 'Your order, how you paid and its status.'),
              L('صورة التسليم اللي يصوّرها المندوب عند الباب، وصور التقييم إذا أضفتها.', 'The delivery photo the courier takes at the door, and review photos if you add any.'),
              L('لحماية المتجر من الطلبات الوهمية: رمز مشفّر من عنوان الإنترنت ورقم الجوال، نحتفظ فيه لفترة قصيرة بس.', 'To stop fake orders: a scrambled code made from your internet address and mobile number, kept only for a short time.'),
            ],
          ],
        ],
        [
          L('مين يشوفها؟', 'Who sees it'),
          [
            L(
              'فريق زوووط، والمندوب اللي يوصل طلبك (اسمك وجوالك وعنوانك فقط). الدفع الإلكتروني يتم عند «ميسّر» المرخّصة من البنك المركزي السعودي — ما نشوف بيانات بطاقتك ولا نحفظها. ما نبيع بياناتك ولا نعطيها لأحد للتسويق.',
              'The ZOOOT team, and the courier delivering your order (name, mobile and address only). Online payments happen at Moyasar, licensed by the Saudi Central Bank — we never see or store your card. We never sell your data or share it for marketing.',
            ),
          ],
        ],
        [
          L('على جهازك', 'On your device'),
          [L('نحفظ سلتك ومفضلتك وطلباتك على جهازك نفسه (مو عندنا) عشان ما تكتبها كل مرة. تقدر تمسح الطلبات من «طلباتي».', 'We keep your bag, favourites and orders on your own device (not on our servers) so you don’t have to retype them. You can clear your orders from “My orders”.')],
        ],
        [
          L('حقوقك', 'Your rights'),
          [
            L(
              `وفق نظام حماية البيانات الشخصية في السعودية، تقدر تطلب نسخة من بياناتك أو تصحيحها أو حذفها — ${contactLine(r)}. ونلغي اشتراكك في النشرة بضغطة من رابط «إلغاء الاشتراك» في أي رسالة.`,
              `Under Saudi Arabia’s Personal Data Protection Law you can ask for a copy of your data, a correction or its deletion — ${contactLine(r)}. You can leave the newsletter with the “Unsubscribe” link in any email.`,
            ),
          ],
        ],
      ],
    },
    {
      id: 'terms',
      icon: 'i-doc',
      title: L('الشروط والأحكام', 'Terms & conditions'),
      blocks: [
        [
          L('الطلبات والأسعار', 'Orders and prices'),
          [
            [
              L('الأسعار بالريال السعودي، والإجمالي النهائي يظهر قبل ما تثبّت الطلب.', 'Prices are in Saudi riyals; you see the final total before placing your order.'),
              L('الطلب يتأكد لما نستلمه ونراجعه. إذا قطعة خلصت أو صار خطأ واضح في السعر، نتواصل معك ونرجّع أي مبلغ دفعته.', 'An order is confirmed once we receive and review it. If a piece sells out or a price is clearly wrong, we contact you and refund anything you paid.'),
              L('الإصدارات (الدروبات) كمياتها محدودة، والمخزون يتحجز لك فقط لما يتثبّت الطلب.', 'Drops are limited; stock is reserved for you only once your order is placed.'),
              L('الألوان في الصور قريبة من الحقيقة، وممكن تختلف شوي حسب شاشتك.', 'Colours in photos are close to real life and may look slightly different on your screen.'),
            ],
          ],
        ],
        [
          L('أكواد الخصم', 'Discount codes'),
          [L('كود واحد لكل طلب، وما يُصرف نقدًا. لكل كود شروطه (مدة، حد أدنى، أول طلب فقط، أو عدد استخدامات).', 'One code per order, with no cash value. Each code has its own conditions (dates, minimum spend, first order only or a usage limit).')],
        ],
        [
          L('الاستبدال والاسترجاع', 'Exchange and returns'),
          [L(`حسب سياسة الاستبدال والاسترجاع أعلاه (${r.daysText} من الاستلام)، وبما يتوافق مع نظام التجارة الإلكترونية في المملكة.`, `As set out in the exchange & returns policy above (${r.daysText} from delivery), in line with Saudi Arabia’s E-Commerce Law.`)],
        ],
        [
          L('الحقوق', 'Rights'),
          [L('التصاميم والعبارات والشعار والصور ملك لزوووط، وما يجوز نسخها أو استخدامها تجاريًا بدون إذن. تخضع هذه الشروط لأنظمة المملكة العربية السعودية.', 'Designs, statements, the logo and photos belong to ZOOOT and may not be copied or used commercially without permission. These terms are governed by the laws of Saudi Arabia.')],
        ],
      ],
    },
    {
      id: 'contact',
      icon: 'i-chat',
      title: L('تواصل معنا', 'Contact us'),
      intro: L('نرد عليك بأسرع وقت — عادةً خلال ساعات في أيام الأسبوع.', 'We reply as fast as we can — usually within hours on weekdays.'),
      contact: true,
    },
  ];
}

const para = (b) =>
  Array.isArray(b) ? `<ul>${b.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>` : `<p>${esc(b)}</p>`;

function contactHTML() {
  const r = rules();
  const s = storeSettings;
  const ids = [
    s.cr_number && [L('السجل التجاري', 'Commercial Registration'), s.cr_number],
    s.freelance_number && [L('وثيقة العمل الحر', 'Freelance Certificate'), s.freelance_number],
    s.vat_number && [L('الرقم الضريبي', 'VAT number'), s.vat_number],
  ].filter(Boolean);
  const cards = [
    r.wa && `<a class="help-contact help-contact--wa" href="https://wa.me/${esc(r.wa)}?text=${encodeURIComponent(L('السلام عليكم، عندي سؤال 👋', 'Hi ZOOOT, I have a question 👋'))}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whatsapp"/></svg><b>${esc(L('واتساب', 'WhatsApp'))}</b><small dir="ltr">+${esc(r.wa)}</small></a>`,
    r.email && `<a class="help-contact" href="mailto:${esc(r.email)}"><svg aria-hidden="true"><use href="#i-mail"/></svg><b>${esc(L('الطلبات والمساعدة', 'Orders & help'))}</b><small dir="ltr">${esc(r.email)}</small></a>`,
    `<a class="help-contact" href="${esc(CONFIG.socials.instagram)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-instagram"/></svg><b>Instagram</b><small>${esc(L('رسالة خاصة', 'Direct message'))}</small></a>`,
    `<a class="help-contact" href="${esc(CONFIG.socials.tiktok)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-tiktok"/></svg><b>TikTok</b><small>${esc(L('رسالة خاصة', 'Direct message'))}</small></a>`,
    `<a class="help-contact" href="track.html"><svg aria-hidden="true"><use href="#i-live"/></svg><b>${esc(L('تتبّع طلبك', 'Track your order'))}</b><small>${esc(L('رقم الطلب + الجوال', 'Order no. + mobile'))}</small></a>`,
  ].filter(Boolean);
  const inboxes = [
    ['i-megaphone', L('الرعايات والتعاون', 'Sponsorships & collabs'), L('رعاية فعالية، تعاون، أو صحافة', 'Events, collabs or press'), CONFIG.emails.sponsor],
    ['i-briefcase', L('الوظائف', 'Jobs'), L('تبي تنضم لفريق زوووط؟', 'Want to join the ZOOOT team?'), CONFIG.emails.hr],
  ];
  return `<div class="help-contacts">${cards.join('')}</div>
    <h3 class="help-sub">${esc(L('غير الطلبات', 'Not about an order?'))}</h3>
    <div class="help-contacts">${inboxes
      .map(([icon, title, note, mail]) => `<a class="help-contact" href="mailto:${esc(mail)}"><svg aria-hidden="true"><use href="#${icon}"/></svg><b>${esc(title)}</b><small>${esc(note)}</small><small dir="ltr">${esc(mail)}</small></a>`)
      .join('')}</div>${
    ids.length ? `<dl class="help-ids">${ids.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="num" dir="ltr">${esc(v)}</dd></div>`).join('')}</dl>` : ''
  }`;
}

function render() {
  const list = sections();
  $('[data-help-nav]').innerHTML = `<div class="help-nav-inner">${list
    .map((s) => `<a href="#${s.id}" data-help-link="${s.id}"><svg aria-hidden="true"><use href="#${s.icon}"/></svg><span>${esc(s.title)}</span></a>`)
    .join('')}</div>`;
  const updated = new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(UPDATED));
  $('[data-help]').innerHTML =
    list
      .map(
        (s) => `<section class="help-sec" id="${s.id}" aria-labelledby="h-${s.id}">
      <header class="help-sec-head"><span class="help-ic"><svg aria-hidden="true"><use href="#${s.icon}"/></svg></span><h2 class="h2" id="h-${s.id}">${esc(s.title)}</h2></header>
      ${s.intro ? `<p class="help-intro">${esc(s.intro)}</p>` : ''}
      ${(s.blocks || []).map(([h, body]) => `<div class="help-block"><h3>${esc(h)}</h3>${body.map(para).join('')}</div>`).join('')}
      ${s.faq ? `<div class="help-faq">${s.faq.map(([q, a]) => `<details><summary><span>${esc(q)}</span><svg aria-hidden="true"><use href="#i-plus"/></svg></summary><p>${esc(a)}</p></details>`).join('')}</div>` : ''}
      ${s.contact ? contactHTML() : ''}
    </section>`,
      )
      .join('') + `<p class="help-updated">${esc(L('آخر تحديث', 'Last updated'))}: ${esc(updated)}</p>`;
  markCurrent();
}

/** Highlight the section in view in the sticky chip row. */
let io = null;
function markCurrent() {
  io?.disconnect();
  io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        $$('[data-help-link]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.helpLink === e.target.id));
        const on = $(`[data-help-link="${e.target.id}"]`);
        on?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    },
    { rootMargin: '-35% 0px -60% 0px' },
  );
  $$('.help-sec').forEach((s) => io.observe(s));
}

boot({
  setup() {
    render();
    window.addEventListener('langchange', render);
    window.addEventListener('catalog:change', render);
    $('[data-help-nav]').addEventListener('click', (e) => {
      const a = e.target.closest('[data-help-link]');
      if (!a) return;
      e.preventDefault();
      const target = document.getElementById(a.dataset.helpLink);
      history.replaceState(null, '', `#${a.dataset.helpLink}`);
      if (lenis) lenis.scrollTo(target, { offset: -130 });
      else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    // Open the FAQ answer a link points at (help.html#faq) — and keep one open at a time.
    $('[data-help]').addEventListener('toggle', (e) => {
      if (e.target.open) $$('.help-faq details[open]').forEach((d) => d !== e.target && (d.open = false));
    }, true);
  },
});
