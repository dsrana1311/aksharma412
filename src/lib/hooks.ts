import { setSmoothScrollPaused } from './smooth';
import { useEffect, useRef, useState, type RefObject } from 'react';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia(REDUCED_QUERY).matches;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const m = window.matchMedia(REDUCED_QUERY);
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatches(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/* ── Shared IntersectionObservers (one per option set) ─────────────── */

type Callback = (entry: IntersectionObserverEntry) => void;
const observers = new Map<string, { io: IntersectionObserver; callbacks: Map<Element, Callback> }>();

function observe(el: Element, cb: Callback, rootMargin: string, threshold: number) {
  const key = `${rootMargin}|${threshold}`;
  let o = observers.get(key);
  if (!o) {
    const callbacks = new Map<Element, Callback>();
    const io = new IntersectionObserver((entries) => entries.forEach((e) => callbacks.get(e.target)?.(e)), {
      rootMargin,
      threshold,
    });
    o = { io, callbacks };
    observers.set(key, o);
  }
  const entry = o;
  entry.callbacks.set(el, cb);
  entry.io.observe(el);
  return () => {
    entry.callbacks.delete(el);
    entry.io.unobserve(el);
  };
}

interface InViewOptions {
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}

/** True once the element has scrolled into view. */
export function useInView<T extends Element>({
  once = true,
  rootMargin = '0px 0px -10% 0px',
  threshold = 0,
}: InViewOptions = {}): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const stop = observe(
      el,
      (e) => {
        if (e.isIntersecting) {
          setInView(true);
          if (once) stop();
        } else if (!once) setInView(false);
      },
      rootMargin,
      threshold,
    );
    return stop;
  }, [once, rootMargin, threshold]);
  return [ref, inView];
}

/* ── One rAF-throttled scroll/resize loop shared by everything ─────── */

/**
 * A frame callback READS layout and returns a function that WRITES styles.
 * All reads of a frame run before any write, so one scroll frame costs at most
 * one layout, however many effects are listening (no read/write thrash).
 */
export type FrameRead = () => (() => void) | void;

const frameCallbacks = new Set<FrameRead>();
let ticking = false;
let listening = false;

function runFrame() {
  ticking = false;
  const writes: Array<() => void> = [];
  frameCallbacks.forEach((read) => {
    const write = read();
    if (write) writes.push(write);
  });
  writes.forEach((write) => write());
}

export function requestFrame() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(runFrame);
}

/** Calls `cb` on every animation frame in which the page scrolled or resized. */
export function useScrollFrame(cb: FrameRead) {
  const saved = useRef(cb);
  saved.current = cb;
  useEffect(() => {
    const fn: FrameRead = () => saved.current();
    frameCallbacks.add(fn);
    if (!listening) {
      listening = true;
      window.addEventListener('scroll', requestFrame, { passive: true });
      window.addEventListener('resize', requestFrame);
    }
    requestFrame();
    return () => {
      frameCallbacks.delete(fn);
    };
  }, []);
}

interface ScrollProgressOptions {
  /**
   * 'pass': 0 when the element's top meets the bottom of the screen, 1 when its bottom leaves the top.
   * 'enter': 0 when its top meets the bottom of the screen, 1 when its top reaches `end` (fraction from the top).
   */
  range?: 'pass' | 'enter';
  end?: number;
  /** Shapes the raw 0–1 progress (easing, sub-ranges). */
  map?: (p: number) => number;
  /** CSS custom property to write. */
  name?: string;
  /** Value used under reduced motion (the resting state). */
  rest?: number;
}

/**
 * Writes an element's progress through the screen to a CSS custom property, once per
 * scroll frame and only when it changes. The motion itself lives in CSS.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { range = 'pass', end = 0.3, map, name = '--sp', rest = 1 }: ScrollProgressOptions = {},
) {
  const last = useRef(-1);
  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    let p = rest;
    if (!prefersReducedMotion()) {
      const r = el.getBoundingClientRect();
      const h = viewportH();
      if (r.bottom < -h || r.top > 2 * h) return; // far off-screen: nothing to do
      p = range === 'pass' ? clamp((h - r.top) / (h + r.height)) : clamp((h - r.top) / (h * (1 - end)));
      if (map) p = map(p);
    }
    if (Math.abs(p - last.current) < 0.0008) return;
    last.current = p;
    return () => el.style.setProperty(name, p.toFixed(4));
  });
}

/** The section currently crossing the middle of the viewport. */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string>(ids[0]);
  const key = ids.join('|');
  useEffect(() => {
    const els = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-48% 0px -51% 0px', threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return active;
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/* ── Page scroll lock for dialogs ───────────────────────────────────── */

let locks = 0;
export function lockScroll(on: boolean) {
  locks = Math.max(0, locks + (on ? 1 : -1));
  document.documentElement.classList.toggle('is-locked', locks > 0);
  setSmoothScrollPaused(locks > 0);
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Read a motion token (e.g. "--dur-large") in milliseconds, so JS timing follows the CSS,
 *  including its shorter reduced-motion values. */
export function token(name: string): number {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (v.endsWith('ms')) return parseFloat(v);
  if (v.endsWith('s')) return parseFloat(v) * 1000;
  return parseFloat(v) || 0;
}

/**
 * Viewport height for scroll maths that does NOT jump when a phone's address bar
 * slides in or out mid-scroll (that resize changes innerHeight by ~60–100 px).
 * Updates only on a real size change: width change (rotation) or a large height change.
 */
let vh = typeof window !== 'undefined' ? window.innerHeight : 800;
let vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    if (window.innerWidth !== vw || Math.abs(window.innerHeight - vh) > 160) {
      vw = window.innerWidth;
      vh = window.innerHeight;
    }
  });
}
export const viewportH = () => vh;
