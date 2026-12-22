/**
 * ZOOOT — DROP 001 catalogue.
 * The designs and wording come from "ZOOOT Issue 01 — The Loud Launch" (pp. 45–64).
 * What the shop sells (pieces, names, prices, photos, sizes) comes from the dashboard: core/store.js replaces the
 * built-in rows below. CONFIG.prices is only the starting price of those rows.
 */
export const CONFIG = {
  currency: { ar: 'ر.س', en: 'SAR' },
  prices: { hoodie: 289, sirwal: 229, set: 479 },
  sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  // Fallback only — the owner dashboard (Settings) overrides it once set.
  whatsapp: '', // international format without "+", e.g. '9665XXXXXXXX'
  // Shop inboxes. "support" is also the fallback when dashboard Settings has no customer contact email.
  emails: {
    support: 'support@zooot.shop', // orders, exchanges, privacy requests
    sponsor: 'sponsor@zooot.shop', // sponsorships, collabs, press
    hr: 'hr@zooot.shop', // jobs
  },
  socials: {
    instagram: 'https://www.instagram.com/',
    tiktok: 'https://www.tiktok.com/',
  },
};

export const PALETTE = [
  { id: 'yellow', hex: '#FFD21F', ar: 'الأصفر الصاخب', en: 'Loud Yellow', use: { ar: 'العناوين والشعار', en: 'Headlines & logo' } },
  { id: 'blue', hex: '#1F4BFF', ar: 'الأزرق الكهربائي', en: 'Electric Blue', use: { ar: 'الخلفيات والحدود', en: 'Backgrounds & borders' } },
  { id: 'magenta', hex: '#E5197F', ar: 'الماجنتا', en: 'Magenta', use: { ar: 'الظلال والعناصر', en: 'Shadows & elements' } },
  { id: 'black', hex: '#0D0D0D', ar: 'الأسود', en: 'Black', use: { ar: 'الهودي والصفحات الداكنة', en: 'Hoodies & dark pages' } },
  { id: 'orange', hex: '#F26B21', ar: 'البرتقالي', en: 'Orange', use: { ar: 'الإصدارات الخاصة', en: 'Special editions' } },
  { id: 'purple', hex: '#4B1E8C', ar: 'البنفسجي', en: 'Purple', use: { ar: 'مجموعات الريترو', en: 'Retro collections' } },
  { id: 'gold', hex: '#C9A04A', ar: 'الذهبي', en: 'Gold', use: { ar: 'صفحات الفخامة', en: 'Luxury pages' } },
];

/** Iconic-back colourways of the big «زوووط» on the sirwal (p.51). */
export const COLORWAYS = [
  { id: 'souq-pop', ar: 'سوق بوب', en: 'Souq Pop', fill: '#FFD21F', edge: '#1F4BFF', shadow: '#E5197F', note: { ar: 'أصفر · حد أزرق · ظل ماجنتا', en: 'Yellow · blue edge · magenta shadow' }, fabric: 'souq-woven', img: 'img/products/sirwal-souq-pop.webp', detail: 'img/products/sirwal-souq-pop-b.webp' },
  { id: 'late-night', ar: 'آخر الليل', en: 'Late Night', fill: '#8FC3FF', edge: '#1F4BFF', shadow: '#0F1B4D', note: { ar: 'أزرق فاتح · حد أزرق', en: 'Light blue · blue edge' }, fabric: 'kilim-black-blue', img: 'img/products/sirwal-late-night.webp', detail: 'img/products/sirwal-late-night-b.webp' },
  { id: 'neon-heritage', ar: 'تراث نيون', en: 'Neon Heritage', fill: '#FFD21F', edge: '#4B1E8C', shadow: '#E5197F', note: { ar: 'أصفر · حد بنفسجي · ظل ماجنتا', en: 'Yellow · purple edge · magenta shadow' }, fabric: 'multi-stripe', img: 'img/products/sirwal-neon-heritage.webp', detail: 'img/products/sirwal-neon-heritage-b.webp' },
  { id: 'desert-cloud', ar: 'سحابة الصحراء', en: 'Desert Cloud', fill: '#B9582B', edge: '#2A1810', shadow: '#4A2E1E', note: { ar: 'بني محمر · ظل بني داكن', en: 'Rust brown · dark brown shadow' }, fabric: 'bezli', img: 'img/products/photos/sirwal-desert-cloud.webp', detail: 'img/products/photos/sirwal-desert-cloud-b.webp', photo: true },
  { id: 'full-stop', ar: 'زوووط.', en: 'Full Stop', fill: '#E02B2B', edge: '#FFFFFF', shadow: '#151515', note: { ar: 'أحمر على قاعدة بيضاء', en: 'Red on a white base' }, fabric: 'tartan', img: 'img/products/photos/sirwal-full-stop.webp', detail: 'img/products/photos/sirwal-full-stop-b.webp', photo: true },
  { id: 'earth-black', ar: 'أسود ترابي', en: 'Earth Black', fill: '#FFFFFF', edge: '#151515', shadow: '#8A8A8A', note: { ar: 'أبيض · ظل رمادي', en: 'White · grey shadow' }, fabric: 'kilim-kahli', img: 'img/products/photos/sirwal-earth-black.webp', detail: 'img/products/photos/sirwal-earth-black-b.webp', photo: true },
];

