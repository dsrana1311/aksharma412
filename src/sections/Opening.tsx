import { Mark } from '../components/Mark';
import { Picture } from '../components/Picture';
import { useLightbox } from '../components/Lightbox';
import { goTo } from '../components/SiteChrome';
import { site } from '../content/site';
import { photoById } from '../lib/photos';

/**
 * The cover. On a phone her photograph fills the first screen and the title is set over
 * its lower, darker half, like the cover of a book; on a wide screen, title and photograph
 * sit side by side. It pairs with the last photograph (the horizon) at the end.
 */
export function Opening() {
  const photo = photoById('opening');
  const lb = useLightbox(photo ? [photo] : [], 'Opening photograph');
  return (
    <section id="opening" className="opening" aria-labelledby="opening-title" tabIndex={-1}>
      {photo && (
        <div className="opening__photo" data-intro="4">
          <Picture photo={photo} className="opening__pic" priority sizes="(max-width: 760px) 100vw, 34vw" onOpen={(el) => lb.open(0, el)} />
        </div>
      )}

      <h1 id="opening-title" className="opening__title">
        <span className="opening__line">
          <span data-intro="2">A Collection</span>
        </span>
        <span className="opening__line opening__line--two">
          <span data-intro="3">
            of <em>Perspectives</em>
          </span>
        </span>
      </h1>

      <div className="opening__rule" data-intro="0" aria-hidden="true" />

      <p className="opening__meta" data-intro="7">
        <Mark size={22} breathing />
        <span>
          <time dateTime="2025-12-30">{site.metDate}</time>
          <span className="opening__dot" aria-hidden="true">
            ·
          </span>
          {site.place}
        </span>
      </p>

      <a
        href="#chapter-01"
        className="opening__cue"
        data-intro="8"
        onClick={(e) => {
          e.preventDefault();
          goTo('chapter-01');
        }}
      >
        <span>Begin</span>
        <span className="opening__cue-line" aria-hidden="true" />
      </a>
      {lb.element}
    </section>
  );
}
