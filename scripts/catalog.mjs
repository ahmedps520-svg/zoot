/**
 * The products on sale right now, read from the live database (public data only).
 * vite.config.js uses it to give every product its own page, share preview and sitemap line;
 * .github/workflows/refresh.yml runs it every hour to see whether those pages are out of date.
 *   node scripts/catalog.mjs --hash   → a fingerprint of everything those pages show
 */
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SUPABASE_KEY, SUPABASE_URL } from '../src/js/backend/config.js';

const env = process.env;
const url = (env.VITE_SUPABASE_URL || SUPABASE_URL).replace(/\/$/, '');
const key = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || SUPABASE_KEY;

async function get(path) {
  const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${path.split('?')[0]}: HTTP ${res.status}`);
  return res.json();
}

/** { rows, settings, at } */
export async function fetchCatalog() {
  const [rows, settings] = await Promise.all([
    get('products?select=id,type,ref,name,sub,description,price,compare_at_price,images,swatches,sizes,stock,out_of_stock&active=eq.true&type=neq.custom&order=sort,id'),
    get('settings?select=value&key=eq.public'),
  ]);
  if (!Array.isArray(rows)) throw new Error('products: unexpected answer');
  return { rows, settings: settings[0]?.value || {}, at: Date.now() };
}

export const soldOutRow = (r) => Boolean(r.out_of_stock) || (r.stock ? Object.values(r.stock).every((v) => Number(v) <= 0) : false);

/** Changes when a page would: stock counts only matter once a piece sells out. */
export const fingerprint = ({ rows, settings }) =>
  createHash('sha256')
    .update(JSON.stringify([rows.map((r) => [r.id, r.type, r.ref, r.name, r.sub, r.description, Number(r.price), r.images, soldOutRow(r)]), settings.demo_notice !== false]))
    .digest('hex')
    .slice(0, 32);

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--hash')) console.log(fingerprint(await fetchCatalog()));
