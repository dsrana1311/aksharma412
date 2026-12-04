import { useEffect, useRef, useState } from 'react';
import type { Photo } from '../content/types';
import { prefersReducedMotion, useInView } from '../lib/hooks';
import { imageSrcSet, imageUrl } from '../lib/photos';
import { cx, vars } from '../lib/rich';
import { PhotoPlaceholder } from './Print';

interface PhotoStackProps {
  photos: Photo[];
  /** Tap on the top photograph: open it full screen. */
  onOpen: (index: number, origin: HTMLElement) => void;
}

/** Each print keeps its own slight angle as it moves through the pile. */
const TILTS = [-2.6, 3.1, -1.4, 2.2, -3.4, 1.6];
const THROW_MS = 380;
/** Prints this deep or shallower get their image: three are visible, the fourth loads ahead, hidden. */
const LOAD_DEPTH = 3;

/**
 * A small pile of prints, like photographs passed across a table: swipe (or drag) the top
 * one away and it goes to the back of the pile; tap it to see it full screen.
 * Vertical swipes still scroll the page (touch-action: pan-y).
 */
export function PhotoStack({ photos, onOpen }: PhotoStackProps) {
  const [order, setOrder] = useState(() => photos.map((_, i) => i)); // order[0] is on top
  const [thrown, setThrown] = useState<{ id: number; dir: 1 | -1 } | null>(null);
  const [rootRef, inView] = useInView<HTMLDivElement>({ rootMargin: '0px 0px -30% 0px' });
  const [hintId, setHintId] = useState<number | null>(null); // the one card that does the nudge
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<{ x: number; y: number; t: number; id: number; moved: boolean } | null>(null);
  // Only the prints near the top download their image. The rest wait until they come up the pile,
  // so a long pile costs no more on first load than a short one. Once loaded, an image stays.
  const fetched = useRef(new Set<string>());

  useEffect(() => setOrder(photos.map((_, i) => i)), [photos.length]);

  // One small nudge the first time the pile comes into view, to show it can be moved.
  useEffect(() => {
    if (!inView || hintId !== null || photos.length < 2 || prefersReducedMotion()) return;
    const t = setTimeout(() => setHintId(order[0]), 700);
    return () => clearTimeout(t);
  }, [inView, hintId, photos.length, order]);

  const top = order[0];

  const throwTop = (dir: 1 | -1) => {
    if (thrown || photos.length < 2) return;
    navigator.vibrate?.(8);
    const hadFocus = document.activeElement === cards.current[top];
    const next = order[1];
    const settle = () => {
      setOrder((o) => [...o.slice(1), o[0]]);
      // keyboard users keep their place: focus moves to the print now on top
      if (hadFocus) requestAnimationFrame(() => cards.current[next]?.focus({ preventScroll: true }));
    };
    if (prefersReducedMotion()) return settle();
    setThrown({ id: top, dir });
    setTimeout(() => {
      settle();
      setThrown(null);
    }, THROW_MS);
  };

  const setDrag = (el: HTMLElement, dx: number) => {
    el.style.setProperty('--dx', `${dx}px`);
    el.style.setProperty('--drot', `${dx * 0.05}deg`);
  };

  return (
    <div ref={rootRef} className={cx('stack', inView && 'is-in')}>
      <div className="stack__pile" style={vars({ '--n': photos.length })}>
        {photos.map((photo, id) => {
          const depth = order.indexOf(id);
          const isTop = depth === 0;
          if (depth <= LOAD_DEPTH) fetched.current.add(photo.id);
          const src = fetched.current.has(photo.id) ? imageUrl(photo.file) : null;
          const isThrown = thrown?.id === id;
          return (
            <button
              key={photo.id}
              ref={(el) => void (cards.current[id] = el)}
              type="button"
              tabIndex={isTop ? 0 : -1}
              inert={!isTop}
              aria-label={`View larger: ${photo.alt}`}
              className={cx('stack__card', isTop && 'is-top', isThrown && 'is-thrown', hintId === id && 'is-hinting')}
              style={vars({
                '--depth': depth,
                '--tilt': `${TILTS[id % TILTS.length]}deg`,
                '--dir': isThrown ? thrown!.dir : 0,
                zIndex: isThrown ? photos.length + 1 : photos.length - depth,
              })}
              onPointerDown={(e) => {
                if (!isTop || thrown) return;
                drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), id, moved: false };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== id) return;
                const dx = e.clientX - d.x;
                if (!d.moved && Math.abs(dx) < 6) return;
                if (!d.moved) {
                  d.moved = true;
                  e.currentTarget.classList.add('is-dragging');
                }
                setDrag(e.currentTarget, dx);
              }}
              onPointerUp={(e) => {
                const d = drag.current;
                drag.current = null;
                const el = e.currentTarget;
                el.classList.remove('is-dragging');
                if (!d || d.id !== id) return;
                const dx = e.clientX - d.x;
                if (!d.moved) {
                  onOpen(id, el);
                  return;
                }
                const speed = Math.abs(dx) / Math.max(1, performance.now() - d.t);
                if (Math.abs(dx) > el.offsetWidth * 0.22 || speed > 0.55) {
                  throwTop(dx < 0 ? -1 : 1);
                  // the throw starts from where the finger let go, then the drag offset is cleared
                  requestAnimationFrame(() => setDrag(el, 0));
                } else {
                  setDrag(el, 0);
                }
              }}
              onPointerCancel={(e) => {
                drag.current = null;
                e.currentTarget.classList.remove('is-dragging');
                setDrag(e.currentTarget, 0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') throwTop(1);
                if (e.key === 'ArrowLeft') throwTop(-1);
              }}
              onClick={(e) => {
                // keyboard activation (Enter/Space) arrives as a click with no pointer
                if (e.detail === 0) onOpen(id, e.currentTarget);
              }}
            >
              <span className="stack__frame">
                {src ? (
                  <img
                    className="stack__img"
                    src={src}
                    srcSet={imageSrcSet(photo.file)}
                    sizes="(max-width: 760px) 86vw, 34rem"
                    alt=""
                    loading="lazy"
                    fetchPriority={isTop ? 'auto' : 'low'}
                    decoding="async"
                    draggable={false}
                    style={{ objectPosition: photo.focus }}
                  />
                ) : depth <= LOAD_DEPTH ? (
                  <PhotoPlaceholder file={photo.file} seed={photo.id} />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {photos.length > 1 && (
        <div className="stack__controls">
          <span className="stack__hint" aria-hidden="true">
            Swipe
          </span>
          <span className="stack__dots" aria-hidden="true">
            {photos.map((_, id) => (
              <i key={id} className={cx(id === top && 'is-on')} />
            ))}
          </span>
          <button type="button" className="stack__next" onClick={() => throwTop(-1)} aria-label="Next photograph">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
