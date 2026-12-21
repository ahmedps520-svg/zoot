/**
 * ZOOOT pop-art drawings, made entirely in code (no photos, no generated images):
 * the oversized hoodie, the sirwal, the six statement prints, the souq fabric
 * patterns and the comic "burst" scenes behind them.
 *
 * Used live (product page preview, option buttons) and by scripts/make-art.mjs,
 * which renders the product pictures in public/img/ from these same functions.
 * Every function returns an SVG string. Pages that draw the sirwal or the hoodie
 * mini-label must include the #zooot-logo sprite (partials/sprite-logo.html).
 */
import { byId, COLORWAYS, FABRICS, LOOKS, PRODUCTS, STATEMENTS } from '../data.js';

export const INK = '#0D0D0D';
const POP = { yellow: '#FFD21F', blue: '#1F4BFF', magenta: '#E5197F', cyan: '#22D3EE', orange: '#F26B21', purple: '#4B1E8C', lime: '#B8F23A', white: '#FFFFFF', cream: '#F2EBDF', red: '#E02B2B' };
const DISPLAY = "Lalezar, 'Kufam Variable', sans-serif";
const LATIN = "'Archivo Black', sans-serif";

let seq = 0;
const uid = (p) => `${p}${(++seq).toString(36)}`;
const r1 = (v) => Math.round(v * 10) / 10;

/* ------------------------------------------------------------- primitives */

/** Comic lettering: a fat edge, an offset shadow and the fill on top (like the logo). */
export function popText(str, { x = 200, y, size, fill, edge = INK, shadow = INK, outline = null, font = DISPLAY, rotate = 0, sx, sy, sw }) {
  const w = sw ?? size * 0.2;
  const dx = sx ?? size * 0.07;
  const dy = sy ?? size * 0.09;
  const base = `x="${x}" y="${y}" font-family="${font}" font-size="${size}" text-anchor="middle" stroke-linejoin="round" stroke-linecap="round"`;
  const tr = rotate ? ` transform="rotate(${rotate} ${x} ${y})"` : '';
  return `<g${tr}>${
    outline ? `<text ${base} fill="${outline}" stroke="${outline}" stroke-width="${r1(w * 2.1)}" transform="translate(${r1(dx)} ${r1(dy)})">${str}</text><text ${base} fill="${outline}" stroke="${outline}" stroke-width="${r1(w * 2.1)}">${str}</text>` : ''
  }<text ${base} fill="${shadow}" stroke="${shadow}" stroke-width="${r1(w)}" transform="translate(${r1(dx)} ${r1(dy)})">${str}</text><text ${base} fill="${edge}" stroke="${edge}" stroke-width="${r1(w)}">${str}</text><text ${base} fill="${fill}">${str}</text></g>`;
}

/** Round dots that shrink from the centre outwards — the comic halftone. */
export function halftone(cx, cy, r, color, { step = 12, max = 4.6, opacity = 1 } = {}) {
  let s = '';
  for (let y = cy - r, row = 0; y <= cy + r; y += step, row++) {
    for (let x = cx - r + (row % 2 ? step / 2 : 0); x <= cx + r; x += step) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1) s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(max * (1 - d) + 0.4)}"/>`;
    }
  }
  return `<g fill="${color}" opacity="${opacity}">${s}</g>`;
}

export function star(cx, cy, r, { points = 5, inner = 0.45, fill = POP.yellow, stroke = INK, sw = 3, rot = -90 } = {}) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 ? r * inner : r;
    const a = ((rot + (i * 180) / points) * Math.PI) / 180;
    pts.push(`${r1(cx + rr * Math.cos(a))},${r1(cy + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`;
}

const sparkle = (cx, cy, r, fill, sw = 2.5) => star(cx, cy, r, { points: 4, inner: 0.32, fill, sw, rot: -90 });
const dash = (x1, y1, x2, y2, color, w = 7) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

/** Comic explosion polygon. */
export function burst(cx, cy, r, { points = 16, inner = 0.74, fill = POP.yellow, stroke = INK, sw = 6, rot = -90, wobble = 0.08 } = {}) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const k = i % 2 ? inner : 1 - wobble * ((i * 7) % 3);
    const a = ((rot + (i * 180) / points) * Math.PI) / 180;
    pts.push(`${r1(cx + r * k * Math.cos(a))},${r1(cy + r * k * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`;
}

/** White sticker edge + hard offset ink shadow, for garments on a poster. */
function stickerFilter(id, { edge = 7, dx = 12, dy = 14, color = '#FFFFFF' } = {}) {
  return `<filter id="${id}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feMorphology in="SourceAlpha" operator="dilate" radius="${edge}" result="grow"/>
    <feFlood flood-color="${color}"/><feComposite in2="grow" operator="in" result="edge"/>
    <feMorphology in="SourceAlpha" operator="dilate" radius="${edge + 3}" result="grow2"/>
    <feOffset in="grow2" dx="${dx}" dy="${dy}" result="off"/><feFlood flood-color="${INK}"/><feComposite in2="off" operator="in" result="shadow"/>
    <feFlood flood-color="${INK}"/><feComposite in2="grow2" operator="in" result="rim"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="rim"/><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`;
}

