import { Reveal, SplitText } from '../components/Reveal';
import { Spectrum } from '../components/Spectrum';
import { chapterThree } from '../content/story';
import { useInView } from '../lib/hooks';
import { cx, rich, vars } from '../lib/rich';

/** The intellectual centre: words in place of pictures. */
export function ChapterThree() {
  const [cascadeRef, cascadeIn] = useInView<HTMLDivElement>({ rootMargin: '0px 0px -15% 0px' });
  return (
    <section id="chapter-03" className="chapter ch03" aria-labelledby="ch03-title" tabIndex={-1}>
      <div className="ch03__opener">
        <Reveal className="ch03__frame" variant="print">
          <p className="ch03__lead">{rich(chapterThree.lead)}</p>
        </Reveal>
        <header className="ch03__head">
          <p className="chapter-num ch03__num" aria-hidden="true">
            03
          </p>
          <SplitText as="h2" id="ch03-title" className="ch03__title" text={chapterThree.title} lines />
        </header>
      </div>

      <div ref={cascadeRef} className={cx('ch03__cascade', cascadeIn && 'is-in')}>
        <span className="ch03__why" aria-hidden="true">
          why?
        </span>
        <p className="ch03__lines">
          {chapterThree.cascade.map((line, i) => (
            <span key={i} className={`ch03__line ch03__line--${i}`} style={vars({ '--i': i })}>
              {rich(line)}{' '}
            </span>
          ))}
        </p>
        {chapterThree.cascadeNote && (
          <p className="annot ch03__note" aria-hidden="true">
            {chapterThree.cascadeNote}
          </p>
        )}
      </div>

      <Spectrum {...chapterThree.spectrum} />

      <div className="ch03__end">
        {chapterThree.paragraphs.map((p, i) => (
          <Reveal as="p" key={i} className="ch03__p">
            {rich(p)}
          </Reveal>
        ))}
        <Reveal as="p" className="ch03__closing" delay={1}>
          {rich(chapterThree.closing)}
        </Reveal>
      </div>
    </section>
  );
}
