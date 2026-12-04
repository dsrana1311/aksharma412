import type { CollectionItem } from '../content/types';
import { imageUrl } from '../lib/photos';
import { cx } from '../lib/rich';

interface BookParcelProps {
  item: CollectionItem;
  /** Unwrapped: the paper is off and the cover shows. Toggling it plays the unwrap (or re-wrap). */
  open: boolean;
  /** Written on the tag, e.g. "iii". */
  numeral: string;
  className?: string;
}

/**
 * A book wrapped in paper printed with the two-circle mark, tied with striped string and
 * a numbered tag. Underneath is the real cover (or a plain coloured one if there is no image).
 * Everything is sized in container units, so the same parcel works on the shelf and up close.
 * Purely visual: the button around it carries the label.
 */
export function BookParcel({ item, open, numeral, className }: BookParcelProps) {
  const img = imageUrl(item.image);
  return (
    <span className={cx('parcel', `parcel--${item.color ?? 'sand'}`, open && 'is-open', className)} aria-hidden="true">
      <span className={cx('parcel__book', !img && `parcel__book--plain spine--${item.color ?? 'plum'}`)}>
        {img ? (
          <img src={img} alt="" loading="lazy" decoding="async" draggable={false} />
        ) : (
          <>
            <span className="parcel__plain-title">{item.title}</span>
            {item.subtitle && <span className="parcel__plain-author">{item.subtitle}</span>}
          </>
        )}
      </span>
      <span className="parcel__wrap">
        <span className="parcel__flap parcel__flap--l" />
        <span className="parcel__flap parcel__flap--r" />
        <span className="parcel__twine parcel__twine--v" />
        <span className="parcel__twine parcel__twine--h" />
        <span className="parcel__tag">
          <span className="parcel__tag-no">{numeral}</span>
        </span>
        <svg className="parcel__bow" viewBox="0 0 64 44" focusable="false">
          <g className="parcel__bow-edge">
            <path d="M32 20C22 5 5 6 8 16c2 9 16 8 24 4M32 20c10-15 27-14 24-4-2 9-16 8-24 4M32 20c-4 8-8 14-15 21M32 20c4 8 9 13 16 19" />
          </g>
          <g className="parcel__bow-face">
            <path d="M32 20C22 5 5 6 8 16c2 9 16 8 24 4M32 20c10-15 27-14 24-4-2 9-16 8-24 4M32 20c-4 8-8 14-15 21M32 20c4 8 9 13 16 19" />
          </g>
          <circle className="parcel__bow-knot" cx="32" cy="20" r="4.4" />
        </svg>
      </span>
    </span>
  );
}
