import { useState, type CSSProperties } from 'react';
import type { Photo } from '../content/types';
import { imageSrcSet, imageUrl, stampOf } from '../lib/photos';
import { cx, vars } from '../lib/rich';

interface PrintProps {
  photo: Photo;
  /** "Pl. 3" etc. */
  label?: string;
  onOpen?: (origin: HTMLElement) => void;
  /** Load eagerly with high priority (opening photo only). */
  priority?: boolean;
  /** Override the crop, e.g. "1/1" for the gallery grid. */
  aspect?: string;
  showCaption?: boolean;
  stamp?: boolean;
  className?: string;
  style?: CSSProperties;
  sizes?: string;
}

/** A photograph presented as a physical print: white border, optional film date stamp. */
export function Print({
  photo,
  label,
  onOpen,
  priority = false,
  aspect,
  showCaption = true,
  stamp = true,
  className,
  style,
  sizes,
}: PrintProps) {
  const src = imageUrl(photo.file);
  const [loaded, setLoaded] = useState(false);
  const stampText = stamp ? stampOf(photo.date) : '';

  const frame = (
    <span className={cx('print__frame', src && loaded && 'is-loaded')} style={vars({ '--aspect': aspect ?? photo.aspect ?? '4/5' })}>
      {src ? (
        <span className="print__clip">
          <img
            className="print__img"
            src={src}
            srcSet={imageSrcSet(photo.file)}
            alt={onOpen ? '' : photo.alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'high' : 'auto'}
            sizes={sizes ?? '(max-width: 760px) 90vw, 45vw'}
            style={{ objectPosition: photo.focus }}
            onLoad={() => setLoaded(true)}
            ref={(img) => {
              if (img?.complete && img.naturalWidth) setLoaded(true);
            }}
          />
        </span>
      ) : (
        <PhotoPlaceholder file={photo.file} seed={photo.id} />
      )}
      {stampText && (
        <span className="print__stamp" aria-hidden="true">
          {stampText}
        </span>
      )}
    </span>
  );

  const name = photo.caption.startsWith('[') ? photo.alt : photo.caption;

  return (
    <figure className={cx('print', className)} style={style}>
      {onOpen ? (
        <button
          type="button"
          className="print__button"
          aria-label={`View larger: ${name || 'photograph'}${src ? '' : ' (placeholder)'}`}
          onClick={(e) => onOpen(e.currentTarget)}
        >
          {frame}
        </button>
      ) : (
        frame
      )}
      {showCaption && label && (
        <figcaption className="print__caption">
          <span className="print__label">{label}</span>
        </figcaption>
      )}
    </figure>
  );
}

const TINTS = ['sage', 'lavender', 'terracotta', 'sand', 'butter'];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Clearly labelled stand-in until the real photograph is added. */
export function PhotoPlaceholder({ file, seed, compact = false }: { file?: string; seed: string; compact?: boolean }) {
  const h = hash(seed);
  const tint = TINTS[h % TINTS.length];
  const sunX = 30 + (h % 40);
  const sunY = 26 + (h % 18);
  return (
    <span className={cx('ph', `ph--${tint}`, compact && 'ph--compact')} role="img" aria-label="Placeholder — photograph to be added">
      <svg className="ph__art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx={sunX} cy={sunY} r="11" className="ph__sun" />
        <path d="M0 66 Q 25 60 50 66 T 100 64 V100 H0Z" className="ph__band ph__band--1" />
        <path d="M0 76 Q 30 71 60 77 T 100 75 V100 H0Z" className="ph__band ph__band--2" />
        <path d="M0 86 Q 35 82 70 87 T 100 86 V100 H0Z" className="ph__band ph__band--3" />
      </svg>
      <span className="ph__text">
        <span className="ph__label">Photograph to come</span>
        {file && !compact && <span className="ph__file">public/images/{file}</span>}
      </span>
    </span>
  );
}