/** Hard offset ink shadow + sticker outline, as an SVG filter. */
function popFilter(id, { dx = 10, dy = 12, outline = 0, color = INK } = {}) {
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    ${outline ? `<feMorphology in="SourceAlpha" operator="dilate" radius="${outline}" result="grow"/>` : ''}
    <feOffset in="${outline ? 'grow' : 'SourceAlpha'}" dx="${dx}" dy="${dy}" result="off"/>
    <feFlood flood-color="${color}"/><feComposite in2="off" operator="in" result="shadow"/>
    ${outline ? `<feFlood flood-color="${color}"/><feComposite in2="grow" operator="in" result="edge"/>` : ''}
    <feMerge><feMergeNode in="shadow"/>${outline ? '<feMergeNode in="edge"/>' : ''}<feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`;
}

export function luminance(hex) {
  const v = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* ------------------------------------------------------- statement prints */
/* Each print lives in a 400 × 300 box. */

const PRINTS = {
  S01(id) {
    return `${halftone(200, 160, 150, POP.magenta, { step: 13, max: 4.4, opacity: 0.9 })}
      ${dash(44, 128, 74, 112, POP.yellow)}${dash(326, 262, 362, 256, POP.cyan)}${dash(52, 270, 80, 274, POP.magenta)}
      ${popText('امسك', { y: 98, size: 74, fill: POP.white, edge: POP.blue, shadow: POP.magenta, outline: INK })}
      ${popText('شروالك', { y: 178, size: 80, fill: POP.yellow, edge: POP.magenta, shadow: POP.blue, outline: INK, rotate: -3 })}
      ${popText('مزبوووط', { y: 262, size: 80, fill: POP.yellow, edge: POP.blue, shadow: POP.magenta, outline: INK, rotate: -3 })}
      <g transform="translate(290 34) rotate(16)"><path d="M-30 14L-34 -16L-14 0L0 -22L14 0L34 -16L30 14Z" fill="${POP.yellow}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="-34" cy="-18" r="5" fill="${POP.yellow}" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="-24" r="5" fill="${POP.yellow}" stroke="${INK}" stroke-width="3"/><circle cx="34" cy="-18" r="5" fill="${POP.yellow}" stroke="${INK}" stroke-width="3"/></g>
      ${sparkle(70, 168, 16, POP.cyan)}${sparkle(344, 196, 12, POP.magenta)}${sparkle(330, 92, 9, POP.white)}`;
  },
  S02() {
    const lines = [
      [16, 150, 74, POP.cyan], [34, 176, 82, POP.yellow], [10, 202, 60, POP.white], [30, 228, 76, POP.magenta],
      [326, 140, 384, POP.yellow], [338, 168, 392, POP.cyan], [318, 236, 376, POP.white],
    ];
    return `${lines.map(([a, y, b, c]) => dash(a, y, b, y, c, 8)).join('')}
      <g transform="rotate(-5 200 70)"><rect x="104" y="34" width="192" height="64" rx="6" fill="${INK}" transform="translate(7 8)"/><rect x="104" y="34" width="192" height="64" rx="6" fill="${POP.yellow}" stroke="${INK}" stroke-width="6"/>
      <text x="200" y="82" font-family="${DISPLAY}" font-size="44" text-anchor="middle" fill="${INK}">لا تشدّها..</text></g>
      ${popText('زوووطها', { y: 214, size: 112, fill: POP.magenta, edge: POP.white, shadow: POP.blue, outline: INK, rotate: -4 })}
      <path d="M346 70L322 112L340 112L326 150L364 100L344 100L358 70Z" fill="${POP.yellow}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      ${dash(120, 274, 190, 270, POP.yellow, 8)}${dash(214, 268, 262, 266, POP.cyan, 8)}`;
  },
  S03() {
    return `${popText('على وضع', { y: 70, size: 58, fill: POP.white, edge: POP.blue, shadow: INK, outline: INK })}
      <rect x="62" y="106" width="276" height="112" rx="56" fill="${POP.blue}" transform="translate(9 11)"/>
      <rect x="62" y="106" width="276" height="112" rx="56" fill="${POP.yellow}" stroke="${INK}" stroke-width="8"/>
      <path d="M100 124Q140 116 300 124" stroke="#FFF6C7" stroke-width="7" stroke-linecap="round" fill="none"/>
      <circle cx="120" cy="162" r="40" fill="#E4E4E4" stroke="${INK}" stroke-width="7"/>
      <path d="M106 150A19 19 0 1 0 134 150" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><line x1="120" y1="140" x2="120" y2="162" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      <text x="240" y="190" font-family="${DISPLAY}" font-size="76" text-anchor="middle" fill="${INK}">زوووط</text>
      <circle cx="176" cy="262" r="7" fill="${POP.lime}" stroke="${INK}" stroke-width="3"/>
      <text x="216" y="274" font-family="${LATIN}" font-size="30" text-anchor="middle" fill="${POP.lime}" stroke="${INK}" stroke-width="2" paint-order="stroke">ON</text>`;
  },
  S04() {
    const cx = 200, cy = 156, R = 90;
    const seg = (a0, a1, c) => {
      const p = (a) => [cx + R * Math.cos((a * Math.PI) / 180), cy + R * Math.sin((a * Math.PI) / 180)].map(r1).join(' ');
      return `<path d="M${p(a0)}A${R} ${R} 0 0 1 ${p(a1)}" stroke="${c}" stroke-width="30" fill="none"/>`;
    };
    const needle = -38;
    const nx = r1(cx + 72 * Math.cos((needle * Math.PI) / 180));
    const ny = r1(cy + 72 * Math.sin((needle * Math.PI) / 180));
    return `${popText('المزاج', { y: 46, size: 44, fill: POP.white, edge: POP.purple, shadow: INK, outline: INK })}
      <path d="M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}" stroke="${INK}" stroke-width="42" fill="none" stroke-linecap="round"/>
      ${seg(180, 225, POP.blue)}${seg(225, 270, POP.cyan)}${seg(270, 315, POP.yellow)}${seg(315, 360, POP.magenta)}
      <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="${POP.white}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="14" fill="${POP.white}" stroke="${INK}" stroke-width="6"/>
      ${popText('زوووط', { y: 256, size: 82, fill: POP.yellow, edge: POP.orange, shadow: POP.magenta, outline: INK, rotate: -3 })}`;
  },
  S05() {
    const bubble = 'M298 222A152 104 0 1 0 236 242L312 290Z';
    return `<path d="${bubble}" fill="${POP.magenta}" transform="translate(10 12)"/>
      <path d="${bubble}" fill="${POP.white}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
      ${popText('شروالك', { y: 134, size: 76, fill: POP.blue, edge: POP.yellow, shadow: INK, sw: 12, rotate: -3 })}
      <text x="200" y="202" font-family="${DISPLAY}" font-size="52" text-anchor="middle" fill="${INK}" transform="rotate(-3 200 202)">يحكي عنك</text>
      ${dash(30, 40, 44, 22, POP.magenta, 7)}${dash(18, 64, 40, 56, POP.magenta, 7)}${dash(372, 34, 360, 18, POP.magenta, 7)}${dash(386, 58, 364, 52, POP.magenta, 7)}`;
  },
  S06(id) {
    const g = `${id}g`;
    return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".45" stop-color="#E9BE45"/><stop offset=".55" stop-color="#C99623"/><stop offset="1" stop-color="#8B5E14"/></linearGradient></defs>
      <g transform="rotate(-6 200 84)"><rect x="66" y="42" width="268" height="84" rx="8" fill="none" stroke="${POP.red}" stroke-width="7"/><rect x="76" y="52" width="248" height="64" rx="4" fill="none" stroke="${POP.red}" stroke-width="2.5"/>
      <text x="200" y="102" font-family="${DISPLAY}" font-size="46" text-anchor="middle" fill="${POP.red}">مو أي شروال..</text></g>
      ${popText('زوووط', { y: 252, size: 120, fill: `url(#${g})`, edge: '#3B2508', shadow: INK, outline: null, rotate: -4 })}
      ${star(64, 176, 17, { fill: '#E9BE45' })}${star(346, 198, 14, { fill: POP.red })}${star(84, 270, 9, { fill: POP.white, sw: 2 })}${star(332, 150, 8, { fill: '#E9BE45', sw: 2 })}`;
  },
};

/** The statement print itself, inside a 400×300 box (no background). */
export function printArt(statementId) {
  const fn = PRINTS[statementId];
  return fn ? `<g class="print">${fn(uid('p'))}</g>` : '';
}

export function statementSVG(statementId, { bg = null, w, h, label = '' } = {}) {
  const fill = bg ? `<rect width="400" height="300" fill="${bg}"/>${halftone(200, 150, 260, '#ffffff', { step: 16, max: 1.6, opacity: 0.06 })}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"${w ? ` width="${w}" height="${h}"` : ''}${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${fill}${printArt(statementId)}</svg>`;
}

