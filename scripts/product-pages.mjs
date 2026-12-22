/**
 * Vite plugin: what the build knows about the products on sale.
 *  - `virtual:zooot-build` → { catalog, pages }: a copy of the live list, so a first visit shows today's products right
 *    away (core/store.js), and which products have a page of their own (core/links.js).
 *  - dist/product-<id>.html: product.html with that product's name, picture and description in the share tags
 *    (WhatsApp, X… don't run the page's code), plus sitemap.xml and catalog.txt (see .github/workflows/refresh.yml).
 * In `vite dev` and in demo builds the list is empty and links use product.html?id=….
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SITE_URL } from '../src/js/backend/config.js';
import { SEED_ROWS } from '../src/js/data.js';
import { fetchCatalog, fingerprint, soldOutRow } from './catalog.mjs';

const ID = 'virtual:zooot-build';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const say = (v, lang) => v?.[lang] || v?.ar || v?.en || '';

/** The 1200×630 share card of a product, or null for the shop's general one. */
function shareImage(row, pub) {
  const first = row.images?.[0] || '';
  if (/^https:.+-l\.jpg$/.test(first)) return first.replace(/-l\.jpg$/, '-o.jpg');
  const own = SEED_ROWS.find((s) => s.id === row.id);
  return own && own.images[0] === first && existsSync(resolve(pub, 'og', `${row.id}.jpg`)) ? `${SITE_URL}/og/${row.id}.jpg` : null;
}

function productHtml(html, row, { settings, pub }) {
  const url = `${SITE_URL}/product-${row.id}.html`;
  const title = `${say(row.name, 'ar')} — زوووط ZOOOT`;
  const text = [say(row.description, 'ar') || say(row.sub, 'ar'), `${Number(row.price)} ر.س`].filter(Boolean).join(' · ').slice(0, 200);
  const image = shareImage(row, pub);
  const meta = (key, value) => (out = out.replace(new RegExp(`(<meta (?:property|name)="${key}" content=")[^"]*`), (_, head) => head + esc(value)));
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  meta('description', text);
  meta('og:title', title);
  meta('og:description', text);
  if (image) {
    meta('og:image', image);
    meta('twitter:image', image);
  }
  // Google's product card only once the shop really sells (dashboard → Settings → demo notice off).
  const ld = settings.demo_notice === false && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: say(row.name, 'ar'),
    sku: row.id,
    brand: { '@type': 'Brand', name: 'ZOOOT' },
    description: say(row.description, 'ar') || say(row.sub, 'ar'),
    image: (row.images || []).map((src) => (/^https?:/.test(src) ? src : `${SITE_URL}/${src}`)),
    offers: { '@type': 'Offer', url, price: Number(row.price), priceCurrency: 'SAR', availability: `https://schema.org/${soldOutRow(row) ? 'OutOfStock' : 'InStock'}` },
  };
  return out
    .replace('</head>', () => `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">\n${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>`)
    .replace('<body data-page="product"', () => `<body data-page="product" data-pid="${esc(row.id)}"`);
}

export function productPages() {
  let config;
  let data = null; // { rows, settings, at }
  return {
    name: 'zooot-product-pages',
    async configResolved(c) {
      config = c;
      if (c.command !== 'build' || process.env.VITE_DEMO === '1') return;
      try {
        data = await fetchCatalog();
        data.rows = data.rows.filter((r) => /^[a-z0-9][a-z0-9-]*$/i.test(r.id));
        c.logger.info(`products from the database: ${data.rows.length}`);
      } catch (e) {
        // Never block a deploy on this: visitors still load the live list themselves.
        c.logger.warn(`could not read the products (${e.message}): building the share pages from src/js/data.js`);
        data = { rows: SEED_ROWS, settings: {}, at: 0 };
      }
    },
    resolveId: (id) => (id === ID ? `\0${ID}` : null),
    load(id) {
      if (id !== `\0${ID}`) return null;
      return `export const catalog = ${JSON.stringify(data?.at ? data : null)};\nexport const pages = ${JSON.stringify(data ? data.rows.map((r) => r.id) : [])};`;
    },
    // After every file is written: Vite has put the final script/style links in product.html by now.
    closeBundle() {
      if (config.command !== 'build' || !data) return;
      const dist = resolve(config.root, config.build.outDir);
      const html = readFileSync(resolve(dist, 'product.html'), 'utf8');
      for (const row of data.rows) writeFileSync(resolve(dist, `product-${row.id}.html`), productHtml(html, row, { settings: data.settings, pub: config.publicDir }));
      const urls = ['', 'shop.html', 'story.html', 'help.html', ...data.rows.map((r) => `product-${r.id}.html`)];
      writeFileSync(
        resolve(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}/${u}</loc></url>`).join('\n')}\n</urlset>\n`,
      );
      if (data.at) writeFileSync(resolve(dist, 'catalog.txt'), fingerprint(data));
    },
  };
}
