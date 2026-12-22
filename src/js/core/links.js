/** Product links and picture sizes. */
import { pages } from 'virtual:zooot-build';

const BUILT = new Set(pages);

/**
 * Every product known when the site was built has a page of its own (product-<id>.html), so a shared link shows that
 * product's name and picture. One added in the dashboard since then opens in the general page until the next build.
 */
export const productUrl = (p) => {
  const id = typeof p === 'string' ? p : p.id;
  return BUILT.has(id) ? `product-${id}.html` : `product.html?id=${encodeURIComponent(id)}`;
};

/** The product this page is about. */
export const pageProductId = () => document.body.dataset.pid || new URLSearchParams(location.search).get('id') || '';

/**
 * The 640 px version of a product picture, or '' when there is none:
 *   img/products/hoodie-01.webp → …-640.webp (scripts/make-small.mjs), prints → …-800.webp,
 *   dashboard uploads …-l.jpg → …-s.jpg (src/admin/photo.js).
 */
export const smallPic = (src) =>
  /^img\/products\/(?!set-).+\.webp$/.test(src)
    ? src.replace(/\.webp$/, '-640.webp')
    : /^img\/statements\/art-s\d\d\.webp$/.test(src)
      ? src.replace(/\.webp$/, '-800.webp')
      : /^https:.+-l\.jpg$/.test(src)
        ? src.replace(/-l\.jpg$/, '-s.jpg')
        : '';

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
/** src + srcset + sizes attributes for a product picture shown at `sizes` CSS width. */
export const picAttrs = (src, sizes) => {
  const small = smallPic(src);
  return `src="${attr(src)}"${small ? ` srcset="${attr(small)} 640w, ${attr(src)} 1200w" sizes="${attr(sizes)}"` : ''}`;
};
