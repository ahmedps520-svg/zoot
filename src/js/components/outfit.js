import '../../styles/outfit.css';
import { byId, COLORWAYS, FABRICS, LOOKS } from '../data.js';
import { fabricColors, outfitSVG } from './art.js';

/**
 * Live outfit preview: the drawn hoodie (back view) with any statement print,
 * over a sirwal whose souq fabric and «زوووط» colourway can be swapped.
 * Everything is drawn in code (components/art.js) and redrawn on each change.
 *
 * config = { hoodie: '#hex', statement: 'S01', fabric: 'souq-woven', colorway: 'souq-pop', colors?: [4 hex] (look sets) }
 */
export const DEFAULT_OUTFIT = { hoodie: '#151515', statement: 'S01', fabric: 'souq-woven', colorway: 'souq-pop' };

export const HOODIE_COLORS = [
  ...new Map(LOOKS.map((l) => [l.hoodie, { hex: l.hoodie, look: l }])).values(),
];

export function createOutfit(host, config = DEFAULT_OUTFIT, { label = '' } = {}) {
  host.classList.add('outfit');
  host.setAttribute('role', 'img');
  let current = {};

  const update = (next = {}) => {
    const c = { ...DEFAULT_OUTFIT, ...current, ...next };
    const fabric = (byId(FABRICS, c.fabric) || FABRICS[0]).id;
    const colorway = (byId(COLORWAYS, c.colorway) || COLORWAYS[0]).id;
    // A look set passes its own fabric colours; otherwise the fabric's defaults.
    const colors = c.colors || fabricColors(fabric);
    const changed = ['hoodie', 'statement', 'fabric', 'colorway', 'colors'].some((k) => c[k] !== current[k]);
    current = { ...c, fabric, colorway, colors };
    if (changed || !host.firstChild) {
      host.innerHTML = outfitSVG({ hoodie: c.hoodie, statement: c.statement, fabric, colors, colorway });
      host.classList.remove('is-in');
      requestAnimationFrame(() => host.classList.add('is-in'));
    }
    if (label) host.setAttribute('aria-label', typeof label === 'function' ? label(current) : label);
    return current;
  };
  update(config);
  return { update, get config() { return current; } };
}

export { luminance } from './art.js';
