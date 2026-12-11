import { boot } from '../main.js';
import '../../styles/shop.css';
import { Flip } from 'gsap/Flip';
import { gsap, reduceMotion, ScrollTrigger } from '../core/motion.js';
import { $, $$ } from '../core/ui.js';
import { PRODUCTS } from '../data.js';
import { bindQuickAdd, productCard } from '../components/productCard.js';

gsap.registerPlugin(Flip);

const params = new URLSearchParams(location.search);
let filter = ['set', 'hoodie', 'sirwal'].includes(params.get('type')) ? params.get('type') : 'all';
let sort = 'featured';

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
    return PRODUCTS.findIndex((p) => p.id === a.dataset.id) - PRODUCTS.findIndex((p) => p.id === b.dataset.id);
  });
  order.forEach((c) => grid.append(c));
  // filter
  let shown = 0;
  items.forEach((el) => {
    const visible = filter === 'all' || el.dataset.type === filter;
    el.hidden = !visible;
    if (visible) shown++;
  });
  $('[data-result-count]').textContent = shown;
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.filter === filter)));
  const url = new URL(location.href);
  filter === 'all' ? url.searchParams.delete('type') : url.searchParams.set('type', filter);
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
      ['all', 'set', 'hoodie', 'sirwal'].forEach((k) => {
        $(`[data-count-for="${k}"]`).textContent = k === 'all' ? live.length : live.filter((p) => p.type === k).length;
      });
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
      const next = new URL(a.href).searchParams.get('type');
      e.preventDefault();
      filter = ['set', 'hoodie', 'sirwal'].includes(next) ? next : 'all';
      apply(grid);
      $('[data-shop-bar]').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, true); // capture: runs before the page-wipe transition, which then sees defaultPrevented
    $('[data-sort]').addEventListener('change', (e) => {
      sort = e.target.value;
      apply(grid);
    });
    bindQuickAdd(grid, PRODUCTS);
    window.addEventListener('langchange', () => {
      render(grid);
      apply(grid, false);
    });
  },
  intro() {
    if (reduceMotion) return;
    gsap.from($$('.p-card:not([hidden])').slice(0, 8), { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.2 });
    gsap.from('.shop-big', { xPercent: -20, opacity: 0, duration: 1.4, ease: 'expo.out' });
  },
});
