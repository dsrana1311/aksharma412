import { useRef } from 'react';
import { useLightbox } from '../components/Lightbox';
import { Picture } from '../components/Picture';
import { Print } from '../components/Print';
import { Reveal, SplitText } from '../components/Reveal';
import { ScrubText } from '../components/ScrubText';
import { chapterOne } from '../content/story';
import { useScrollProgress } from '../lib/hooks';
import { photosFor } from '../lib/photos';
import { cx, rich, vars } from '../lib/rich';

export function ChapterOne() {
  const prints = photosFor('chapter-01');
  const lb = useLightbox(prints, 'Photographs from Kerala');
  const [first, ...rest] = chapterOne.paragraphs;
  const [wide, ...tucked] = prints;
  const wideRef = useRef<HTMLDivElement>(null);
  // the wide photograph drifts a little slower than the page: depth, not decoration
  useScrollProgress(wideRef, { range: 'pass', rest: 0.5 });

  return (
    <section id="chapter-01" className="chapter ch01" aria-labelledby="ch01-title" tabIndex={-1}>
      <header className="ch01__head">
        <p className="chapter-num ch01__num" aria-hidden="true">
          <span>01</span>
        </p>
        <SplitText as="h2" id="ch01-title" className="ch01__title" text={chapterOne.title} lines />
      </header>

      <div className="ch01__body">
        <div className="ch01__text">
          <ScrubText className="ch01__first" text={first} from={0.92} to={0.6} />
          {rest.map((p, i) => (
            <Reveal as="p" key={i} delay={i + 1} className={cx('ch01__p', i === rest.length - 1 && 'ch01__p--turn')}>
              {rich(p)}
            </Reveal>
          ))}
        </div>

        {wide && (
          <div className="ch01__photos">
            <Reveal variant="fade" className="ch01__wide">
              <div ref={wideRef} className="ch01__wide-inner">
                <Picture photo={wide} className="ch01__wide-pic" sizes="(max-width: 760px) 100vw, 55vw" onOpen={(el) => lb.open(0, el)} />
              </div>
            </Reveal>
            {tucked.map((photo, i) => (
              <Reveal key={photo.id} variant="print" delay={1} className={`ch01__tucked ch01__tucked--${i}`} style={vars({ '--i': i })}>
                <span className="tape" aria-hidden="true" />
                <Print photo={photo} stamp={false} onOpen={(el) => lb.open(i + 1, el)} sizes="(max-width: 760px) 60vw, 22vw" />
              </Reveal>
            ))}
          </div>
        )}
      </div>

      <Reveal as="p" className="ch01__coda">
        {rich(chapterOne.coda)}
      </Reveal>

      {lb.element}
    </section>
  );
}
