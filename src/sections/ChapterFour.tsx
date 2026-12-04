import { useCallback, useEffect, useRef, useState } from 'react';
import { BookParcel } from '../components/BookParcel';
import { CloseButton, Modal, useModalClose } from '../components/Modal';
import { Reveal, SplitText } from '../components/Reveal';
import { collection } from '../content/collection';
import { chapterFour } from '../content/story';
import type { CollectionItem } from '../content/types';
import { token, wait } from '../lib/hooks';
import { cx, plain, rich, roman, vars } from '../lib/rich';

const books = collection.filter((c) => c.kind === 'book');
const total = books.length;
const numeral = (i: number) => roman(i + 1).toLowerCase();

/** Slightly different heights, so the shelf looks like real books. */
const heights = [1, 0.93, 0.97, 0.9, 0.99, 0.94];
/** Gap between books when several unwrap (or re-wrap) at once. */
const CASCADE_MS = 140;

const sharedByText = (s?: string) =>
  s === 'you' ? 'Sent by you' : s === 'me' ? 'Sent by me' : s === 'both' ? 'Found together' : '';

/* ── Which books have been unwrapped, remembered on this device ─────── */

const STORE = 'acop:books-unwrapped';

function readStore(): Set<string> {
  try {
    const raw = localStorage.getItem(STORE);
    const ids: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function useUnwrapped() {
  const [ids, setIds] = useState(readStore);
  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify([...ids]));
    } catch {
      /* private mode: remember for this visit only */
    }
  }, [ids]);
  const unwrap = useCallback((add: string[]) => setIds((prev) => new Set([...prev, ...add])), []);
  const reset = useCallback(() => setIds(new Set()), []);
  return { ids, unwrap, reset };
}

/* ── The chapter ─────────────────────────────────────────────────────── */

