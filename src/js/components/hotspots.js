import '../../styles/anatomy.css';
import { t } from '../core/i18n.js';
import { esc } from '../core/ui.js';
import { colorwayConfig, fabricColors, sirwalSVG } from './art.js';
import { COLORWAYS } from '../data.js';

/** Sirwal anatomy (p.55). Points are % of the drawn sirwal (components/art.js, 400×512). */
export const SIRWAL_POINTS = [
  { x: 50, y: 7.6, side: 'l', label: { ar: 'لسان «زوووط» المنسوج', en: 'Woven «ZOOOT» tongue' } },
  { x: 77, y: 7.4, side: 'r', label: { ar: 'حزام مطاطي + رباط', en: 'Elastic waistband + drawstring' } },
  { x: 66, y: 25, side: 'r', label: { ar: '«زوووط» الكبيرة · أعلى الخلف', en: 'The big «ZOOOT» · top of the back' } },
  { x: 66, y: 47, side: 'r', label: { ar: 'جيب خلفي', en: 'Back pocket' } },
  { x: 50, y: 66, side: 'l', label: { ar: 'منطقة وسطى نازلة (قصّة تقليدية)', en: 'Dropped crotch (traditional cut)' } },
  { x: 20, y: 80, side: 'l', label: { ar: 'ساق واسعة', en: 'Wide leg' } },
  { x: 75, y: 95.5, side: 'r', label: { ar: 'كف مطاطي عند الكاحل', en: 'Elastic ankle cuff' } },
];

/**
 * Anatomy diagram with leader-line labels where there's room, numbered pins + list where there isn't,
 * on the drawn sirwal in the chosen colourway.
 */
export function renderAnatomy(host, { points = SIRWAL_POINTS, colorway = COLORWAYS[0], fabric = null, colors = null } = {}) {
  const cfg = { ...colorwayConfig(colorway), ...(fabric ? { fabric, colors: colors || fabricColors(fabric) } : {}) };
  host.innerHTML = `
    <figure class="anatomy">
      <div class="anatomy-figure">
        ${sirwalSVG(cfg, { label: esc(t({ ar: 'رسم شروال زوووط من الخلف', en: 'Drawing of the ZOOOT sirwal, back view' })) })}
        ${points
          .map(
            (p, i) => `
          <button type="button" class="hs hs--${p.side}" style="--x:${p.x};--y:${p.y}" aria-describedby="hs-${i}">
            <span class="hs-dot"><b>${i + 1}</b></span>
            <span class="hs-line" aria-hidden="true"></span>
            <span class="hs-label" id="hs-${i}" role="tooltip">${esc(t(p.label))}</span>
          </button>`,
          )
          .join('')}
      </div>
      <figcaption>
        <ol class="anatomy-list">${points.map((p) => `<li>${esc(t(p.label))}</li>`).join('')}</ol>
      </figcaption>
    </figure>`;
}
