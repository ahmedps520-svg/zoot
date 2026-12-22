/**
 * 640 px versions of the product pictures (…-640.webp next to each img/products/**.webp), used by srcset on phones.
 * Run after adding or redrawing a product picture:  node scripts/make-small.mjs
 * Also makes a few other small versions, and the share cards public/og/<id>.jpg of the built-in products (src/js/share-card.js).
 * Needs Playwright's Chromium (already on the dev machine).
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { SEED_ROWS } from '../src/js/data.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..');
const pub = (p) => resolve(root, 'public', p);
const write = (p, dataUrl) => writeFile(pub(p), Buffer.from(dataUrl.split(',')[1], 'base64'));

const server = await createServer({ root, logLevel: 'error', server: { port: 5302 }, configFile: false, optimizeDeps: { noDiscovery: true } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${server.resolvedUrls.local[0]}scripts/art/render.html`);
  for (const dir of ['img/products', 'img/products/photos']) {
    for (const f of (await readdir(pub(dir))).filter((n) => /\.webp$/.test(n) && !/-640\.webp$|^set-/.test(n))) {
      const url = await page.evaluate(async (src) => {
        const { scaled } = await import('/src/js/share-card.js');
        return (await scaled(src, 640)).toDataURL('image/webp', 0.82);
      }, `/${dir}/${f}`);
      await write(`${dir}/${f.replace('.webp', '-640.webp')}`, url);
    }
  }
  // The big pictures of the home and story pages, and the souq fabrics as the little round swatches on the product page.
  const extra = ['iconic', 'lineup'].map((n) => [`img/campaign/${n}.webp`, `img/campaign/${n}-800.webp`, 800]);
  for (const f of (await readdir(pub('img/fabrics'))).filter((n) => /\.webp$/.test(n) && !/-sm\.webp$/.test(n))) extra.push([`img/fabrics/${f}`, `img/fabrics/${f.replace('.webp', '-sm.webp')}`, 200]);
  for (const [from, to, w] of extra) {
    const url = await page.evaluate(async ([src, width]) => (await (await import('/src/js/share-card.js')).scaled(src, width)).toDataURL('image/webp', 0.82), [`/${from}`, w]);
    await write(to, url);
  }
  await mkdir(pub('og'), { recursive: true });
  for (const p of SEED_ROWS) {
    const url = await page.evaluate(async (src) => {
      const { shareCard } = await import('/src/js/share-card.js');
      return (await shareCard(src)).toDataURL('image/jpeg', 0.86);
    }, `/${p.images[0]}`);
    await write(`og/${p.id}.jpg`, url);
  }
} finally {
  await browser.close();
  await server.close();
}