/** Souq fabric families (p.54). */
export const FABRICS = [
  { id: 'souq-woven', ar: 'كليم السوق', en: 'Souq Kilim', img: 'img/fabrics/souq-woven.webp', colors: ['#E8DCC4', '#C9A04A', '#8B1A2B', '#1E2A4A'], size: 120, note: { ar: 'منسوج · ألوان السوق', en: 'Woven · souq colours' } },
  { id: 'kilim-ref', ar: 'كليم الماس', en: 'Diamond Kilim', img: 'img/fabrics/kilim-ref.webp', colors: ['#F2EBDF', '#C9A04A', '#C9302C', '#1E2A4A'], size: 64, note: { ar: 'مرجع النقشة · رسم فني', en: 'Pattern reference · artwork' } },
  { id: 'kilim-kahli', ar: 'كليم كحلي', en: 'Navy Kilim', img: 'img/fabrics/kilim-kahli.webp', colors: ['#E8DCC4', '#D9A42A', '#C9302C', '#16213D'], size: 90 },
  { id: 'multi-stripe', ar: 'مخطط متعدد الألوان', en: 'Multi Stripe', img: 'img/fabrics/multi-stripe.webp', colors: ['#FFD21F', '#2FB5A6', '#E5197F', '#2A1438'], size: 90 },
  { id: 'bezli', ar: 'بيزلي', en: 'Paisley Dot', img: 'img/fabrics/bezli.webp', colors: ['#F2EBDF', '#C9A04A', '#C9302C', '#3D5A80'], size: 80 },
  { id: 'kilim-black-blue', ar: 'كليم أسود/أزرق', en: 'Black/Blue Kilim', img: 'img/fabrics/kilim-black-blue.webp', colors: ['#D9DCE3', '#5E6B8F', '#3366FF', '#151A2E'], size: 90 },
  { id: 'kilim-turquoise', ar: 'كليم تركوازي', en: 'Turquoise Kilim', img: 'img/fabrics/kilim-turquoise.webp', colors: ['#E8DCC4', '#D9A42A', '#B5472A', '#155E63'], size: 90 },
  { id: 'tartan', ar: 'كاروهات', en: 'Tartan', img: 'img/fabrics/tartan.webp', colors: ['#F2EBDF', '#D9A42A', '#C9302C', '#1E1A16'], size: 90 },
];

/** Statement collection S01–S06 (pp.45–47). */
/** Statement hoodies the owner has a real product photo of (img/products/photos/hoodie-NN.webp). */
const PHOTO_HOODIES = ['S06'];

