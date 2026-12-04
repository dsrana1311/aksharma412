import { useState } from 'react';
import { CloseButton, Modal } from '../components/Modal';
import { questionFigures } from '../components/QuestionFigures';
import { Reveal, SplitText } from '../components/Reveal';
import { questions } from '../content/questions';
import { questionRoom } from '../content/story';
import { cx, rich, roman } from '../lib/rich';

export function QuestionRoom() {
  const [open, setOpen] = useState<number | null>(null);
  const [shown, setShown] = useState(0);
  const select = (i: number) => {
    setShown(i);
    setOpen(i);
  };
  const go = (d: number) => setShown((s) => (s + d + questions.length) % questions.length);

  return (
    <section id="questions" className="questions" aria-labelledby="questions-title" tabIndex={-1}>
      <header className="questions__head">
        <SplitText as="h2" id="questions-title" className="questions__title" text={questionRoom.title} />
      </header>

      <ol className="plates">
        {questions.map((q, i) => {
          const Fig = questionFigures[i % questionFigures.length];
          return (
            <li key={i} className={cx('plate', `plate--${i}`)}>
              <Reveal variant="print" delay={i % 3}>
                <button type="button" className="plate__button" onClick={() => select(i)} aria-haspopup="dialog">
                  <span className="plate__top" aria-hidden="true">
                    <span className="plate__numeral">{roman(i + 1)}</span>
                    <span className="plate__of">
                      Plate {roman(i + 1).toLowerCase()} of {roman(questions.length).toLowerCase()}
                    </span>
                  </span>
                  <span className="plate__figure">
                    <Fig />
                  </span>
                  <span className="plate__q">{q.question}</span>
                  <span className="plate__open" aria-hidden="true">
                    Read the note <span className="plate__arrow">→</span>
                  </span>
                </button>
              </Reveal>
            </li>
          );
        })}
      </ol>

      <Modal open={open !== null} onClose={() => setOpen(null)} labelledBy="question-dialog-title" className="qroom">
        <QuestionView index={shown} go={go} />
      </Modal>
    </section>
  );
}

function QuestionView({ index, go }: { index: number; go: (d: number) => void }) {
  const q = questions[index];
  const Fig = questionFigures[index % questionFigures.length];
  return (
    <div
      className="qroom__sheet"
      data-scrim
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <article className="qroom__inner" key={index}>
        <div className="qroom__figure">
          <Fig />
        </div>
        <div className="qroom__text">
          <p className="qroom__num">
            <span>{roman(index + 1)}</span> / {roman(questions.length)}
          </p>
          <h3 id="question-dialog-title" className="qroom__q">
            {q.question}
          </h3>
          <p className="qroom__note">{rich(q.note)}</p>
          <p className="qroom__aside">A question to wander through — not a record of one we’ve asked.</p>
        </div>
      </article>
      <nav className="qroom__nav" aria-label="Other questions">
        <button type="button" onClick={() => go(-1)}>
          <span aria-hidden="true">←</span> Previous question
        </button>
        <button type="button" onClick={() => go(1)}>
          Next question <span aria-hidden="true">→</span>
        </button>
      </nav>
      <CloseButton className="qroom__close" />
    </div>
  );
}