export function ChapterFour() {
  const paragraphs = chapterFour.paragraphs.filter((p) => p.trim());
  const { ids, unwrap, reset } = useUnwrapped();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  const [cascade, setCascade] = useState(false);
  /** How many clues have been read for each book (at least one). */
  const [clueCount, setClueCount] = useState<Record<string, number>>({});

  const isOpen = (b: CollectionItem) => ids.has(b.id);
  const opened = books.filter(isOpen).length;
  const allOpen = total > 0 && opened === total;

  const show = (i: number) => {
    setIndex(i);
    setOpen(true);
  };
  const go = (d: number) => setIndex((i) => (i + d + total) % total);
  /** The next still-wrapped book after `from`, or -1. */
  const nextWrapped = (from: number) => {
    for (let k = 1; k <= total; k++) {
      const j = (from + k) % total;
      if (!ids.has(books[j].id)) return j;
    }
    return -1;
  };

  // Unwrapping (or re-wrapping) every book at once runs left to right, one after another.
  const all = (wrap: boolean) => {
    setCascade(true);
    if (wrap) reset();
    else unwrap(books.map((b) => b.id));
    void wait(total * CASCADE_MS + token('--dur-story') * 1.6).then(() => setCascade(false));
  };

  const progress = chapterFour.shelf.progress.replace('{opened}', String(opened)).replace('{total}', String(total));
  const pointedBook = pointed !== null ? books[pointed] : null;

  if (!total) return null;

  return (
    <section id="chapter-04" className="chapter ch04" aria-labelledby="ch04-title" tabIndex={-1}>
      <header className="ch04__head">
        <p className="chapter-num ch04__num" aria-hidden="true">
          04
        </p>
        <SplitText as="h2" id="ch04-title" className="ch04__title" text={chapterFour.title} lines />
      </header>

      {paragraphs.length > 0 && (
        <div className="ch04__text">
          {paragraphs.map((p, i) => (
            <Reveal as="p" key={i} className="ch04__p">
              {rich(p)}
            </Reveal>
          ))}
        </div>
      )}

      <div className="bookshelf">
        <ul className={cx('shelf', cascade && 'is-cascading')} aria-label="Wrapped books">
          {books.map((b, i) => (
            <li key={b.id} className="shelf__slot" style={vars({ '--i': i, '--h': heights[i % heights.length] })}>
              <Reveal variant="print" delay={i} className="shelf__reveal">
                <button
                  type="button"
                  className="shelf__book"
                  onClick={() => show(i)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(i)}
                  onPointerLeave={() => setPointed((p) => (p === i ? null : p))}
                  onFocus={() => setPointed(i)}
                  onBlur={() => setPointed((p) => (p === i ? null : p))}
                  aria-haspopup="dialog"
                  aria-label={
                    isOpen(b)
                      ? `${b.title}${b.subtitle ? `, ${b.subtitle}` : ''}`
                      : `Wrapped book ${i + 1} of ${total}. Read its clues.`
                  }
                >
                  <BookParcel item={b} open={isOpen(b)} numeral={numeral(i)} />
                </button>
              </Reveal>
            </li>
          ))}
        </ul>

        <p className="shelf__caption" aria-hidden="true">
          {pointedBook ? (
            <span className="shelf__caption-line" key={pointedBook.id + isOpen(pointedBook)}>
              <span className="shelf__caption-no">{numeral(pointed!)}</span>
              {isOpen(pointedBook) ? (
                <>
                  <em>{pointedBook.title}</em>
                  {pointedBook.subtitle && <span className="shelf__caption-soft"> · {pointedBook.subtitle}</span>}
                </>
              ) : pointedBook.clues?.length ? (
                <>
                  <span className="shelf__caption-label">{pointedBook.clues[0].label}</span>
                  <span className="shelf__caption-clue">{rich(pointedBook.clues[0].text)}</span>
                </>
              ) : (
                <span className="shelf__caption-soft">{chapterFour.stage.question}</span>
              )}
            </span>
          ) : (
            <span className="shelf__caption-line shelf__caption-soft">
              <span className="shelf__hint shelf__hint--pointer">{chapterFour.shelf.hintPointer}</span>
              <span className="shelf__hint shelf__hint--touch">{chapterFour.shelf.hintTouch}</span>
            </span>
          )}
        </p>

        <div className={cx('shelf__progress', cascade && 'is-cascading')}>
          <span className="shelf__dots" aria-hidden="true">
            {books.map((b, i) => (
              <span key={b.id} className={cx('shelf__dot', `shelf__dot--${b.color ?? 'sand'}`, isOpen(b) && 'is-on')} style={vars({ '--i': i })} />
            ))}
          </span>
          <span className="shelf__count" role="status">
            {progress}
          </span>
          <button type="button" className="shelf__textbtn" onClick={() => all(allOpen)} disabled={cascade}>
            {allOpen ? chapterFour.shelf.rewrap : chapterFour.shelf.unwrapAll}
          </button>
        </div>

        {allOpen && !cascade && chapterFour.closing && (
          <Reveal as="p" className="ch04__closing" delay={2}>
            {rich(chapterFour.closing)}
          </Reveal>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} labelledBy="book-dialog-title" className="bookstage">
        <div
          className="bookstage__sheet"
          data-scrim
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(1);
            if (e.key === 'ArrowLeft') go(-1);
          }}
        >
          <div className="bookstage__frame" data-scrim>
            <StageCard
              key={books[index].id}
              item={books[index]}
              index={index}
              open={isOpen(books[index])}
              shown={clueCount[books[index].id] ?? 1}
              onMore={() => setClueCount((c) => ({ ...c, [books[index].id]: (c[books[index].id] ?? 1) + 1 }))}
              onUnwrap={() => unwrap([books[index].id])}
              next={nextWrapped(index)}
              onGo={setIndex}
            />
            <nav className="bookstage__nav" aria-label="Other books">
              <button type="button" onClick={() => go(-1)}>
                <span aria-hidden="true">←</span> Previous
              </button>
              <span className="bookstage__pos" aria-hidden="true">
                {numeral(index)} / {numeral(total - 1)}
              </span>
              <button type="button" onClick={() => go(1)}>
                Next <span aria-hidden="true">→</span>
              </button>
            </nav>
          </div>
        </div>
      </Modal>
    </section>
  );
}

/* ── The card a parcel opens into ───────────────────────────────────── */

interface StageCardProps {
  item: CollectionItem;
  index: number;
  open: boolean;
  shown: number;
  onMore: () => void;
  onUnwrap: () => void;
  /** Index of the next wrapped book, or -1 when every book is open. */
  next: number;
  onGo: (i: number) => void;
}

