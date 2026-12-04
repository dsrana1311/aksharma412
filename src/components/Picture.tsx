import { forwardRef, useState, type ReactNode, type Ref } from 'react';
import type { Photo } from '../content/types';
import { imageSrcSet, imageUrl } from '../lib/photos';
import { cx } from '../lib/rich';
import { PhotoPlaceholder } from './Print';

interface PictureProps {
  photo: Photo;
  className?: string;
  /** Responsive sizes hint for the browser's choice between the full and @900 copies. */
  sizes?: string;
  /** Load straight away with high priority (first screen only). */
  priority?: boolean;
  onOpen?: (origin: HTMLElement) => void;
  /** Extra layers drawn over the photograph (gradients, keylines…). */
  children?: ReactNode;
}

/**
 * An unframed photograph that fills its box (object-fit: cover), fades in once decoded,
 * and opens the full-screen view when tapped. The box's size and shape come from CSS.
 */
export const Picture = forwardRef<HTMLElement, PictureProps>(function Picture(
  { photo, className, sizes = '100vw', priority = false, onOpen, children },
  ref,
) {
  const src = imageUrl(photo.file);
  const [loaded, setLoaded] = useState(false);

  const inner = (
    <>
      {src ? (
        <img
          className={cx('pic__img', loaded && 'is-loaded')}
          src={src}
          srcSet={imageSrcSet(photo.file)}
          sizes={sizes}
          alt={onOpen ? '' : photo.alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          draggable={false}
          style={{ objectPosition: photo.focus }}
          onLoad={() => setLoaded(true)}
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setLoaded(true);
          }}
        />
      ) : (
        <PhotoPlaceholder file={photo.file} seed={photo.id} />
      )}
      {children}
    </>
  );

  if (onOpen) {
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type="button"
        className={cx('pic', className)}
        aria-label={`View larger: ${photo.alt}`}
        onClick={(e) => onOpen(e.currentTarget)}
      >
        {inner}
      </button>
    );
  }
  return (
    <span ref={ref as Ref<HTMLSpanElement>} className={cx('pic', className)}>
      {inner}
    </span>
  );
});
