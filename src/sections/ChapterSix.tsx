import { Fragment, useEffect, useRef, useState } from 'react';
import { Epicycles, useFourierData, type EpicyclesHandle } from '../components/Epicycles';
import { useLightbox } from '../components/Lightbox';
import { Picture } from '../components/Picture';
import { PhotoPlaceholder } from '../components/Print';
import { Reveal, SplitText } from '../components/Reveal';
import { site } from '../content/site';
import { chapterSix } from '../content/story';
import type { Photo } from '../content/types';
import { throwConfetti } from '../lib/confetti';
import { clamp, easeInOut, useInView, useMediaQuery, useReducedMotion, useScrollProgress } from '../lib/hooks';
import { imageSrcSet, imageUrl, photosFor } from '../lib/photos';
import { cx, rich, vars } from '../lib/rich';

// "Happy Birthday!" as glyph outlines in Fraunces italic, traced by circles (scripts/fourier).
const loadWide = () => import('../content/fourier/birthday-wide.json');
const loadStacked = () => import('../content/fourier/birthday-stacked.json');
const BIRTHDAY_DRAW = 6500;

export function ChapterSix() {
  const closing = photosFor('chapter-06');
  const lb = useLightbox(closing, 'Closing photograph');
  const horizon = photosFor('horizon')[0];
  const horizonLb = useLightbox(horizon ? [horizon] : [], 'Looking ahead');
  const [bdayRef, bdayIn] = useInView<HTMLDivElement>({ threshold: 0.6, rootMargin: '0px' });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const machine = useRef<EpicyclesHandle>(null);
  const narrow = useMediaQuery('(max-width: 640px)');
  // off (site.drawnInCircles): nothing loads and the typeset title below is used, as before
  const art = useFourierData(site.drawnInCircles ? (narrow ? loadStacked : loadWide) : null);
  const reduced = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const thrown = useRef(false);

  const celebrate = () => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (r) throwConfetti(r.left + r.width / 2, r.top + r.height * 0.45);
  };

  // Without the drawing (still loading), the typeset title rises in and celebrates as before.
  useEffect(() => {
    if (!bdayIn || art) return;
    const t = setTimeout(() => {
      thrown.current = true;
      celebrate();
    }, 650);
    return () => clearTimeout(t);
  }, [bdayIn, art]);

  // With it: the confetti waits until the circles have finished writing and the ink is in.
  useEffect(() => {
    if (!drawn || thrown.current || !bdayIn) return;
    thrown.current = true;
    const t = setTimeout(celebrate, 420);
    return () => clearTimeout(t);
  }, [drawn, bdayIn]);

  const press = () => {
    if (!reduced) navigator.vibrate?.([12, 40, 18]);
    if (art && !drawn && !reduced) machine.current?.finish(); // pressing skips to the inked title
    else celebrate();
  };

  const [p0, p1, p2, ...later] = chapterSix.paragraphs;

  return (
    <section id="chapter-06" className="chapter ch06" aria-labelledby="ch06-title" tabIndex={-1}>
      <header className="ch06__head">
        <p className="chapter-num ch06__num" aria-hidden="true">
          05
        </p>
        <SplitText as="h2" id="ch06-title" className="ch06__title" text={chapterSix.title} lines />
      </header>

      <div className="ch06__body">
        <div className="ch06__text">
          {[p0, p1].filter(Boolean).map((p, i) => (
            <Reveal as="p" key={i} delay={i} className="ch06__p">
              {rich(p)}
            </Reveal>
          ))}
          {/* with the horizon photograph, the wish moves onto it (below) */}
          {p2 && !horizon && (
            <Reveal as="p" className="ch06__glad">
              {rich(p2)}
            </Reveal>
          )}
        </div>
        {closing.map((photo, i) => (
          <Arch key={photo.id} photo={photo} onOpen={(el) => lb.open(i, el)} />
        ))}
        {later.length > 0 && (
          <div className="ch06__later">
            {later.map((p, i) => (
              <Reveal as="p" key={i} delay={i} className={cx('ch06__p', i === later.length - 1 && 'ch06__p--last')}>
                {rich(p)}
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {horizon && <Horizon photo={horizon} wish={p2} onOpen={(el) => horizonLb.open(0, el)} />}

      <div ref={bdayRef} className={cx('ch06__bday', bdayIn && 'is-in', art && 'has-art', (drawn || !art) && 'is-drawn')}>
        <h3 className="ch06__bday-title">
          <button ref={buttonRef} type="button" className="ch06__bday-button" onClick={press}>
            {art ? (
              <span className="ch06__art" style={vars({ '--ratio': `${art.width} / ${art.height}` })} aria-hidden="true">
                <svg className="ch06__ink" viewBox={`0 0 ${art.width} ${art.height}`} focusable="false">
                  {art.glyphs?.map((g, i, all) => (
                    <path key={i} d={g.d} className={cx('ch06__glyph', i === all.length - 1 && 'ch06__glyph--end')} style={vars({ '--i': i })} />
                  ))}
                </svg>
                <Epicycles
                  key={narrow ? 'stacked' : 'wide'}
                  ref={machine}
                  data={art}
                  duration={BIRTHDAY_DRAW}
                  start={bdayIn}
                  instant={reduced || drawn}
                  lineWidth={1.4}
                  className="ch06__epi"
                  onDone={() => setDrawn(true)}
                />
              </span>
            ) : (
              chapterSix.birthday.split(' ').map((word, w, words) => {
                const start = words.slice(0, w).reduce((n, x) => n + x.length + 1, 0);
                const lastWord = w === words.length - 1;
                return (
                  <Fragment key={w}>
                    <span className="ch06__word" aria-hidden="true">
                      {word.split('').map((ch, i) => (
                        <span
                          key={i}
                          className={cx('ch06__letter', lastWord && i === word.length - 1 && 'ch06__letter--end')}
                          style={{ ['--i' as string]: start + i }}
                        >
                          {ch}
                        </span>
                      ))}
                    </span>
                    {lastWord ? null : ' '}
                  </Fragment>
                );
              })
            )}
            <span className="sr-only">{chapterSix.birthday}</span>
          </button>
        </h3>
        <p className="ch06__toast">{rich(chapterSix.toast)}</p>
      </div>
      {lb.element}
      {horizonLb.element}
    </section>
  );
}

/**
 * The most recent photograph, shown large and unframed: looking out at the horizon,
 * with the wish for the year ahead set beside it (over it, on a phone).
 */
function Horizon({ photo, wish, onOpen }: { photo: Photo; wish?: string; onOpen: (origin: HTMLElement) => void }) {
  const src = imageUrl(photo.file);
  const [loaded, setLoaded] = useState(false);
  const [ref, inView] = useInView<HTMLElement>({ rootMargin: '0px 0px -20% 0px' });
  return (
    <figure ref={ref} className={cx('horizon', inView && 'is-in')}>
      <button type="button" className="horizon__photo" onClick={(e) => onOpen(e.currentTarget)} aria-label={`View larger: ${photo.alt}`}>
        {src ? (
          <img
            className={cx('horizon__img', loaded && 'is-loaded')}
            src={src}
            srcSet={imageSrcSet(photo.file)}
            sizes="(max-width: 760px) 100vw, 55vw"
            alt=""
            loading="lazy"
            decoding="async"
            style={{ objectPosition: photo.focus }}
            onLoad={() => setLoaded(true)}
            ref={(img) => {
              if (img?.complete && img.naturalWidth) setLoaded(true);
            }}
          />
        ) : (
          <PhotoPlaceholder file={photo.file} seed={photo.id} />
        )}
      </button>
      {wish && (
        <figcaption className="horizon__text">
          <span className="horizon__wish">{rich(wish)}</span>
        </figcaption>
      )}
    </figure>
  );
}

/** Scroll progress → zoom: 0 = close on the treetops, 1 = the whole tree, and her at its foot. */
const archZoom = (p: number) => easeInOut(clamp((p - 0.12) / 0.5));

/**
 * The giant tree, edge to edge on a phone. It opens close on the canopy; as she scrolls
 * it slowly pulls back until the small figure at the foot of the tree, arms wide, comes into view.
 */
function Arch({ photo, onOpen }: { photo: Photo; onOpen: (origin: HTMLElement) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, { range: 'pass', map: archZoom, name: '--z' });
  return (
    <Reveal variant="fade" className="ch06__arch">
      <div ref={ref} className="arch">
        <Picture photo={photo} className="arch__pic" sizes="(max-width: 760px) 100vw, 66vh" onOpen={onOpen} />
      </div>
    </Reveal>
  );
}
