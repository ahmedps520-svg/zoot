import { boot } from '../main.js';
import '../../styles/shop.css';
import { Flip } from 'gsap/Flip';
import { gsap, reduceMotion, ScrollTrigger } from '../core/motion.js';
import { $, $$, esc } from '../core/ui.js';
import { PRODUCTS } from '../data.js';
import { bindQuickAdd, productCard } from '../components/productCard.js';
import { favs } from '../core/favs.js';
import { searchProducts } from '../core/search.js';
import { getLang } from '../core/i18n.js';

gsap.registerPlugin(Flip);

const params = new URLSearchParams(location.search);
const KINDS = ['hoodie', 'sirwal', 'extra'];
const TYPES = [...KINDS, 'fav'];
let filter = TYPES.includes(params.get('type')) ? params.get('type') : 'all';
let sort = 'featured';
let query = (params.get('q') || '').trim().slice(0, 60);
let ranked = query ? searchProducts(query).map((p) => p.id) : null;
const L = (ar, en) => (getLang() === 'en' ? en : ar);

function setQuery(q) {
  query = (q || '').trim().slice(0, 60);
  ranked = query ? searchProducts(query).map((p) => p.id) : null;
}

/** The "results for …" chip and the empty state. */
function paintNotes(shown) {
  const chip = $('[data-query]');
  chip.hidden = !query;
  if (query) chip.innerHTML = `<span>${esc(L(`نتائج «${query}»`, `Results for “${query}”`))}</span><button type="button" data-query-clear aria-label="${esc(L('امسح البحث', 'Clear search'))}"><svg aria-hidden="true"><use href="#i-close"/></svg></button>`;
  const empty = $('[data-empty]');
  empty.hidden = shown > 0;
  if (shown) return;
  empty.innerHTML =
    filter === 'fav' && !query
      ? `<svg aria-hidden="true"><use href="#i-heart"/></svg><p class="h3">${esc(L('ما عندك مفضلة للحين', 'No favourites yet'))}</p><p>${esc(L('اضغط ♡ على أي قطعة تعجبك وتلقاها هنا — محفوظة على جهازك.', 'Tap ♡ on any piece you like and it waits here — saved on this device.'))}</p><button class="btn btn--sm" type="button" data-show-all>${esc(L('تصفّح كل القطع', 'Browse every piece'))}</button>`
      : `<svg aria-hidden="true"><use href="#i-search"/></svg><p class="h3">${esc(L(`ما لقينا شي لـ «${query}»`, `Nothing found for “${query}”`))}</p><p>${esc(L('جرّب كلمة ثانية — مثل «هودي» أو «شروال» أو اسم لون.', 'Try another word — like “hoodie”, “sirwal” or a colour name.'))}</p><button class="btn btn--sm" type="button" data-show-all>${esc(L('شوف كل القطع', 'See every piece'))}</button>`;
}

function render(grid) {
  grid.innerHTML = PRODUCTS.map((p) => productCard(p)).join('');
}

function apply(grid, animate = true) {
  const items = $$('.p-card', grid);
  const state = animate && !reduceMotion ? Flip.getState(items) : null;
  // sort
  const cards = $$('.p-card', grid);
  const order = [...cards].sort((a, b) => {
    if (sort === 'price-asc') return a.dataset.price - b.dataset.price;
    if (sort === 'price-desc') return b.dataset.price - a.dataset.price;
    if (ranked) return ranked.indexOf(a.dataset.id) - ranked.indexOf(b.dataset.id); // best matches first
    return PRODUCTS.findIndex((p) => p.id === a.dataset.id) - PRODUCTS.findIndex((p) => p.id === b.dataset.id);
  });
  order.forEach((c) => grid.append(c));
  // filter
  let shown = 0;
  items.forEach((el) => {
    const id = el.dataset.id;
    const visible = (filter === 'all' || (filter === 'fav' ? favs.has(id) : el.dataset.type === filter)) && (!ranked || ranked.includes(id));
    el.hidden = !visible;
    if (visible) shown++;
  });
  $('[data-result-count]').textContent = shown;
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.filter === filter)));
  $('[data-filter="fav"]').hidden = !favs.count() && filter !== 'fav';
  paintNotes(shown);
  const url = new URL(location.href);
  filter === 'all' ? url.searchParams.delete('type') : url.searchParams.set('type', filter);
  query ? url.searchParams.set('q', query) : url.searchParams.delete('q');
  history.replaceState(null, '', url);
  window.dispatchEvent(new CustomEvent('shop:filter'));
  if (state)
    Flip.from(state, {
      duration: 0.7,
      ease: 'expo.inOut',
      scale: true,
      absolute: true,
      stagger: 0.02,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.4 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
  else ScrollTrigger.refresh();
}

boot({
  setup() {
    const grid = $('[data-grid]');
    render(grid);
    const counts = () => {
      const live = PRODUCTS.filter((p) => !p.hidden);
      $('[data-count-for="all"]').textContent = live.length;
      KINDS.forEach((k) => {
        const n = live.filter((p) => p.type === k).length;
        $(`[data-count-for="${k}"]`).textContent = n;
        $(`[data-filter="${k}"]`).hidden = !n && filter !== k;
      });
      $('[data-count-for="fav"]').textContent = live.filter((p) => favs.has(p.id)).length;
    };
    counts();
    apply(grid, false);
    window.addEventListener('catalog:change', () => {
      render(grid);
      counts();
      apply(grid, false);
    });
    $('[data-filters]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b || b.dataset.filter === filter) return;
      filter = b.dataset.filter;
      apply(grid);
    });
    // Header / menu category links: switch the filter in place instead of reloading.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="shop.html"]');
      if (!a || a.closest('[data-grid]') || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const u = new URL(a.href);
      const next = u.searchParams.get('type');
      e.preventDefault();
      filter = TYPES.includes(next) ? next : 'all';
      setQuery(u.searchParams.get('q'));
      apply(grid);
      $('[data-shop-bar]').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, true); // capture: runs before the page-wipe transition, which then sees defaultPrevented
    $('[data-sort]').addEventListener('change', (e) => {
      sort = e.target.value;
      apply(grid);
    });
    bindQuickAdd(grid, PRODUCTS);
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-query-clear]')) {
        setQuery('');
        apply(grid);
      }
      if (e.target.closest('[data-show-all]')) {
        setQuery('');
        filter = 'all';
        apply(grid);
      }
    });
    window.addEventListener('favs:change', () => {
      counts();
      if (filter === 'fav') apply(grid);
      else $('[data-filter="fav"]').hidden = !favs.count();
    });
    window.addEventListener('langchange', () => {
      render(grid);
      if (query) setQuery(query);
      apply(grid, false);
    });
  },
  intro() {
    if (reduceMotion) return;
    gsap.from($$('.p-card:not([hidden])').slice(0, 8), { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.2 });
    gsap.from('.shop-big', { xPercent: -20, opacity: 0, duration: 1.4, ease: 'expo.out' });
  },
});
