import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// One shared Lenis instance for the page (null when smooth scrolling is off)
let instance = null;

export const getLenis = () => instance;

export function startLenis() {
  if (instance) return instance;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  instance = new Lenis({
    autoRaf: true,
    lerp: 0.09,
    // Share the CSS scroll padding with native hash navigation.
    anchors: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });
  // pause while the loader, the mobile menu or a video popup holds the page
  const root = document.documentElement;
  const sync = () => {
    const hold = ['is-loading', 'menu-open', 'modal-open'].some((c) => root.classList.contains(c));
    if (hold) instance.stop();
    else instance.start();
  };
  sync();
  const mo = new MutationObserver(sync);
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  instance.__mo = mo;
  window.__lenis = instance; // handy from the console
  return instance;
}

export function stopLenis() {
  if (!instance) return;
  instance.__mo?.disconnect();
  delete window.__lenis;
  instance.destroy();
  instance = null;
}

/** Scroll to a y position (or element), smoothly through Lenis when it is on. */
export function scrollToY(y, { immediate = false } = {}) {
  if (instance) instance.scrollTo(y, { immediate, force: true });
  else window.scrollTo({ top: typeof y === 'number' ? y : 0, behavior: immediate ? 'auto' : 'smooth' });
}