/* -------------------------------------------------------- fabric patterns */
/* colours: [base, accent, main, dark] */

const FABRIC_KIND = {
  'souq-woven': 'kilim',
  'kilim-ref': 'lattice',
  'kilim-kahli': 'kilim',
  'multi-stripe': 'stripes',
  bezli: 'paisley',
  'kilim-black-blue': 'kilim',
  'kilim-turquoise': 'kilim',
  tartan: 'tartan',
};

function diamond(cx, cy, rx, ry, fill) {
  return `<path d="M${cx} ${cy - ry}L${cx + rx} ${cy}L${cx} ${cy + ry}L${cx - rx} ${cy}Z" fill="${fill}"/>`;
}

/** A <pattern> drawing one souq fabric; `scale` 1 suits a 400-wide sirwal. */
export function fabricPattern(id, fabricId, colors, { scale = 1 } = {}) {
  const [base, accent, main, dark] = colors;
  const kind = FABRIC_KIND[fabricId] || 'kilim';
  let w, h, body;
  if (kind === 'kilim') {
    w = 36; h = 46;
    body = `<rect width="${w}" height="${h}" fill="${dark}"/>
      <rect y="0" width="${w}" height="5" fill="${accent}"/><rect y="5" width="${w}" height="2" fill="${base}"/>
      <rect y="39" width="${w}" height="2" fill="${base}"/>
      ${diamond(18, 23, 11, 12, main)}${diamond(18, 23, 5.5, 6, base)}${diamond(18, 23, 2, 2.2, dark)}
      ${diamond(0, 23, 3.2, 3.6, base)}${diamond(36, 23, 3.2, 3.6, base)}
      <rect x="2" y="12" width="3" height="3" fill="${accent}"/><rect x="31" y="31" width="3" height="3" fill="${accent}"/>`;
  } else if (kind === 'lattice') {
    w = 32; h = 32;
    body = `<rect width="${w}" height="${h}" fill="${base}"/>
      <path d="M0 16L16 0L32 16L16 32Z" fill="none" stroke="${dark}" stroke-width="3"/>
      ${diamond(16, 16, 8, 8, main)}${diamond(16, 16, 3, 3, accent)}
      ${diamond(0, 0, 4, 4, accent)}${diamond(32, 0, 4, 4, accent)}${diamond(0, 32, 4, 4, accent)}${diamond(32, 32, 4, 4, accent)}`;
  } else if (kind === 'stripes') {
    w = 46; h = 24;
    const cols = [[0, 7, dark], [7, 4, accent], [11, 9, main], [20, 3, base], [23, 7, dark], [30, 5, accent], [35, 4, base], [39, 7, main]];
    body = `${cols.map(([x, ww, c]) => `<rect x="${x}" width="${ww}" height="${h}" fill="${c}"/>`).join('')}
      ${diamond(26.5, 6, 2.6, 4, base)}${diamond(15.5, 18, 2.6, 4, base)}${diamond(42.5, 18, 2, 3.4, accent)}`;
  } else if (kind === 'paisley') {
    w = 44; h = 44;
    const drop = (x, y, r, rot, c) => `<path d="M${x} ${y - r * 1.7}C${x + r * 1.2} ${y - r * 0.6} ${x + r} ${y + r} ${x} ${y + r}C${x - r} ${y + r} ${x - r} ${y} ${x} ${y - r * 1.7}Z" fill="${c}" transform="rotate(${rot} ${x} ${y})"/><circle cx="${x}" cy="${y + r * 0.2}" r="${r * 0.38}" fill="${base}" transform="rotate(${rot} ${x} ${y})"/>`;
    body = `<rect width="${w}" height="${h}" fill="${base}"/>
      ${drop(11, 12, 5, 30, main)}${drop(33, 34, 5, -30, dark)}
      <circle cx="33" cy="10" r="2.2" fill="${accent}"/><circle cx="11" cy="34" r="2.2" fill="${accent}"/><circle cx="22" cy="22" r="1.4" fill="${main}"/>`;
  } else {
    w = 48; h = 48;
    body = `<rect width="${w}" height="${h}" fill="${main}"/>
      <rect x="6" width="14" height="${h}" fill="${dark}" opacity=".45"/><rect y="6" width="${w}" height="14" fill="${dark}" opacity=".45"/>
      <rect x="30" width="6" height="${h}" fill="${accent}" opacity=".5"/><rect y="30" width="${w}" height="6" fill="${accent}" opacity=".5"/>
      <rect x="12" width="1.6" height="${h}" fill="${base}" opacity=".85"/><rect y="12" width="${w}" height="1.6" fill="${base}" opacity=".85"/>
      <rect x="42" width="1.2" height="${h}" fill="${dark}"/><rect y="42" width="${w}" height="1.2" fill="${dark}"/>`;
  }
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="scale(${scale})">${body}</pattern>`;
}

export function fabricColors(fabricId) {
  return (byId(FABRICS, fabricId) || FABRICS[0]).colors;
}

/** A plain fabric swatch (for option buttons and backgrounds). */
export function fabricSVG(fabricId, { colors = fabricColors(fabricId), w = 120, h = 120, scale = 1.2 } = {}) {
  const id = uid('fs');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs>${fabricPattern(id, fabricId, colors, { scale })}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/></svg>`;
}

