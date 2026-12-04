import { useCallback, useRef, useState, type RefObject } from 'react';
import type { Photo } from '../content/types';
import { prefersReducedMotion, token } from '../lib/hooks';
import { imageSrcSet, imageUrl } from '../lib/photos';
import { CloseButton, Modal } from './Modal';
import { PhotoPlaceholder } from './Print';

interface LightboxState {
  index: number;
  origin: HTMLElement | null;
}

/** State + element for a full-screen photo viewer that expands from the clicked print. */
export function useLightbox(photos: Photo[], title: string) {
  const [state, setState] = useState<LightboxState | null>(null);
  const open = useCallback((index: number, origin: HTMLElement) => setState({ index, origin }), []);
  const element = (
    <Lightbox photos={photos} state={state} title={title} onIndex={(index) => setState((s) => (s ? { ...s, index } : s))} onClose={() => setState(null)} />
  );
  return { open, element };
}

interface LightboxProps {
  photos: Photo[];
  state: LightboxState | null;
  title: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'; // --ease-out
const EASE_IN = 'cubic-bezier(0.55, 0, 1, 0.45)'; // --ease-in

/** Vector that moves/scales `from` onto `to` (both DOMRects). */
function flip(from: DOMRect, to: DOMRect) {
  const s = from.width / Math.max(1, to.width);
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${s})`;
}

function Lightbox({ photos, state, title, onIndex, onClose }: LightboxProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<HTMLElement | null>(null);
  const startIndex = useRef(0);
  if (state) originRef.current = state.origin;
  if (state && !stageRef.current) startIndex.current = state.index;

  const onEnter = useCallback(() => {
    const stage = stageRef.current;
    const origin = originRef.current;
    if (!stage || !origin || prefersReducedMotion()) return;
    const run = () => {
      const to = stage.getBoundingClientRect();
      if (!to.width) return;
      stage.animate([{ transform: flip(origin.getBoundingClientRect(), to), opacity: 0.35 }, { transform: 'none', opacity: 1 }], {
        duration: token('--dur-large'),
        easing: EASE,
      });
    };
    const img = stage.querySelector('img');
    if (!img || (img.complete && img.naturalWidth)) run();
    else img.addEventListener('load', run, { once: true });
  }, []);

  const onExit = useCallback(() => {
    const stage = stageRef.current;
    const origin = originRef.current;
    if (!stage || !origin || prefersReducedMotion()) return;
    const from = origin.getBoundingClientRect();
    const onScreen = from.bottom > 0 && from.top < innerHeight;
    // Only fly back if we're still looking at the photo we opened.
    if (!onScreen || startIndex.current !== Number(stage.dataset.index)) return;
    return stage.animate([{ transform: 'none', opacity: 1 }, { transform: flip(from, stage.getBoundingClientRect()), opacity: 0.2 }], {
      duration: token('--dur-large-exit'),
      easing: EASE_IN,
      fill: 'forwards',
    }).finished;
  }, []);

  return (
    <Modal open={!!state} onClose={onClose} label={title} className="lightbox" onEnter={onEnter} onExit={onExit}>
      {state && <LightboxBody photos={photos} index={state.index} onIndex={onIndex} stageRef={stageRef} />}
    </Modal>
  );
}

function LightboxBody({
  photos,
  index,
  onIndex,
  stageRef,
}: {
  photos: Photo[];
  index: number;
  onIndex: (i: number) => void;
  stageRef: RefObject<HTMLDivElement | null>;
}) {
  const photo = photos[index];
  const src = imageUrl(photo.file);
  const many = photos.length > 1;
  const go = (d: number) => onIndex((index + d + photos.length) % photos.length);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  return (
    <div
      className="lightbox__layout"
      data-scrim
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <div className="lightbox__top">
        <span className="lightbox__count" aria-live="polite">
          {many ? `${index + 1} / ${photos.length}` : ''}
        </span>
        <CloseButton className="lightbox__close" />
      </div>

      <div
        className="lightbox__stage"
        data-scrim
        onPointerDown={(e) => (touch.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t || !many) return;
          const dx = e.clientX - t.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - t.y)) {
            swiped.current = true;
            go(dx < 0 ? 1 : -1);
          }
        }}
        onClickCapture={(e) => {
          if (swiped.current) {
            swiped.current = false;
            e.stopPropagation();
          }
        }}
      >
        <div ref={stageRef} className="lightbox__photo" data-index={index} key={photo.id}>
          {src ? (
            <img src={src} srcSet={imageSrcSet(photo.file)} sizes="100vw" alt={photo.alt} className="lightbox__img" decoding="async" draggable={false} />
          ) : (
            <span className="lightbox__ph" style={{ aspectRatio: photo.aspect ?? '4/5' }}>
              <PhotoPlaceholder file={photo.file} seed={photo.id} />
            </span>
          )}
        </div>
      </div>

      <div className="lightbox__bottom">
        {many && (
          <button type="button" className="lightbox__nav" onClick={() => go(-1)} aria-label="Previous photograph">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        )}
        {/* no captions: the photographs speak for themselves */}
        <span className="lightbox__caption" aria-hidden="true" />
        {many && (
          <button type="button" className="lightbox__nav" onClick={() => go(1)} aria-label="Next photograph">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
