import { useLightbox } from '../components/Lightbox';
import { PhotoStack } from '../components/PhotoStack';
import { Reveal, SplitText } from '../components/Reveal';
import { chapterTwo, sections } from '../content/story';
import { photosFor } from '../lib/photos';
import { cx, rich } from '../lib/rich';

/**
 * The photographs that started it: a small pile of prints in golden-hour light,
 * passed one after another like photos handed across a table.
 */
export function ChapterTwo() {
  const shared = photosFor('chapter-02');
  const lb = useLightbox(shared, 'Photographs we shared');

  return (
    <section
      id="chapter-02"
      className={cx('chapter ch02', !chapterTwo.title && 'ch02--untitled')}
      {...(chapterTwo.title ? { 'aria-labelledby': 'ch02-title' } : { 'aria-label': sections.find((s) => s.id === 'chapter-02')?.title })}
      tabIndex={-1}
    >
      <header className="ch02__head">
        <p className="chapter-num ch02__num" aria-hidden="true">
          02
        </p>
        {chapterTwo.title && <SplitText as="h2" id="ch02-title" className="ch02__title" text={chapterTwo.title} lines />}
      </header>

      {chapterTwo.lead && (
        <Reveal as="p" className="ch02__lead">
          {rich(chapterTwo.lead)}
        </Reveal>
      )}

      {shared.length > 0 && (
        <div className="ch02__gallery">
          <PhotoStack photos={shared} onOpen={(i, el) => lb.open(i, el)} />
        </div>
      )}

      {(chapterTwo.paragraphs.length > 0 || chapterTwo.pull) && (
        <div className="ch02__after">
          {chapterTwo.paragraphs.map((p, i) => (
            <Reveal as="p" key={i} className="ch02__p">
              {rich(p)}
            </Reveal>
          ))}
          {chapterTwo.pull && (
            <Reveal as="blockquote" className="ch02__pull" delay={1}>
              <p>{rich(chapterTwo.pull)}</p>
            </Reveal>
          )}
        </div>
      )}
      {lb.element}
    </section>
  );
}