export const STATEMENTS = [
  {
    id: 'S01', n: '01', ar: 'تاج الكوميكس', en: 'Comic Crown', mood: { ar: 'ملك الشارع', en: 'Street royalty' },
    quote: { ar: 'امسك شروالك مزبوووط', en: 'Hold your sirwal just right' },
    method: 'Screen', methodColor: '#1F4BFF',
    spec: { ar: 'شاشة 5 ألوان + أساس أبيض', en: '5-colour screen + white base' },
    colors: ['#22D3EE', '#E5197F', '#1F4BFF', '#FFD21F'],
  },
  {
    id: 'S02', n: '02', ar: 'سرعة', en: 'Speed Stretch', mood: { ar: 'مستعجل', en: 'In a rush' },
    quote: { ar: 'لا تشدّها.. زوووطها', en: "Don't stress it.. ZOOOT it" },
    method: 'Screen', methodColor: '#1F4BFF',
    spec: { ar: 'شاشة 4 ألوان + أساس أبيض', en: '4-colour screen + white base' },
    colors: ['#22D3EE', '#0D0D0D', '#E5197F', '#FFD21F'],
  },
  {
    id: 'S03', n: '03', ar: 'زر التشغيل', en: 'Mode Switch', mood: { ar: 'جاهز', en: 'Switched on' },
    quote: { ar: 'على وضع زوووط', en: 'On ZOOOT mode' },
    method: 'Screen + Neon', methodColor: '#2E9E4F',
    spec: { ar: 'شاشة 5 ألوان + حبر نيون للمؤشر (اختياري)', en: '5-colour screen + neon ink indicator (optional)' },
    colors: ['#B8F23A', '#1F4BFF', '#0D0D0D', '#FFD21F'],
  },
  {
    id: 'S04', n: '04', ar: 'عدّاد المزاج', en: 'Mood Meter', mood: { ar: 'رايق', en: 'Easy going' },
    quote: { ar: 'المزاج زوووط', en: 'Mood: ZOOOT' },
    method: 'DTF', methodColor: '#E5197F',
    spec: { ar: 'DTF — ألوان كثيرة وتدرجات دقيقة', en: 'DTF — many colours & fine gradients' },
    colors: ['#6E2BD9', '#F26B21', '#E5197F', '#FFD21F', '#22D3EE', '#1F4BFF'],
  },
  {
    id: 'S05', n: '05', ar: 'فقاعة الكلام', en: 'Speech Bubble', mood: { ar: 'سوالف', en: 'Chatty' },
    quote: { ar: 'شروالك يحكي عنك', en: 'Your sirwal speaks for you' },
    method: 'Screen', methodColor: '#1F4BFF',
    spec: { ar: 'شاشة 5 ألوان + أساس أبيض', en: '5-colour screen + white base' },
    colors: ['#E5197F', '#FFD21F', '#0D0D0D', '#1F4BFF'],
  },
  {
    id: 'S06', n: '06', ar: 'الختم الذهبي', en: 'Gold Stamp', mood: { ar: 'واثق', en: 'Confident' },
    quote: { ar: 'مو أي شروال.. زوووط', en: 'Not just any sirwal.. ZOOOT' },
    method: 'DTF / Foil', methodColor: '#B08A2E',
    spec: { ar: 'DTF للتدرج، أو فويل ذهبي حراري + شاشة للأحمر', en: 'DTF for the gradient, or heat gold foil + red screen' },
    colors: ['#8B5E14', '#D4A52A', '#FFF1A8', '#E02B2B'],
  },
].map((s) => {
  const k = s.id.toLowerCase();
  return {
    ...s,
    art: `img/statements/art-${k}.webp`,
    cut: `img/statements/cut-${k}.webp`,
    // The owner's product photo where there is one (img/products/photos/), else the drawing.
    back: PHOTO_HOODIES.includes(s.id) ? `img/products/photos/hoodie-${s.n}.webp` : `img/products/hoodie-${s.n}.webp`,
    photo: PHOTO_HOODIES.includes(s.id),
  };
});

