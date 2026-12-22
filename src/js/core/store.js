/**
 * Live catalogue: the products themselves (names, photos, order, new and hidden pieces), prices, "sold out" and
 * per-size stock come from the owner dashboard. The last known state is cached, and every build ships a copy
 * (virtual:zooot-build, see vite.config.js), so pages render the right products immediately; a fresh copy is
 * fetched on every page view and any change is patched into the page (and the bag) without a reload.
 */
import { catalog as BUILT } from 'virtual:zooot-build';
import { CONFIG, PRODUCTS, productById, toProduct } from '../data.js';
import { publicApi } from '../backend/public.js';
import { cart } from './cart.js';

const CACHE = 'zooot-catalog-v2';
export const storeSettings = { shipping_fee: 0, free_shipping_over: 0, payment_methods: ['cod'], whatsapp: '' };
/** Star ratings for the product cards and the newsletter welcome offer (no code). */
export const shopExtras = { ratings: {}, welcome: null };

const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE) || 'null');
  } catch {
    return null;
  }
};

const stateKey = () => JSON.stringify([PRODUCTS, storeSettings, shopExtras.welcome]);

/** Put a snapshot on the page's data; true when anything changed. */
function apply(snapshot) {
  if (!Array.isArray(snapshot?.rows)) return false;
  const before = stateKey();
  if (snapshot.extras) Object.assign(shopExtras, { ratings: snapshot.extras.ratings || {}, welcome: snapshot.extras.welcome || null });
  const next = snapshot.rows
    .filter((row) => row.type !== 'custom')
    .map((row) => {
      const p = toProduct(row);
      const r = shopExtras.ratings[p.id];
      if (r) p.rating = { avg: Number(r[0]), count: Number(r[1]) };
      // Keep the same object: the product page, the quick-add sheet… hold on to it.
      return Object.assign(productById(p.id) || {}, p);
    });
  for (const p of PRODUCTS) if (!next.includes(p)) p.hidden = true;
  PRODUCTS.splice(0, PRODUCTS.length, ...next);
  Object.assign(storeSettings, snapshot.settings || {});
  if (storeSettings.whatsapp) CONFIG.whatsapp = storeSettings.whatsapp;
  for (const k of ['instagram', 'tiktok']) if (storeSettings[k]) CONFIG.socials[k] = storeSettings[k];
  return stateKey() !== before;
}

// Synchronously, before any page renders.
const cached = readCache();
apply(cached && !(BUILT?.at > cached.at) ? cached : BUILT || cached);

/** Is this product (or one size of it) unavailable? */
export function soldOut(p, size) {
  if (!p || p.hidden || p.soldOut) return true;
  if (size && p.stock && size in p.stock) return Number(p.stock[size]) <= 0;
  return false;
}

let syncing = null;
export function syncCatalog(force = false) {
  if (force) syncing = null;
  syncing ||= (async () => {
    try {
      const api = await publicApi();
      const [rows, settings, extras] = await Promise.all([api.catalog(), api.publicSettings().catch(() => ({})), api.shopExtras?.().catch(() => null)]);
      const FIELDS = ['id', 'type', 'ref', 'name', 'sub', 'description', 'price', 'compare_at_price', 'images', 'swatches', 'sizes', 'stock', 'out_of_stock'];
      const snapshot = {
        rows: rows.map((row) => Object.fromEntries(FIELDS.map((k) => [k, row[k]]))),
        settings,
        extras: extras || readCache()?.extras || null,
        at: Date.now(),
      };
      const changed = apply(snapshot);
      try {
        localStorage.setItem(CACHE, JSON.stringify(snapshot));
      } catch {
        /* ignore */
      }
      cart.sync(PRODUCTS);
      if (changed) window.dispatchEvent(new CustomEvent('catalog:change'));
      return snapshot;
    } catch (e) {
      console.warn('catalogue sync failed — showing cached prices', e);
      return null;
    }
  })();
  return syncing;
}

// Demo mode: the dashboard in another tab changes stock/prices → follow along live.
publicApi().then((api) =>
  api.onChange?.((c) => {
    if (['products', 'settings', 'reviews', 'coupons', '*'].includes(c.table)) {
      syncCatalog(true);
    }
  }),
);
