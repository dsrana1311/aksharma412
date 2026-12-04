import { useId, type FC } from 'react';
import { vars } from '../lib/rich';

/*
 * Seven original abstract figures, one per question. Each is a variation on the
 * site's motif — circles meeting. Animation lives in CSS (.qfig …), and only runs
 * on hover/focus of a plate or inside the open question.
 */

const Shaped: FC = () => {
  const dots = [
    [40, 36, 6, 'terracotta'],
    [160, 30, 5, 'sage'],
    [172, 112, 7, 'butter'],
    [30, 108, 5, 'lavender'],
    [100, 18, 4, 'plum'],
    [96, 134, 5, 'terracotta'],
    [64, 62, 4.5, 'sage'],
    [130, 82, 5.5, 'lavender'],
    [118, 54, 4, 'butter'],
    [82, 96, 4, 'plum'],
    [146, 60, 3.5, 'terracotta'],
    [56, 90, 3.5, 'butter'],
  ] as const;
  return (
    <svg viewBox="0 0 200 150" className="qfig qfig--shaped" aria-hidden="true">
      <circle cx="100" cy="75" r="40" className="qfig__line" />
      {dots.map(([x, y, r, c], i) => (
        <circle key={i} cx={x} cy={y} r={r} className={`qfig__dot fill-${c}`} style={vars({ '--tx': `${(100 - x) * 0.22}px`, '--ty': `${(75 - y) * 0.22}px`, '--i': i })} />
      ))}
    </svg>
  );
};

const SameMoment: FC = () => (
  <svg viewBox="0 0 200 150" className="qfig qfig--moment" aria-hidden="true">
    <circle cx="100" cy="76" r="26" className="fill-butter" />
    <circle cx="100" cy="76" r="26" className="qfig__line qfig__line--thin" />
    <rect x="42" y="34" width="84" height="62" className="qfig__frame qfig__frame--a stroke-lavender" />
    <rect x="76" y="52" width="84" height="62" className="qfig__frame qfig__frame--b stroke-terracotta" />
  </svg>
);

const Feeling: FC = () => (
  <svg viewBox="0 0 200 150" className="qfig qfig--feeling" aria-hidden="true">
    {[58, 46, 34, 22].map((r, i) => (
      <circle key={r} cx="100" cy="75" r={r} className="qfig__halo stroke-lavender" style={vars({ '--i': i })} />
    ))}
    <circle cx="100" cy="75" r="10" className="fill-terracotta" />
  </svg>
);

const spiral = (() => {
  const pts: string[] = [];
  for (let t = 0; t <= Math.PI * 6; t += 0.12) {
    const r = 62 * (1 - t / (Math.PI * 6.4));
    pts.push(`${(100 + r * Math.cos(t)).toFixed(1)} ${(75 + r * Math.sin(t) * 0.92).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
})();

const Curiosity: FC = () => (
  <svg viewBox="0 0 200 150" className="qfig qfig--curiosity" aria-hidden="true">
    <path d={spiral} className="qfig__spiral stroke-sage" />
    <circle cx="100" cy="75" r="6.5" className="fill-butter qfig__core" />
  </svg>
);

const Understanding: FC = () => {
  const id = 'q' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
  <svg viewBox="0 0 200 150" className="qfig qfig--understanding" aria-hidden="true">
    <defs>
      <clipPath id={`${id}-a`}>
        <circle cx="78" cy="75" r="42" />
      </clipPath>
      <clipPath id={`${id}-b`}>
        <circle cx="122" cy="75" r="42" />
      </clipPath>
    </defs>
    <g clipPath={`url(#${id}-a)`}>
      <g clipPath={`url(#${id}-b)`}>
        {Array.from({ length: 22 }, (_, i) => (
          <line key={i} x1={40 + i * 6} y1="20" x2={10 + i * 6} y2="130" className="qfig__hatch" />
        ))}
      </g>
    </g>
    <circle cx="78" cy="75" r="42" className="qfig__line qfig__circle-a" />
    <circle cx="122" cy="75" r="42" className="qfig__line stroke-terracotta qfig__circle-b" />
    <line x1="78" y1="75" x2="122" y2="75" className="qfig__line qfig__line--thin" />
    <circle cx="78" cy="75" r="2.5" className="fill-current" />
    <circle cx="122" cy="75" r="2.5" className="fill-current" />
  </svg>
  );
};

const wedge = (start: number, end: number, r = 46, cx = 100, cy = 75) => {
  const a = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const [x1, y1] = a(start);
  const [x2, y2] = a(end);
  return `M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
};

const Personality: FC = () => {
  const colours = ['plum', 'terracotta', 'sage', 'lavender', 'sand', 'butter'];
  return (
    <svg viewBox="0 0 200 150" className="qfig qfig--personality" aria-hidden="true">
      <g className="qfig__wheel">
        {colours.map((c, i) => (
          <path key={c} d={wedge(i * 60 + 3, i * 60 + 57)} className={`fill-${c} qfig__wedge`} style={vars({ '--a': `${i * 60 + 30}deg`, '--i': i })} />
        ))}
      </g>
    </svg>
  );
};

const Loop: FC = () => {
  const id = 'q' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
  <svg viewBox="0 0 200 150" className="qfig qfig--loop" aria-hidden="true">
    <defs>
      <marker id={`${id}-a`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" className="fill-terracotta" />
      </marker>
      <marker id={`${id}-b`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" className="fill-lavender-deep" />
      </marker>
    </defs>
    <g className="qfig__orbit">
      <path d="M52 70 A 48 48 0 0 1 144 60" className="qfig__arc stroke-terracotta" markerEnd={`url(#${id}-a)`} />
      <path d="M148 80 A 48 48 0 0 1 56 90" className="qfig__arc stroke-lavender-deep" markerEnd={`url(#${id}-b)`} />
    </g>
    <circle cx="100" cy="75" r="4" className="fill-current" />
  </svg>
  );
};

export const questionFigures: FC[] = [Shaped, SameMoment, Feeling, Curiosity, Understanding, Personality, Loop];
