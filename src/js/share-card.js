/**
 * Pictures made from a product photo in the browser: scaled copies, and the 1200×630 card apps show when a product
 * link is shared (the photo as a sticker on a pop burst with the زوووط logo). Used by the dashboard when a photo is
 * uploaded (src/admin/photo.js) and by scripts/make-small.mjs for the built-in products.
 */
import sprite from '../../partials/sprite-logo.html?raw';

const load = (src) =>
  new Promise((ok, no) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => ok(im);
    im.onerror = () => no(new Error('image_failed'));
    im.src = src;
  });
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** A copy at most `width` px wide and `maxHeight` px tall (never enlarged). */
export async function scaled(src, width, maxHeight = Infinity) {
  const im = await load(src);
  const k = Math.min(1, width / im.naturalWidth, maxHeight / im.naturalHeight);
  const c = canvas(Math.max(1, Math.round(im.naturalWidth * k)), Math.max(1, Math.round(im.naturalHeight * k)));
  const g = c.getContext('2d');
  g.fillStyle = '#F4ECE0'; // see-through PNGs get the shop's cream instead of black
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, c.width, c.height);
  return c;
}

/** The logo from the sprite as an image, in the pop colours. */
async function logo() {
  const doc = new DOMParser().parseFromString(sprite, 'text/html');
  const box = doc.querySelector('#zooot-logo').getAttribute('viewBox');
  const [, , w, h] = box.split(/[\s,]+/).map(Number);
  const defs = new XMLSerializer().serializeToString(doc.querySelector('svg'));
  const vars = '--zl-fill:#FFD21F;--zl-edge:#FFFFFF;--zl-shadow:#E5197F';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="${vars}">${defs}<use href="#zooot-logo" width="${w}" height="${h}"/></svg>`;
  return load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

export async function shareCard(src) {
  const [im, mark] = await Promise.all([load(src), logo()]);
  const [W, H] = [1200, 630];
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.fillStyle = '#1F4BFF';
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgb(255 255 255 / 0.14)';
  for (let y = 0; y < H / 26 + 1; y++) for (let x = 0; x < W / 26 + 1; x++) g.beginPath(), g.arc(x * 26 + (y % 2) * 13, y * 26, 4.5, 0, 7), g.fill();
  // Burst behind the photo
  const [cx, cy] = [860, 320];
  g.beginPath();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = i % 2 ? 300 : 400;
    g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
  g.fillStyle = '#FFD21F';
  g.fill();
  // The photo, whole, as a tilted sticker
  const k = Math.min(470 / im.naturalWidth, 540 / im.naturalHeight);
  const [w, h] = [im.naturalWidth * k, im.naturalHeight * k];
  g.save();
  g.translate(cx, cy);
  g.rotate(0.05);
  g.fillStyle = '#0D0D0D';
  g.beginPath();
  g.roundRect(-w / 2 - 6, -h / 2 - 2, w + 30, h + 30, 26);
  g.fill();
  g.fillStyle = '#FFFFFF';
  g.beginPath();
  g.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 26);
  g.fill();
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 16);
  g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, -w / 2, -h / 2, w, h);
  g.restore();
  // Logo on the other side
  const lw = 430;
  const lh = (lw * mark.naturalHeight) / mark.naturalWidth;
  g.save();
  g.translate(290, H / 2);
  g.rotate(-0.07);
  g.drawImage(mark, -lw / 2, -lh / 2, lw, lh);
  g.restore();
  return c;
}
