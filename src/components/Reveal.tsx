import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useInView } from '../lib/hooks';
import { cx, parseRich, plain, vars } from '../lib/rich';

interface RevealProps {
  as?: ElementType;
  className?: string;
  children?: ReactNode;
  /** Stagger index; each step adds ~90 ms. */
  delay?: number;
  variant?: 'rise' | 'fade' | 'print';
  style?: CSSProperties;
  id?: string;
}

/** Fades/rises its content in the first time it scrolls into view. */
export function Reveal({ as = 'div', className, children, delay = 0, variant = 'rise', style, id }: RevealProps) {
  const [ref, inView] = useInView<HTMLElement>();
  const Tag = as;
  return (
    <Tag
      ref={ref}
      id={id}
      className={className}
      data-reveal={variant}
      data-in={inView ? '' : undefined}
      style={{ ...vars({ '--d': delay }), ...style }}
    >
      {children}
    </Tag>
  );
}

interface SplitTextProps {
  text: string;
  as?: ElementType;
  className?: string;
  id?: string;
  /** Delay before the first word, in word-steps. */
  delay?: number;
  /** Render " / " in the text as line breaks. */
  lines?: boolean;
  /** Start immediately (used on the opening screen) instead of on scroll. */
  immediate?: boolean;
}

/**
 * A heading whose words rise out of a mask, one after another.
 * Screen readers get the plain sentence; the animated words are hidden from them.
 */
export function SplitText({ text, as = 'h2', className, id, delay = 0, lines = false, immediate = false }: SplitTextProps) {
  const [ref, inView] = useInView<HTMLElement>({ rootMargin: '0px 0px -6% 0px' });
  const Tag = as;
  const rows = lines ? text.split(/\s*\/\s*/) : [text];
  let n = delay;
  return (
    <Tag ref={ref} id={id} className={cx('split', (inView || immediate) && 'is-in', className)}>
      <span className="sr-only">{plain(rows.join(' '))}</span>
      <span aria-hidden="true" className="split__rows">
        {rows.map((row, ri) => (
          <span className="split__row" key={ri}>
            {parseRich(row).map((seg, si) => {
              const words = seg.text.split(/(\s+)/).filter((w) => w.length > 0);
              const content = words.map((w, wi) =>
                /^\s+$/.test(w) ? (
                  ' '
                ) : (
                  <span className="split__w" key={wi}>
                    <span className="split__i" style={vars({ '--i': n++ })}>
                      {w}
                    </span>
                  </span>
                ),
              );
              if (seg.em) return <em key={si}>{content}</em>;
              if (seg.mark) return <mark key={si}>{content}</mark>;
              return <span key={si}>{content}</span>;
            })}
          </span>
        ))}
      </span>
    </Tag>
  );
}