function StageCard({ item, index, open, shown, onMore, onUnwrap, next, onGo }: StageCardProps) {
  const close = useModalClose();
  const clues = item.clues ?? [];
  const visible = Math.min(shown, clues.length);
  const left = clues.length - visible;
  // The text side waits for the paper to come off before it changes.
  const [revealed, setRevealed] = useState(open);
  const [fresh, setFresh] = useState(false);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const unwrapRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || revealed) return;
    let alive = true;
    void wait(token('--dur-reveal') * 0.7).then(() => {
      if (alive) setRevealed(true);
    });
    return () => {
      alive = false;
    };
  }, [open, revealed]);

  // A button that was just used can disappear (Unwrap, the last "Another clue", "Next parcel").
  // Keep the keyboard focus inside the card instead of letting it fall to the page.
  useEffect(() => {
    const dialog = cardRef.current?.closest('dialog');
    if (!dialog || dialog.contains(document.activeElement)) return;
    (revealed ? titleRef.current : (unwrapRef.current ?? questionRef.current))?.focus({ preventScroll: true });
  }, [revealed, visible]);

  const unwrapNow = () => {
    if (open) return;
    setFresh(true);
    onUnwrap();
  };

  const meta = [sharedByText(item.sharedBy), item.date].filter(Boolean);
  const paperVars = vars({ '--stage-tint': `var(--${item.color ?? 'sand'})` });

  return (
    <article ref={cardRef} className={cx('bookstage__card', revealed && 'is-revealed', fresh && 'is-fresh')} style={paperVars}>
      <div className={cx('bookstage__visual', !open && 'is-wrapped')} onClick={unwrapNow}>
        <BookParcel item={item} open={open} numeral={numeral(index)} className="bookstage__parcel" />
        {!open && (
          <span className="bookstage__tap" aria-hidden="true">
            tap to unwrap
          </span>
        )}
      </div>

      <div className="bookstage__text">
        {!revealed ? (
          <>
            <p className="bookstage__kicker">
              Parcel {numeral(index)} of {numeral(total - 1)}
            </p>
            <h3 id="book-dialog-title" className="bookstage__q" ref={questionRef} tabIndex={-1}>
              {chapterFour.stage.question}
            </h3>
            {clues.length > 0 && (
              <ol className="bookstage__clues" aria-live="polite">
                {clues.map((c, i) => {
                  const shownClue = i < visible;
                  return (
                    <li key={i} className={cx('bookstage__clue', !shownClue && 'is-locked')}>
                      <span className="bookstage__label">
                        <span className="bookstage__label-no" aria-hidden="true">
                          {i + 1}
                        </span>
                        {c.label}
                      </span>
                      {shownClue ? (
                        <span className="bookstage__clue-text">{rich(c.text)}</span>
                      ) : (
                        <span className="bookstage__clue-hidden">
                          <span className="sr-only">Not revealed yet</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="bookstage__actions">
              <button ref={unwrapRef} type="button" className="bookstage__btn bookstage__btn--solid" onClick={unwrapNow} aria-disabled={open}>
                {chapterFour.stage.unwrap}
              </button>
              {left > 0 && (
                <button type="button" className="bookstage__btn" onClick={onMore} disabled={open}>
                  {chapterFour.stage.more} <span className="bookstage__left">({left} left)</span>
                </button>
              )}
            </div>
            {left > 0 && <p className="bookstage__aside">{chapterFour.stage.aside}</p>}
          </>
        ) : (
          <div className="bookstage__reveal">
            <p className="bookstage__kicker">
              No. {numeral(index)} <span aria-hidden="true">·</span> unwrapped
            </p>
            <div ref={titleRef} tabIndex={-1} className="bookstage__title-wrap">
              <SplitText as="h3" id="book-dialog-title" className="bookstage__title" text={item.title} />
            </div>
            {item.subtitle && <p className="bookstage__author">{item.subtitle}</p>}
            {meta.length > 0 && <p className="bookstage__meta">{meta.join(' · ')}</p>}
            {item.note && <p className="bookstage__note">{rich(item.note)}</p>}
            {clues.length > 0 && (
              <div className="bookstage__was">
                <p className="bookstage__was-title">{chapterFour.stage.cluesWere}</p>
                <ol>
                  {clues.map((c, i) => (
                    <li key={i}>
                      <span className="bookstage__was-label">{c.label}</span> {rich(c.text)}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <div className="bookstage__actions">
              {next >= 0 ? (
                <button type="button" className="bookstage__btn bookstage__btn--solid" onClick={() => onGo(next)}>
                  {chapterFour.stage.nextWrapped} <span aria-hidden="true">→</span>
                </button>
              ) : (
                <button type="button" className="bookstage__btn bookstage__btn--solid" onClick={() => void close()}>
                  {chapterFour.stage.done}
                </button>
              )}
              {item.link && (
                <a className="bookstage__btn" href={item.link} target="_blank" rel="noopener noreferrer">
                  Find the book <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {revealed && fresh ? `Unwrapped: ${plain(item.title)}${item.subtitle ? `, by ${item.subtitle}` : ''}` : ''}
      </p>
      <CloseButton className="bookstage__close" />
    </article>
  );
}
