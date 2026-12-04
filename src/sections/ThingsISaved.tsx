import { useState } from 'react';
import { PhotoPlaceholder } from '../components/Print';
import { Reveal } from '../components/Reveal';
import { savedThings } from '../content/saved';
import { savedSection } from '../content/story';
import { imageUrl } from '../lib/photos';
import { cx, rich } from '../lib/rich';

const kindLabel = {
  photograph: 'Photograph',
  video: 'Video',
  book: 'Book',
  screenshot: 'Screenshot',
  discovery: 'Discovery',
  other: 'Other',
};

export function ThingsISaved() {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <section id="saved" className="saved" aria-labelledby="saved-title" tabIndex={-1}>
      <Reveal className="saved__sheet" variant="print">
        <span className="saved__stamp" aria-hidden="true">
          <span>Kept</span>
        </span>
        <header className="saved__head">
          <p className="saved__kicker">Interlude</p>
          <h2 id="saved-title" className="saved__title">
            {rich(savedSection.title)}
          </h2>
          <p className="saved__intro">{rich(savedSection.intro)}</p>
        </header>

        <div className="ledger" role="list">
          <div className="ledger__cols" aria-hidden="true">
            <span>No.</span>
            <span>What</span>
            <span>Kind</span>
            <span>Saved</span>
          </div>
          {savedThings.map((t, i) => {
            const open = openId === t.id;
            const img = imageUrl(t.image);
            const panelId = `saved-panel-${t.id}`;
            return (
              <div key={t.id} role="listitem" className={cx('ledger__row', open && 'is-open')}>
                <h3 className="ledger__h">
                  <button type="button" className="ledger__button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpenId(open ? null : t.id)}>
                    <span className="ledger__no">{String(i + 1).padStart(2, '0')}</span>
                    <span className="ledger__what">{t.what}</span>
                    <span className="ledger__kind">{kindLabel[t.kind]}</span>
                    <span className="ledger__when">{t.saved}</span>
                    <span className="ledger__icon" aria-hidden="true" />
                  </button>
                </h3>
                <div id={panelId} className="ledger__panel" inert={!open}>
                  <div className="ledger__panel-inner">
                    <div className="ledger__content">
                      {(t.image || t.kind === 'photograph' || t.kind === 'screenshot') && (
                        <span className="ledger__img">{img ? <img src={img} alt={t.what} loading="lazy" decoding="async" /> : <PhotoPlaceholder seed={t.id} file={t.image} compact />}</span>
                      )}
                      <div>
                        <p className="ledger__why-label">Why I kept it</p>
                        <p className="ledger__why">{rich(t.note)}</p>
                        {t.link && (
                          <a className="ledger__link" href={t.link} target="_blank" rel="noopener noreferrer">
                            Open it <span aria-hidden="true">↗</span>
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {savedSection.more && (
          <p className="annot saved__more" aria-hidden="true">
            {savedSection.more} …
          </p>
        )}
      </Reveal>
    </section>
  );
}
