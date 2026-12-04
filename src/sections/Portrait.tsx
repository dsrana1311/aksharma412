import { useEffect, useRef, useState } from 'react';
import { Epicycles, useFourierData, type EpicyclesHandle } from '../components/Epicycles';
import { Reveal, SplitText } from '../components/Reveal';
import { site } from '../content/site';
import { portraitSection as copy } from '../content/story';
import { useInView, useReducedMotion } from '../lib/hooks';
import { rich } from '../lib/rich';

const loadPortrait = () => import('../content/fourier/portrait.json');

/** One full turn of the slowest circle: the whole portrait. */
const DURATION = 48_000;

type Phase = 'waiting' | 'drawing' | 'paused' | 'done';

/**
 * The postscript: a photograph redrawn as one continuous line by thousands of
 * circles turning on circles. It starts when it is mostly in view, pauses off screen,
 * and can be paused, finished or drawn again.
 */
export function Portrait() {
  const data = useFourierData(loadPortrait);
  const reduced = useReducedMotion();
  const [stageRef, inView] = useInView<HTMLDivElement>({ threshold: 0.4, rootMargin: '0px' });
  const machine = useRef<EpicyclesHandle>(null);
  const [phase, setPhase] = useState<Phase>('waiting');

  const ready = !!data && inView;
  useEffect(() => {
    if (ready && phase === 'waiting' && !reduced) setPhase('drawing');
  }, [ready, phase, reduced]);

  const circles = (data ? data.circles + 1 : 3000).toLocaleString('en-GB');
  const label = copy.figureLabel.replace('{name}', site.recipient);

  const toggle = () => {
    if (phase === 'drawing') {
      machine.current?.pause();
      setPhase('paused');
    } else if (phase === 'paused') {
      machine.current?.play();
      setPhase('drawing');
    }
  };

  return (
    <section id="portrait" className="chapter portrait" aria-labelledby="portrait-title" tabIndex={-1}>
      <div className="portrait__inner">
        <div className="portrait__text">
          <p className="portrait__label">{copy.label}</p>
          <SplitText as="h2" id="portrait-title" className="portrait__title" text={copy.title} lines />
          {copy.paragraphs.map((p, i) => (
            <Reveal as="p" key={i} delay={i} className="portrait__p">
              {rich(p)}
            </Reveal>
          ))}
        </div>

        <figure className="portrait__figure">
          <div ref={stageRef} className="portrait__stage" role="img" aria-label={label}>
            {data && (
              <Epicycles
                ref={machine}
                data={data}
                duration={DURATION}
                start={ready && !reduced}
                instant={reduced}
                lineWidth={1.2}
                progress
                onDone={() => setPhase('done')}
              />
            )}
          </div>
          <figcaption className="portrait__caption">
            <span className="fig-caption">{copy.caption.replace('{circles}', circles)}</span>
            {data && !reduced && phase !== 'waiting' && (
              <span className="portrait__controls">
                {phase === 'done' ? (
                  <button
                    type="button"
                    className="portrait__control"
                    onClick={() => {
                      setPhase('drawing');
                      machine.current?.replay();
                    }}
                  >
                    {copy.replay}
                  </button>
                ) : (
                  <>
                    <button type="button" className="portrait__control" onClick={toggle}>
                      {phase === 'paused' ? copy.resume : copy.pause}
                    </button>
                    <button type="button" className="portrait__control" onClick={() => machine.current?.finish()}>
                      {copy.skip}
                    </button>
                  </>
                )}
              </span>
            )}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
