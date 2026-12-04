import { useRef, useState } from 'react';
import { sections } from '../content/story';
import { site } from '../content/site';
import { prefersReducedMotion, useScrollFrame } from '../lib/hooks';
import { toggleMusic, useMusic } from '../lib/music';
import { cx } from '../lib/rich';
import { scrollToElement } from '../lib/smooth';
import { Mark } from './Mark';
import { CloseButton, Modal, useModalClose } from './Modal';

const navSections = sections.filter((s) => s.nav);

/** Scroll to a section and move keyboard focus there. */
export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToElement(el, !prefersReducedMotion());
  el.focus({ preventScroll: true });
  history.replaceState(null, '', `#${id}`);
}

const SCROLL_TIMELINE = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');

export function SiteChrome({ active }: { active: string }) {
  const [contentsOpen, setContentsOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const music = useMusic();
  const current = sections.find((s) => s.id === active) ?? sections[0];
  const railActive = current.nav ? current.id : 'chapter-02';

  useScrollFrame(() => {
    const y = scrollY;
    // CSS scroll() timeline drives the bar where supported (compositor, no JS per frame).
    const max = SCROLL_TIMELINE ? 0 : document.documentElement.scrollHeight - innerHeight;
    return () => {
      if (!SCROLL_TIMELINE && barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      document.documentElement.classList.toggle('is-scrolled', y > 48);
    };
  });

  return (
    <>
      <header className="chrome">
        <div className="chrome__progress" aria-hidden="true">
          <div ref={barRef} className="chrome__bar" />
        </div>
        <a
          href="#opening"
          className="chrome__home"
          onClick={(e) => {
            e.preventDefault();
            goTo('opening');
          }}
        >
          <Mark size={18} />
          <span className="chrome__title">{site.title}</span>
          <span className="sr-only"> — back to the beginning</span>
        </a>
        <p className="chrome__now" aria-hidden="true">
          {current.label !== '·' && <span className="chrome__now-label">{current.label}</span>}
          <span className="chrome__now-title" key={current.id}>
            {current.title}
          </span>
        </p>
        <button
          type="button"
          className={cx('chrome__sound', music.enabled && 'is-on')}
          data-sound-toggle
          data-playing={music.playing || undefined}
          aria-pressed={music.enabled}
          onClick={toggleMusic}
        >
          <span className="chrome__sound-icon" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="chrome__sound-label">Music</span>
        </button>
        <button type="button" className="chrome__contents" aria-haspopup="dialog" onClick={() => setContentsOpen(true)}>
          <span>Contents</span>
          <span className="chrome__burger" aria-hidden="true" />
        </button>
      </header>

      <nav className="rail" aria-label="Chapters">
        <ol>
          {navSections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={cx('rail__tick', railActive === s.id && 'is-active')}
                aria-current={railActive === s.id ? 'location' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goTo(s.id);
                }}
              >
                <span className="rail__label">
                  <span className="rail__num">{s.label}</span> {s.title}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Modal open={contentsOpen} onClose={() => setContentsOpen(false)} labelledBy="contents-title" className="contents">
        <Contents active={railActive} />
      </Modal>
    </>
  );
}

function Contents({ active }: { active: string }) {
  const close = useModalClose();
  return (
    <div className="contents__sheet" data-scrim>
      <div className="contents__inner">
        <div className="contents__head">
          <h2 id="contents-title" className="contents__title">
            Contents
          </h2>
          <CloseButton />
        </div>
        <ol className="contents__list">
          {navSections.map((s, i) => (
            <li key={s.id} className={cx('contents__item', active === s.id && 'is-active')} style={{ ['--i' as string]: i }}>
              <a
                href={`#${s.id}`}
                aria-current={active === s.id ? 'location' : undefined}
                onClick={async (e) => {
                  e.preventDefault();
                  await close();
                  goTo(s.id);
                }}
              >
                <span className="contents__num">{s.label}</span>
                <span className="contents__name">{s.title}</span>
                {active === s.id && <span className="contents__here">you are here</span>}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
