/**
 * Fabric and measurements per kind of piece, typed by the owner (dashboard → Settings → Sizes & fabric):
 *   settings.public.fit = { hoodie: { fabric_ar, fabric_en, sizes: { M: ['72', '64', '60'] } }, sirwal: { … } }
 * The numbers follow the order of FIT_COLS. Nothing is shown for what isn't filled in.
 */
import { FIT_COLS } from '../backend/model.js';
import { t } from './i18n.js';
import { storeSettings } from './store.js';

export { FIT_COLS };

export function fitOf(type) {
  const f = storeSettings.fit?.[type] || {};
  return { fabric: t({ ar: f.fabric_ar || f.fabric_en || '', en: f.fabric_en || f.fabric_ar || '' }), sizes: f.sizes || {} };
}
