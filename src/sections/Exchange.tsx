import { useState } from 'react';
import { Mark } from '../components/Mark';
import { ScrubText } from '../components/ScrubText';
import { site } from '../content/site';
import { useInView } from '../lib/hooks';
import { cx } from '../lib/rich';

/** The hinge of the story: from exchanging photographs to exchanging worlds. */
export function Exchange() {
  const [ref, inView] = useInView<HTMLDivElement>({ rootMargin: '0px 0px -25% 0px' });
  const [lit, setLit] = useState(false);
  const [first, second] = site.takeaway;
  return (
    <section id="exchange" className="exchange" aria-label="A little bit of our worlds">
      <div ref={ref} className={cx('exchange__inner', inView && 'is-in', lit && 'is-lit')}>
        <Mark size={44} className="exchange__mark" />
        <ScrubText className="exchange__one" text={first} from={0.85} to={second ? 0.55 : 0.45} onDone={second ? undefined : setLit} />
        {second && <ScrubText className="exchange__two" text={second} from={0.8} to={0.45} onDone={setLit} />}
      </div>
    </section>
  );
}