/* ---------------------------------------------------------------- hoodie */
/* Back view of the oversized hoodie, in a 400 × 420 box. */

const HOODIE = {
  body: 'M150 74C118 80 90 90 68 104C46 118 38 142 34 172L20 344L82 350L100 196L100 398C150 406 250 406 300 398L300 196L318 350L380 344L366 172C362 142 354 118 332 104C310 90 282 80 250 74Z',
  hood: 'M146 84C136 52 156 16 200 12C244 16 264 52 254 84C246 110 224 122 200 122C176 122 154 110 146 84Z',
  hoodShade: 'M200 14C244 16 264 52 254 84C246 110 224 122 200 122C210 100 214 60 200 14Z',
  cuffs: 'M21.8 322L84.6 328L82 350L20 344ZM378.2 322L315.4 328L318 350L380 344Z',
  hem: 'M100 372L300 372L300 398C250 406 150 406 100 398Z',
  seams: 'M68 104C80 132 92 164 100 196M332 104C320 132 308 164 300 196M200 16C203 52 203 88 200 120',
  folds: 'M58 200C54 240 50 280 46 318M342 200C346 240 350 280 354 318M140 330C150 352 150 362 146 372M262 336C254 352 254 362 258 372',
};
const ribs = (x0, x1, y0, y1, step) => {
  let d = '';
  for (let x = x0 + step; x < x1; x += step) d += `M${x} ${y0}L${x} ${y1}`;
  return d;
};

