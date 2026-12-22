/**
 * Product photos from the dashboard. Phone photos are several MB, so each one is turned into three JPEGs here:
 *   …-l.jpg  up to 1400 px, the product page      (this URL is what products.images stores)
 *   …-s.jpg  640 px, cards, bag, search, emails   (smallPic() in src/js/core/links.js)
 *   …-o.jpg  1200×630, the card WhatsApp/X show    (scripts/product-pages.mjs)
 */
import { scaled, shareCard } from '../js/share-card.js';
import { store } from './main.js';
import { L } from './ui.js';

const blobOf = (canvas, q) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('photo_failed'))), 'image/jpeg', q));

export async function uploadProductPhoto(file) {
  const api = store.api.productsApi;
  const src = URL.createObjectURL(file);
  try {
    let pics;
    try {
      if (store.mode === 'demo') return await api.uploadImage(file);
      pics = [
        ['o', await blobOf(await shareCard(src), 0.86)],
        ['s', await blobOf(await scaled(src, 640, 1000), 0.8)],
        ['l', await blobOf(await scaled(src, 1400, 2000), 0.84)],
      ];
    } catch (e) {
      if (e?.message === 'storage_full') throw e;
      throw new Error(L('ما قدرنا نفتح هالصورة. جرّب صورة JPG أو PNG.', 'We couldn’t open this picture. Try a JPG or PNG.'));
    }
    const base = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const urls = await Promise.all(pics.map(([k, blob]) => api.uploadImage(blob, `${base}-${k}.jpg`)));
    return urls[2];
  } finally {
    URL.revokeObjectURL(src);
  }
}
