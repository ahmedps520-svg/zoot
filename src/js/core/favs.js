/**
 * Favourites (♡): product ids saved on this device. No account needed.
 * Fires `favs:change` on every change (also when another tab changes them).
 */
const KEY = 'zooot-favs-v1';

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 100) : [];
  } catch {
    return [];
  }
};

let ids = read();
const emit = () => window.dispatchEvent(new CustomEvent('favs:change', { detail: { ids: [...ids] } }));

export const favs = {
  list: () => [...ids],
  has: (id) => ids.includes(id),
  count: () => ids.length,
  /** Returns true when the product is now a favourite. */
  toggle(id) {
    ids = ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids];
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      /* private mode: still works for this page view */
    }
    emit();
    return ids.includes(id);
  },
};

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    ids = read();
    emit();
  }
});