export function hoodieArt({ color = '#151515', statement = 'S01', label = true } = {}) {
  const id = uid('h');
  const light = luminance(color) > 0.3;
  const dots = light ? INK : '#FFFFFF';
  const line = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  return `<g class="hoodie">
    <defs>
      <clipPath id="${id}c"><path d="${HOODIE.body}"/></clipPath>
      <pattern id="${id}d" patternUnits="userSpaceOnUse" width="9" height="9"><circle cx="4.5" cy="4.5" r="1.9" fill="${dots}" opacity="${light ? 0.22 : 0.09}"/></pattern>
    </defs>
    <path d="${HOODIE.body}" fill="${color}" ${line}/>
    <g clip-path="url(#${id}c)"><rect x="268" y="60" width="140" height="360" fill="url(#${id}d)"/><path d="M300 196L318 350L380 344L366 172Z" fill="${INK}" opacity="${light ? 0.1 : 0.25}"/></g>
    <path d="${HOODIE.body}" fill="none" ${line}/>
    <path d="${HOODIE.hem}" fill="${color}" ${line}/><path d="${ribs(100, 300, 376, 400, 9)}" stroke="${INK}" stroke-width="1.6" opacity=".35"/>
    <path d="${HOODIE.cuffs}" fill="${color}" ${line}/>
    <path d="M30 326L30 346M40 327L39 347M50 328L49 348M60 329L59 349M70 330L70 350M370 326L370 346M360 327L361 347M350 328L351 348M340 329L341 349M330 330L330 350" stroke="${INK}" stroke-width="1.6" opacity=".35"/>
    <path d="${HOODIE.folds}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    <path d="M60 128C50 168 44 228 40 290" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="${light ? 0.45 : 0.16}"/>
    <path d="${HOODIE.hood}" fill="${color}" ${line}/>
    <path d="${HOODIE.hoodShade}" fill="${INK}" opacity="${light ? 0.12 : 0.28}"/>
    <path d="M170 34C160 48 156 64 158 82" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${light ? 0.5 : 0.18}"/>
    <path d="${HOODIE.seams}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <path d="${HOODIE.hood}" fill="none" ${line}/>
    ${label ? `<g style="--zl-fill:${POP.yellow};--zl-edge:${POP.blue};--zl-shadow:${POP.magenta}"><use href="#zooot-logo" x="181" y="128" width="38" height="17.5"/></g>` : ''}
    ${statement ? `<svg x="96" y="146" width="208" height="156" viewBox="0 0 400 300" overflow="visible">${printArt(statement)}</svg>` : ''}
  </g>`;
}

/* ---------------------------------------------------------------- sirwal */
/* Back view of the sirwal, in a 400 × 510 box. */

const SIRWAL = {
  legs: 'M80 56L320 56C346 120 366 210 364 300C362 380 350 440 330 474L266 474C262 430 246 384 222 352C212 340 188 340 178 352C154 384 138 430 134 474L70 474C50 440 38 380 36 300C34 210 54 120 80 56Z',
  band: 'M76 18L324 18L322 60L78 60Z',
  cuffs: 'M70 470L134 470L131 506L73 506ZM266 470L330 470L327 506L269 506Z',
  folds: 'M200 60L200 336M96 128C84 224 86 330 100 446M304 128C316 224 314 330 300 446M156 392C150 420 146 446 148 468M244 392C250 420 254 446 252 468M82 452C90 444 98 446 102 458M298 452C306 444 314 446 318 458M114 456C120 446 128 448 130 462M270 462C272 448 280 446 286 456',
  pocket: 'M234 214L292 214L291 254C291 266 280 272 263 272C246 272 235 266 235 254Z',
};

export function sirwalArt({ fabric = 'souq-woven', colors = null, colorway = 'souq-pop', label = true } = {}) {
  const id = uid('s');
  const cw = byId(COLORWAYS, colorway) || COLORWAYS[0];
  const cols = colors || fabricColors(fabric);
  const line = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  return `<g class="sirwal">
    <defs>
      ${fabricPattern(`${id}f`, fabric, cols)}
      <linearGradient id="${id}g" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".13" stop-color="#000" stop-opacity=".06"/><stop offset=".26" stop-color="#fff" stop-opacity=".08"/>
        <stop offset=".44" stop-color="#000" stop-opacity=".12"/><stop offset=".5" stop-color="#000" stop-opacity=".26"/><stop offset=".56" stop-color="#000" stop-opacity=".12"/>
        <stop offset=".74" stop-color="#fff" stop-opacity=".06"/><stop offset=".87" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".42"/>
      </linearGradient>
      ${popFilter(`${id}o`, { dx: 0, dy: 0, outline: 3.2 })}
    </defs>
    <path d="${SIRWAL.legs}" fill="url(#${id}f)"/>
    <path d="${SIRWAL.legs}" fill="url(#${id}g)"/>
    <path d="${SIRWAL.folds}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <path d="${SIRWAL.pocket}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" opacity=".75"/>
    <path d="M240 222L286 222" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4" opacity=".55"/>
    <path d="${SIRWAL.legs}" fill="none" ${line}/>
    <path d="${SIRWAL.band}" fill="#151515" ${line}/>
    <path d="${ribs(76, 324, 22, 58, 8)}" stroke="#fff" stroke-width="1.4" opacity=".14"/>
    <path d="${SIRWAL.cuffs}" fill="#151515" ${line}/>
    <path d="M80 474L80 502M90 474L90 502M100 474L100 502M110 474L110 502M120 474L120 502M280 474L280 502M290 474L290 502M300 474L300 502M310 474L310 502M320 474L320 502" stroke="#fff" stroke-width="1.4" opacity=".14"/>
    <rect x="186" y="22" width="28" height="34" rx="2" fill="${POP.yellow}" stroke="${INK}" stroke-width="3"/>
    <g style="--zl-fill:${INK};--zl-edge:${INK};--zl-shadow:${POP.magenta}"><use href="#zooot-logo" x="188.5" y="34" width="23" height="10.6"/></g>
    ${label ? `<g filter="url(#${id}o)" style="--zl-fill:${cw.fill};--zl-edge:${cw.edge};--zl-shadow:${cw.shadow}"><use href="#zooot-logo" x="74" y="70" width="252" height="116"/></g>` : ''}
  </g>`;
}

