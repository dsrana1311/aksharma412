import { Mark } from '../components/Mark';
import { Reveal, SplitText } from '../components/Reveal';
import { goTo } from '../components/SiteChrome';
import { toBeContinued } from '../content/story';
import { rich } from '../lib/rich';

export function ToBeContinued() {
  return (
    <section id="continued" className="continued" aria-labelledby="continued-title" tabIndex={-1}>
      <SplitText as="h2" id="continued-title" className="continued__title" text={toBeContinued.title} />
      <Reveal as="figure" className="continued__print" variant="print">
        <span className="continued__frame" role="img" aria-label="An empty photograph frame">
          <span className="continued__empty" />
        </span>
        <figcaption className="continued__caption">{rich(toBeContinued.caption)}</figcaption>
      </Reveal>
    </section>
  );
}

export function Colophon() {
  return (
    <footer className="colophon">
      <Mark size={20} />
      <a
        href="#opening"
        className="colophon__top"
        onClick={(e) => {
          e.preventDefault();
          goTo('opening');
        }}
      >
        Back to the beginning <span aria-hidden="true">↑</span>
      </a>
    </footer>
  );
}
