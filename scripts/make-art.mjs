/**
 * Renders the drawn pictures (src/js/components/art.js) into public/: img/, the share picture og-image.jpg
 * and the email thumbnails email/p/*.jpg.
 *   node scripts/make-art.mjs            → every picture
 *   node scripts/make-art.mjs set-01     → only files whose path contains "set-01"
 * Needs Playwright's Chromium (already on the dev machine / CI image).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createRequire } from 'node:module';

// Playwright is installed globally on the build machine (not a project dependency).
const { chromium } = createRequire(import.meta.url)('playwright');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv.slice(2);
const SCALE = 1.5; // product pictures: 800×1000 drawing → 1200×1500 pixels

const server = await createServer({ root, logLevel: 'error', server: { port: 5301 }, configFile: false });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1700, height: 1700 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(`${base}scripts/art/render.html`);
  await page.waitForFunction(() => window.ART_READY, null, { timeout: 60000 });
  const jobs = (await page.evaluate(() => window.ART.list())).filter((j) => !only.length || only.some((o) => j.file.includes(o)));
  for (const j of jobs) {
    const w = j.file.startsWith('img/products/') ? Math.round(j.w * SCALE) : j.w;
    const h = j.file.startsWith('img/products/') ? Math.round(j.h * SCALE) : j.h;
    await page.evaluate(([f, ww, hh]) => window.ART.show(f, ww, hh), [j.file, w, h]);
    const png = await page.locator('#stage > svg').screenshot({ omitBackground: j.alpha, type: 'png' });
    const jpeg = j.file.endsWith('.jpg');
    const url = await page.evaluate(([b64, q, t]) => window.ART.toWebp(b64, q, t), [png.toString('base64'), jpeg ? 0.88 : j.alpha ? 0.9 : 0.86, jpeg ? 'image/jpeg' : 'image/webp']);
    const out = resolve(root, 'public', j.file);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${j.file}  ${w}×${h}`);
  }
} finally {
  await browser.close();
  await server.close();
}