/* ---------------------------------------------------------------- outfits */

/** Hoodie over sirwal, seen from the back, in a 400 × 780 box. */
export function outfitArt({ hoodie, statement, fabric, colors, colorway }) {
  return `<g transform="translate(30 334) scale(.85)">${sirwalArt({ fabric, colors, colorway })}</g>${hoodieArt({ color: hoodie, statement })}`;
}

export function outfitSVG(cfg, { label = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 412 780"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${outfitArt(cfg)}</svg>`;
}

export function hoodieSVG(cfg, { label = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${hoodieArt(cfg)}</svg>`;
}

export function sirwalSVG(cfg, { label = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 512"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${sirwalArt(cfg)}</svg>`;
}

/* ----------------------------------------------------------------- scenes */
/* Product pictures: a 4:5 pop poster (800 × 1000) with the garment on it. */

export const SCENES = {
  blue: { bg: POP.blue, burst: POP.yellow, dots: '#0B2BB8' },
  yellow: { bg: POP.yellow, burst: POP.magenta, dots: '#E8A800' },
  magenta: { bg: POP.magenta, burst: POP.yellow, dots: '#A30E5A' },
  orange: { bg: POP.orange, burst: POP.yellow, dots: '#C24A0C' },
  cyan: { bg: POP.cyan, burst: POP.yellow, dots: '#0E9FB8' },
  purple: { bg: POP.purple, burst: POP.magenta, dots: '#2E1060' },
  lime: { bg: POP.lime, burst: POP.blue, dots: '#86C010' },
  cream: { bg: POP.cream, burst: POP.blue, dots: '#D8CBB0' },
  red: { bg: POP.red, burst: POP.yellow, dots: '#A81414' },
  black: { bg: '#111111', burst: POP.magenta, dots: '#2A2A2A' },
};

export function scene(content, { theme = 'blue', w = 800, h = 1000, burstAt = [400, 470], burstR = 360, tag = '', sticker = true } = {}) {
  const t = SCENES[theme] || SCENES.blue;
  const id = uid('sc');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>${sticker ? stickerFilter(`${id}s`) : popFilter(`${id}s`, { dx: 12, dy: 14 })}
      <pattern id="${id}d" patternUnits="userSpaceOnUse" width="26" height="26"><circle cx="6.5" cy="6.5" r="4.2" fill="${t.dots}"/><circle cx="19.5" cy="19.5" r="4.2" fill="${t.dots}"/></pattern></defs>
    <rect width="${w}" height="${h}" fill="${t.bg}"/>
    <rect width="${w}" height="${h}" fill="url(#${id}d)" opacity=".55"/>
    ${burstR ? burst(burstAt[0], burstAt[1], burstR, { fill: t.burst, points: 18, inner: 0.78, sw: 7 }) : ''}
    <g filter="url(#${id}s)">${content}</g>
    ${tag ? `<g transform="translate(${w - 92} 96) rotate(10)"><circle r="58" fill="${INK}" transform="translate(6 7)"/><circle r="58" fill="${INK}" stroke="${POP.white}" stroke-width="6"/><text y="14" font-family="${LATIN}" font-size="38" text-anchor="middle" fill="${POP.yellow}">${tag}</text></g>` : ''}
  </svg>`;
}

/* ------------------------------------------- recipes for each product image */

export function lookConfig(look) {
  return { hoodie: look.hoodie, statement: look.statement, fabric: look.fabric, colors: look.fab, colorway: look.colorway };
}

export function colorwayConfig(cw) {
  return { fabric: cw.fabric, colors: fabricColors(cw.fabric), colorway: cw.id };
}

/** Product pictures rendered to public/img by scripts/make-art.mjs. */
export function productScenes() {
  const out = [];
  const lookThemes = ['yellow', 'magenta', 'cyan', 'orange', 'lime', 'blue', 'purple', 'cyan'];
  const altThemes = ['blue', 'yellow', 'purple', 'yellow', 'magenta', 'orange', 'yellow', 'blue'];
  LOOKS.forEach((l, i) => {
    const cfg = lookConfig(l);
    out.push({ file: `img/products/set-${l.n}.webp`, svg: scene(`<g transform="translate(214 70) scale(1.15)">${outfitArt(cfg)}</g>`, { theme: lookThemes[i], burstR: 380, tag: l.n }) });
    out.push({
      file: `img/products/set-${l.n}-b.webp`,
      svg: scene(
        `<g transform="translate(372 170) rotate(6) scale(1.04)">${sirwalArt({ fabric: cfg.fabric, colors: cfg.colors, colorway: cfg.colorway })}</g>
         <g transform="translate(14 300) rotate(-7) scale(1.12)">${hoodieArt({ color: cfg.hoodie, statement: cfg.statement })}</g>`,
        { theme: altThemes[i], burstAt: [400, 500], burstR: 390 },
      ),
    });
  });
  const stThemes = ['blue', 'yellow', 'magenta', 'cyan', 'orange', 'red'];
  STATEMENTS.forEach((s, i) => {
    out.push({ file: `img/products/hoodie-${s.n}.webp`, svg: scene(`<g transform="translate(30 170) scale(1.85)">${hoodieArt({ color: '#151515', statement: s.id })}</g>`, { theme: stThemes[i], burstAt: [400, 520], burstR: 380 }) });
  });
  const cwThemes = { 'souq-pop': 'blue', 'late-night': 'yellow', 'neon-heritage': 'cyan', 'desert-cloud': 'lime', 'full-stop': 'cream', 'earth-black': 'magenta' };
  COLORWAYS.forEach((c) => {
    const cfg = colorwayConfig(c);
    out.push({ file: `img/products/sirwal-${c.id}.webp`, svg: scene(`<g transform="translate(92 110) scale(1.54)">${sirwalArt(cfg)}</g>`, { theme: cwThemes[c.id], burstR: 380 }) });
    // Close-up of the big «زوووط» on the fabric.
    out.push({ file: `img/products/sirwal-${c.id}-b.webp`, svg: scene(`<g transform="translate(-200 -30) scale(3)">${sirwalArt(cfg)}</g>`, { theme: cwThemes[c.id], burstR: 0, sticker: false }) });
  });
  return out;
}

/** Statement artwork files (same paths as before): print on black, and a cut-out. */
export function statementScenes() {
  const out = [];
  STATEMENTS.forEach((s) => {
    const k = s.id.toLowerCase();
    out.push({ file: `img/statements/art-${k}.webp`, w: 1600, h: 1200, svg: statementSVG(s.id, { bg: '#121212', w: 1600, h: 1200 }) });
    out.push({ file: `img/statements/art-${k}-800.webp`, w: 800, h: 600, svg: statementSVG(s.id, { bg: '#121212', w: 800, h: 600 }) });
    out.push({ file: `img/statements/cut-${k}.webp`, w: 1200, h: 900, alpha: true, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 424 324" width="1200" height="900">${printArt(s.id)}</svg>` });
  });
  return out;
}

