/*
 * Smooth wheel scrolling (desktop only), via Lenis.
 *
 * - Mouse wheels get inertia: each notch glides instead of jumping 100 px.
 * - Touch devices keep the browser's own momentum scrolling. iOS and Android
 *   already scroll smoothly, and replacing that with script makes it feel worse.
 * - Off under prefers-reduced-motion and inside dialogs.
 * - The page still scrolls natively underneath (window.scrollY is real), so the
 *   scroll-linked figures, IntersectionObservers and keyboard/scrollbar all work.
 */
import Lenis from 'lenis';

let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (lenis || typeof window === 'undefined') return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduce) return;

  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.085, // lower = longer glide; 0.085 is close to Safari's native trackpad feel
    wheelMultiplier: 0.9,
    smoothWheel: true,
    syncTouch: false,
    // Sideways swipes (the cabinet drawer) pass through to the browser untouched.
    gestureOrientation: 'vertical',
    prevent: (node) => !!node.closest('dialog, [data-lenis-prevent]'),
  });
  document.documentElement.classList.add('has-smooth');
}

/** Scroll the page to an element, gliding where smooth scrolling is on. */
export function scrollToElement(el: HTMLElement, smooth: boolean) {
  if (lenis && smooth) {
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    lenis.scrollTo(el, {
      offset: -pad,
      duration: 1.3,
      easing: (t) => 1 - Math.pow(1 - t, 4), // ease-out quart: quick start, long soft landing
    });
    return;
  }
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

/** Freeze or release wheel scrolling while a dialog is open. */
export function setSmoothScrollPaused(paused: boolean) {
  if (!lenis) return;
  if (paused) lenis.stop();
  else lenis.start();
}
