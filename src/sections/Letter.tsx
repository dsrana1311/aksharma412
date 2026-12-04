import { useEffect, useRef, useState } from 'react';
import { Mark } from '../components/Mark';
import letterText from '../content/letter.md?raw';
import { site } from '../content/site';
import { letterSection } from '../content/story';
import { prefersReducedMotion, token, wait } from '../lib/hooks';
import { cx, rich } from '../lib/rich';
import { scrollToElement } from '../lib/smooth';

/** Paragraphs are separated by blank lines. The first paragraph is the letter's heading. */
const blocks = letterText
  .replace(/\r\n/g, '\n')
  .split(/\n\s*\n/)
  .map((b) => b.replace(/\s*\n\s*/g, ' ').trim())
  .filter(Boolean);
const [heading, ...body] = blocks;

type Phase = 'closed' | 'opening' | 'open';

export function Letter() {
  const [phase, setPhase] = useState<Phase>('closed');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const previous = useRef<Phase>('closed');

  const open = async () => {
    if (phase !== 'closed') return;
    if (prefersReducedMotion()) {
      setPhase('open');
      return;
    }
    setPhase('opening');
    // seal → flap → paper rises → envelope steps aside (see .envelope__* in story-3.css)
    await wait(token('--dur-large') * 2);
    setPhase('open');
  };

  useEffect(() => {
    const was = previous.current;
    previous.current = phase;
    if (was === phase) return;
    if (phase === 'open') headingRef.current?.focus({ preventScroll: true });
    if (phase === 'closed' && was === 'open') {
      openButton.current?.focus({ preventScroll: true });
      const el = document.getElementById('letter');
      if (el) scrollToElement(el, !prefersReducedMotion());
    }
  }, [phase]);

  return (
    <section id="letter" className={cx('letter', `is-${phase}`)} aria-labelledby="letter-label" tabIndex={-1}>
      <p id="letter-label" className="letter__label">
        {letterSection.label}
      </p>

      {phase !== 'open' && (
        <div className="envelope-wrap">
          <div className="envelope" aria-hidden="true">
            <div className="envelope__back" />
            <div className="envelope__paper">
              <span className="envelope__paper-line">{heading}</span>
            </div>
            <div className="envelope__pocket" />
            <div className="envelope__flap">
              <span className="envelope__seal">
                <Mark size={26} />
              </span>
            </div>
            <p className="envelope__to">
              <span className="envelope__to-label">{letterSection.envelopeTo}</span> <span className="envelope__name">{site.recipient}</span>
            </p>
          </div>
          <button ref={openButton} type="button" className="letter__open" onClick={open} aria-disabled={phase === 'opening'}>
            {letterSection.openLabel}
          </button>
        </div>
      )}

      {phase === 'open' && (
        <article className="letter__sheet">
          {site.letterDate && <p className="letter__date">{site.letterDate}</p>}
          <h2 ref={headingRef} className="letter__heading" tabIndex={-1}>
            {rich(heading)}
          </h2>
          <div className="letter__body">
            {body.map((p, i) => (
              <p key={i} className={cx('letter__p', i === 0 && 'letter__p--first', i >= body.length - 2 && 'letter__p--close')}>
                {rich(p)}
              </p>
            ))}
          </div>
          {site.sender && <p className="letter__sign">— {site.sender}</p>}
          <button type="button" className="letter__fold" onClick={() => setPhase('closed')}>
            {letterSection.foldLabel}
          </button>
        </article>
      )}
    </section>
  );
}