/** Fabric swatches (same paths as the FABRICS entries). */
export function fabricScenes() {
  return FABRICS.map((f) => ({ file: f.img, w: 960, h: 560, svg: fabricSVG(f.id, { w: 960, h: 560, scale: 2.2 }) }));
}

/* -------------------------------------------- campaign & story pictures */

/** Garments as stickers on a transparent background. */
function stickers(content) {
  const id = uid('st');
  return `<defs>${stickerFilter(id, { edge: 6, dx: 10, dy: 12 })}</defs><g filter="url(#${id})">${content}</g>`;
}

function tapeArt(w) {
  return `<rect x="-10" y="-22" width="${w + 20}" height="44" fill="#151515" stroke="${INK}" stroke-width="4"/>
    <line x1="0" y1="-16" x2="${w}" y2="-16" stroke="#fff" stroke-width="1.5" stroke-dasharray="6 5" opacity=".5"/>
    <line x1="0" y1="16" x2="${w}" y2="16" stroke="#fff" stroke-width="1.5" stroke-dasharray="6 5" opacity=".5"/>
    <text x="${w / 2}" y="8" font-family="${LATIN}" font-size="20" text-anchor="middle" fill="${POP.yellow}" letter-spacing="2">ZOOOT • ZOOOT • ZOOOT • ZOOOT • ZOOOT</text>`;
}

function labelArt() {
  return `<rect x="-120" y="-62" width="240" height="124" rx="6" fill="#151515" stroke="${INK}" stroke-width="5"/>
    <rect x="-108" y="-50" width="216" height="100" rx="3" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="6 5" opacity=".5"/>
    <g style="--zl-fill:${POP.yellow};--zl-edge:${POP.blue};--zl-shadow:${POP.magenta}"><use href="#zooot-logo" x="-82" y="-44" width="164" height="75.6"/></g>
    <text x="0" y="46" font-family="${LATIN}" font-size="15" text-anchor="middle" fill="#fff" letter-spacing="3">DROP 001</text>`;
}