/** The 8 looks of DROP 001 (p.60) with their colour recipe (p.47). */
export const LOOKS = [
  { id: 'L01', n: '01', ar: 'سوق بوب', en: 'Souq Pop', hoodie: '#151515', print: ['#E5197F', '#1F4BFF', '#FFD21F'], sirwal: ['#E8DCC4', '#C9A04A', '#8B1A2B', '#1E2A4A'], fabric: 'souq-woven', colorway: 'souq-pop', statement: 'S01', fab: ['#E8DCC4', '#C9A04A', '#8B1A2B', '#1E2A4A'], imgs: ['img/products/set-01.webp', 'img/products/set-01-b.webp'] },
  { id: 'L02', n: '02', ar: 'آخر الليل', en: 'Late Night', hoodie: '#0E0E10', print: ['#0F1B4D', '#1F4BFF', '#A3C4FF'], sirwal: ['#D9DCE3', '#5E6B8F', '#3366FF', '#151A2E'], fabric: 'kilim-black-blue', colorway: 'late-night', statement: 'S05', fab: ['#D9DCE3', '#5E6B8F', '#3366FF', '#151A2E'], imgs: ['img/products/set-02.webp', 'img/products/set-02-b.webp'] },
  { id: 'L03', n: '03', ar: 'تراث نيون', en: 'Neon Heritage', hoodie: '#3E1F5C', print: ['#E5197F', '#4B1E8C', '#FFD21F'], sirwal: ['#FFD21F', '#2FB5A6', '#E5197F', '#2A1438'], fabric: 'multi-stripe', colorway: 'neon-heritage', statement: 'S04', fab: ['#FFD21F', '#2FB5A6', '#E5197F', '#2A1438'], imgs: ['img/products/set-03.webp', 'img/products/set-03-b.webp'] },
  { id: 'L04', n: '04', ar: 'غروب أحمر', en: 'Sunset Red', hoodie: '#7D1424', print: ['#2A1215', '#7D1424', '#FFD21F'], sirwal: ['#E8DCC4', '#D9A42A', '#C9302C', '#2A1215'], fabric: 'tartan', colorway: 'full-stop', statement: 'S06', fab: ['#E8DCC4', '#D9A42A', '#C9302C', '#2A1215'], imgs: ['img/products/set-04.webp', 'img/products/set-04-b.webp'] },
  { id: 'L05', n: '05', ar: 'نسمة البحر', en: 'Ocean Breeze', hoodie: '#A6CBF2', print: ['#13294B', '#1F4BFF', '#C5E0FF'], sirwal: ['#F2EBDF', '#E8DCC4', '#3389DD', '#163A66'], fabric: 'kilim-black-blue', colorway: 'late-night', statement: 'S03', fab: ['#F2EBDF', '#E8DCC4', '#3389DD', '#163A66'], imgs: ['img/products/set-05.webp', 'img/products/set-05-b.webp'] },
  { id: 'L06', n: '06', ar: 'زيتوني حضري', en: 'Urban Olive', hoodie: '#4D5A2A', print: ['#B5472A', '#2E2A1E', '#FFD21F'], sirwal: ['#E8DCC4', '#D9A42A', '#B5472A', '#2E2A1E'], fabric: 'kilim-turquoise', colorway: 'souq-pop', statement: 'S02', fab: ['#E8DCC4', '#D9A42A', '#B5472A', '#155E63'], imgs: ['img/products/set-06.webp', 'img/products/set-06-b.webp'] },
  { id: 'L07', n: '07', ar: 'سحابة الصحراء', en: 'Desert Sage', hoodie: '#E8DCC4', print: ['#3D2A1E', '#8B5A3C', '#B85C2A'], sirwal: ['#3D2A1E', '#8B5A3C', '#3D2A1E', '#E8DCC4'], fabric: 'bezli', colorway: 'desert-cloud', statement: 'S06', fab: ['#E8DCC4', '#8B5A3C', '#B85C2A', '#3D2A1E'], imgs: ['img/products/set-07.webp', 'img/products/set-07-b.webp'] },
  { id: 'L08', n: '08', ar: 'زوووط.', en: 'Full Stop', hoodie: '#EDE4D3', print: ['#111111', '#FFFFFF', '#E02B2B'], sirwal: ['#C9302C', '#111111', '#C9302C', '#F2EBDF'], fabric: 'tartan', colorway: 'full-stop', statement: 'S02', fab: ['#F2EBDF', '#111111', '#C9302C', '#111111'], imgs: ['img/products/set-08.webp', 'img/products/set-08-b.webp'] },
];

