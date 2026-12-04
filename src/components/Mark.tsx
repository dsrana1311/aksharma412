import { cx } from '../lib/rich';

interface MarkProps {
  size?: number;
  className?: string;
  /** Slowly drift in and out of overlap. */
  breathing?: boolean;
}

/** The site's mark: two perspectives, and what appears where they overlap. */
export function Mark({ size = 24, className, breathing = false }: MarkProps) {
  return (
    <svg
      className={cx('mark', breathing && 'mark--breathing', className)}
      viewBox="0 0 40 24"
      width={(size * 40) / 24}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g className="mark__group">
        <circle className="mark__a" cx="14" cy="12" r="9.5" />
        <circle className="mark__b" cx="26" cy="12" r="9.5" />
      </g>
    </svg>
  );
}