/** Share picture (og:image, 1200×630) and the welcome-email banner: two looks on the blue burst. */
function shareArt() {
  const L = (n) => lookConfig(LOOKS[n - 1]);
  const id = uid('og');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
    <defs>${stickerFilter(`${id}s`, { edge: 6, dx: 10, dy: 12 })}${popFilter(`${id}p`, { dx: 8, dy: 10 })}
      <pattern id="${id}d" patternUnits="userSpaceOnUse" width="26" height="26"><circle cx="6.5" cy="6.5" r="4.2" fill="${SCENES.blue.dots}"/><circle cx="19.5" cy="19.5" r="4.2" fill="${SCENES.blue.dots}"/></pattern></defs>
    <rect width="1200" height="630" fill="${POP.blue}"/>
    <rect width="1200" height="630" fill="url(#${id}d)" opacity=".55"/>
    ${halftone(300, 330, 260, '#0B2BB8', { step: 16, max: 6, opacity: 0.7 })}
    ${burst(880, 330, 340, { fill: POP.yellow, points: 18, inner: 0.78, sw: 7 })}
    <g filter="url(#${id}s)">
      <g transform="translate(612 58) rotate(-5) scale(.71)">${outfitArt(L(1))}</g>
      <g transform="translate(872 40) rotate(5) scale(.71)">${outfitArt(L(4))}</g>
    </g>
    <g filter="url(#${id}p)" style="--zl-fill:${POP.yellow};--zl-edge:${INK};--zl-shadow:${POP.magenta}"><use href="#zooot-logo" x="58" y="92" width="470" height="217"/></g>
    ${popText('امسك شروالك مزبوووط', { x: 293, y: 402, size: 58, fill: '#fff' })}
    <g transform="translate(293 486) rotate(-3)">
      <rect x="-176" y="-34" width="352" height="64" rx="10" fill="${INK}" transform="translate(7 8)"/>
      <rect x="-176" y="-34" width="352" height="64" rx="10" fill="${POP.magenta}" stroke="${INK}" stroke-width="5"/>
      <text x="0" y="12" font-family="${LATIN}" font-size="30" text-anchor="middle" fill="#fff" letter-spacing="1" direction="ltr">WEAR THE MOOD.</text>
    </g>
    <text x="293" y="584" font-family="${LATIN}" font-size="22" text-anchor="middle" fill="#fff" letter-spacing="3" direction="ltr">ZOOOT.SHOP · DROP 001</text>
    ${sparkle(560, 90, 26, POP.yellow)}${sparkle(1150, 560, 22, '#fff')}${sparkle(48, 560, 18, POP.yellow)}${star(560, 560, 20, { fill: POP.magenta })}
  </svg>`;
}

/**
 * Pictures for emails (JPEG): the share/welcome banner and the 56×70 product thumbnails (3× size) of the
 * products on sale — from the owner's photo where the product has one, else from the drawing.
 */
export function emailScenes() {
  const out = [{ file: 'og-image.jpg', w: 1200, h: 630, svg: shareArt() }];
  const drawn = new Map(productScenes().map((s) => [s.file, s.svg]));
  for (const p of PRODUCTS) {
    const src = p.imgs[0];
    const svg = src.startsWith('img/products/photos/')
      ? `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 800 1000" width="800" height="1000"><image href="/${src}" width="800" height="1000" preserveAspectRatio="xMidYMid slice"/></svg>`
      : drawn.get(src);
    if (svg) out.push({ file: `email/p/${p.id}.jpg`, w: 168, h: 210, svg });
  }
  return out;
}

export function campaignScenes() {
  const L = (n) => lookConfig(LOOKS[n - 1]);
  const souq = colorwayConfig(COLORWAYS[0]);
  const fabricBg = (w, h, cfg = souq, scale = 2.2) => {
    const id = uid('fb');
    return `<defs>${fabricPattern(id, cfg.fabric, cfg.colors, { scale })}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/><rect width="${w}" height="${h}" fill="#000" opacity=".25"/>`;
  };
  return [
    // Home hero: two looks from the back (transparent, sits on the blue burst).
    {
      file: 'img/campaign/duo.webp', w: 1500, h: 2018, alpha: true,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 750 1009">${stickers(`<g transform="translate(18 200) rotate(-4) scale(.98)">${outfitArt(L(1))}</g><g transform="translate(352 168) rotate(4) scale(.98)">${outfitArt(L(4))}</g>`)}</svg>`,
    },
    {
      file: 'img/campaign/duo-800.webp', w: 800, h: 1076, alpha: true,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 750 1009">${stickers(`<g transform="translate(18 200) rotate(-4) scale(.98)">${outfitArt(L(1))}</g><g transform="translate(352 168) rotate(4) scale(.98)">${outfitArt(L(4))}</g>`)}</svg>`,
    },
    // Home "iconic back": two sirwals, the big word across both.
    {
      file: 'img/campaign/iconic.webp', w: 1588, h: 1352,
      svg: scene(
        `<g transform="translate(-6 50) rotate(-4) scale(1.16)">${sirwalArt(colorwayConfig(COLORWAYS[0]))}</g><g transform="translate(330 36) rotate(4) scale(1.16)">${sirwalArt(colorwayConfig(COLORWAYS[2]))}</g>`,
        { theme: 'black', w: 794, h: 676, burstAt: [397, 360], burstR: 330 },
      ),
    },
    // Close-ups: the big «زوووط», the woven tongue, the side tape and the label.
    { file: 'img/campaign/logo-close.webp', w: 1400, h: 840, svg: scene(`<g transform="translate(-170 -128) scale(2.6)">${sirwalArt(souq)}</g>`, { w: 700, h: 420, burstR: 0, sticker: false }) },
    { file: 'img/campaign/tongue.webp', w: 700, h: 470, svg: scene(`<g transform="translate(-825 -88) scale(5)">${sirwalArt(souq)}</g>`, { w: 350, h: 235, burstR: 0, sticker: false }) },
    { file: 'img/campaign/tape.webp', w: 580, h: 392, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 290 196">${fabricBg(290, 196)}<g transform="rotate(-8 145 98) translate(-20 98)">${tapeArt(330)}</g></svg>` },
    { file: 'img/campaign/label.webp', w: 592, h: 400, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 296 200">${fabricBg(296, 200)}<g transform="translate(148 100) rotate(-4)">${labelArt()}</g></svg>` },
    // Story: the hoodie flat with its print, and a line-up of looks.
    { file: 'img/campaign/hoodie-back.webp', w: 940, h: 987, alpha: true, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -6 420 441">${hoodieArt({ color: '#151515', statement: 'S01' })}</svg>` },
    {
      file: 'img/campaign/lineup.webp', w: 1400, h: 956, alpha: true,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 478">${stickers(`<g transform="translate(16 18) rotate(-5) scale(.56)">${outfitArt(L(2))}</g><g transform="translate(470 10) rotate(5) scale(.56)">${outfitArt(L(6))}</g><g transform="translate(236 4) scale(.58)">${outfitArt(L(3))}</g>`)}</svg>`,
    },
  ];
}