export const byId = (list, id) => list.find((x) => x.id === id);

/**
 * The shop's products live in the database and are managed in the owner dashboard (names, photos, prices, sizes,
 * order, visibility): core/store.js fills PRODUCTS from there on every visit. The 8 pieces below only seed a new
 * database and keep the shop standing if it can't be reached. They're listed in pairs: hoodie i goes with
 * sirwal i ("complete the look", related pieces, the home scroller), and so do the dashboard's in their order.
 */
const SEED_STATEMENTS = ['S01', 'S02', 'S05', 'S06'].map((id) => byId(STATEMENTS, id));
const SEED_COLORWAYS = ['souq-pop', 'full-stop', 'earth-black', 'desert-cloud'].map((id) => byId(COLORWAYS, id));

/** Same shape as the `products` table. */
export const SEED_ROWS = [
  ...SEED_STATEMENTS.map((s) => ({
    id: `hoodie-${s.n}`,
    type: 'hoodie',
    ref: s.id,
    name: { ar: `هودي «${s.quote.ar}»`, en: `“${s.quote.en}” Hoodie` },
    sub: { ar: `العبارة S${s.n} · ${s.ar}`, en: `Statement S${s.n} · ${s.en}` },
    price: CONFIG.prices.hoodie,
    images: [s.back, s.art],
    swatches: s.colors,
  })),
  ...SEED_COLORWAYS.map((c) => ({
    id: `sirwal-${c.id}`,
    type: 'sirwal',
    ref: c.id,
    name: { ar: `شروال زوووط · ${c.ar}`, en: `ZOOOT Sirwal · ${c.en}` },
    sub: { ar: c.note.ar, en: c.note.en },
    price: CONFIG.prices.sirwal,
    images: [c.img, c.detail],
    swatches: [c.fill, c.edge, c.shadow],
  })),
].map((p, i) => ({ ...p, description: null, compare_at_price: null, sizes: [...CONFIG.sizes], stock: null, out_of_stock: false, sort: (i + 1) * 10 }));

/** Shown for a product that has no photo yet. */
export const NO_PHOTO = 'img/products/no-photo.svg';

/** Database row → what the pages work with. */
export function toProduct(row) {
  const text = (v) => ({ ar: v?.ar || v?.en || '', en: v?.en || v?.ar || '' });
  const stock = row.stock || null;
  return {
    id: row.id,
    type: row.type,
    ref: row.ref || null,
    name: text(row.name),
    sub: text(row.sub),
    description: row.description?.ar || row.description?.en ? text(row.description) : null,
    price: Number(row.price),
    compareAt: row.compare_at_price ? Number(row.compare_at_price) : null,
    imgs: row.images?.length ? [...row.images] : [NO_PHOTO],
    swatches: [...(row.swatches || [])],
    sizes: [...(row.sizes || [])],
    stock,
    soldOut: Boolean(row.out_of_stock) || (stock ? Object.values(stock).every((v) => Number(v) <= 0) : false),
    rating: null,
    hidden: false,
  };
}

/** Everything on sale right now, in the dashboard's order. Always the same array: core/store.js updates it in place. */
export const PRODUCTS = SEED_ROWS.map(toProduct);
export const productById = (id) => PRODUCTS.find((p) => p.id === id);

/** The Issue 01 design behind a product (statement / colourway / look), or undefined for pieces added in the dashboard. */
export const designOf = (p) => (p?.ref ? byId({ hoodie: STATEMENTS, sirwal: COLORWAYS, set: LOOKS }[p.type] || [], p.ref) : undefined);
/** Statement hoodies / sirwal colourways that are on sale now. */
export const liveStatements = () => STATEMENTS.filter((s) => PRODUCTS.some((p) => p.type === 'hoodie' && p.ref === s.id));
export const liveColorways = () => COLORWAYS.filter((c) => PRODUCTS.some((p) => p.type === 'sirwal' && p.ref === c.id));
export const productOfDesign = (type, ref) => PRODUCTS.find((p) => p.type === type && p.ref === ref);
