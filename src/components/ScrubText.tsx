import { useRef, type ElementType } from 'react';
import { clamp, useScrollFrame, viewportH } from '../lib/hooks';
import { cx, parseRich, vars } from '../lib/rich';

interface ScrubTextProps {
  text: string;
  as?: ElementType;
  className?: string;
  /** Viewport fraction (from the top) where lighting starts and where it finishes. */
  from?: number;
  to?: number;
  /** Called once the last word is lit, and again if it dims. */
  onDone?: (done: boolean) => void;
}

/**
 * Text whose words light up one after another as it scrolls up the screen,
 * tied to the scroll position (scroll back and they dim again).
 * The words stay real text, so screen readers and copy-paste see one sentence.
 * Only opacity changes, through one custom property per paragraph.
 */
export function ScrubText({ text, as = 'p', className, from = 0.9, to = 0.45, onDone }: ScrubTextProps) {
  const ref = useRef<HTMLElement>(null);
  const last = useRef(-1);
  const done = useRef(false);
  const Tag = as;

  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = viewportH();
    // 0 when the top of the text reaches `from`, 1 when its middle reaches `to`.
    const p = clamp((vh * from - r.top) / (vh * (from - to) + r.height / 2));
    const q = Math.round(p * 200) / 200;
    if (q === last.current) return;
    last.current = q;
    return () => {
      el.style.setProperty('--p', String(q));
      const isDone = q >= 0.98;
      if (isDone !== done.current) {
        done.current = isDone;
        el.classList.toggle('is-lit', isDone);
        onDone?.(isDone);
      }
    };
  });

  let n = 0;
  const parts = parseRich(text).map((seg, si) => {
    const words = seg.text.split(/(\s+)/).filter(Boolean);
    const content = words.map((w, wi) =>
      /^\s+$/.test(w) ? (
        ' '
      ) : (
        <span className="scrub__w" key={wi} style={vars({ '--i': n++ })}>
          {w}
        </span>
      ),
    );
    if (seg.em) return <em key={si}>{content}</em>;
    if (seg.mark) return <mark key={si}>{content}</mark>;
    return <span key={si}>{content}</span>;
  });

  return (
    <Tag ref={ref} className={cx('scrub', className)} style={vars({ '--n': n })}>
      {parts}
    </Tag>
  );
}
