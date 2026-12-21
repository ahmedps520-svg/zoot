// Page used by scripts/make-art.mjs (served by Vite) to draw each product picture.
import '@fontsource/lalezar/400.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource-variable/kufam/wght.css';
import sprite from '../../partials/sprite-logo.html?raw';
import { campaignScenes, emailScenes, fabricScenes, productScenes, statementScenes } from '../../src/js/components/art.js';

document.getElementById('sprite').innerHTML = sprite;
const jobs = [...productScenes(), ...statementScenes(), ...fabricScenes(), ...campaignScenes(), ...emailScenes()];

window.ART = {
  list: () => jobs.map(({ file, w = 800, h = 1000, alpha = false }) => ({ file, w, h, alpha })),
  // Draws one picture into #stage at w × h CSS pixels.
  async show(file, outW, outH) {
    const job = jobs.find((j) => j.file === file);
    const stage = document.getElementById('stage');
    stage.innerHTML = job.svg;
    const svg = stage.querySelector('svg');
    // Photos placed in a drawing (email thumbnails) must be loaded before the screenshot.
    await Promise.all(
      [...svg.querySelectorAll('image')].map((im) => {
        const pic = new Image();
        pic.src = im.getAttribute('href');
        return pic.decode().catch(() => {});
      }),
    );
    svg.setAttribute('width', outW);
    svg.setAttribute('height', outH);
    await document.fonts.ready;
  },
  // PNG (base64) from the screenshot → WebP (or JPEG, for emails and link previews) data URL.
  async toWebp(pngB64, quality = 0.86, type = 'image/webp') {
    const img = new Image();
    img.src = `data:image/png;base64,${pngB64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL(type, quality);
  },
};

await Promise.all([document.fonts.load('80px Lalezar', 'زوووط'), document.fonts.load('30px "Archivo Black"', 'ON')]);
window.ART_READY = true;
