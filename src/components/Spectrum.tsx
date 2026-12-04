import { useMemo, useRef } from 'react';
import type { SpectrumPeak } from '../content/types';
import { clamp, easeOut, prefersReducedMotion, useScrollFrame, viewportH } from '../lib/hooks';
import { cx, vars } from '../lib/rich';

interface SpectrumProps {
  peaks: SpectrumPeak[];
  caption: string;
  xLabel: string;
  yLabel: string;
}

const W = 1000;
const H = 420;
const BASE = 380;
const TOP = 70;
const GAMMA = 34;
/** Peaks this close to either end get a label that hangs inwards instead of a centred one. */
const EDGE = 60;

const lorentz = (x: number, at: number) => (GAMMA * GAMMA) / ((x - at) * (x - at) + GAMMA * GAMMA);

/**
 * Fig. 1 — the conversations drawn as an absorption spectrum, decomposed into
 * individual contributions (a quiet nod to her work). Draws itself as you scroll.
 */
export function Spectrum({ peaks, caption, xLabel, yLabel }: SpectrumProps) {
  const figRef = useRef<HTMLElement>(null);
  const totalRef = useRef<SVGPathElement>(null);
  const partRefs = useRef<(SVGPathElement | null)[]>([]);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);

  const geo = useMemo(() => {
    const xs: number[] = [];
    for (let x = 0; x <= W; x += 4) xs.push(x);
    const total = xs.map((x) => peaks.reduce((sum, p) => sum + p.height * lorentz(x, p.at), 0));
    const max = Math.max(...total, 0.001);
    const y = (v: number) => BASE - (v / max) * (BASE - TOP);
    const totalPath = xs.map((x, i) => `${i ? 'L' : 'M'}${x} ${y(total[i]).toFixed(1)}`).join(' ');
    const parts = peaks.map((p) => {
      const pts = xs.filter((x) => Math.abs(x - p.at) < GAMMA * 7);
      return `M${pts[0]} ${BASE} ` + pts.map((x) => `L${x} ${y(p.height * lorentz(x, p.at)).toFixed(1)}`).join(' ') + ` L${pts[pts.length - 1]} ${BASE} Z`;
    });
    const tops = peaks.map((p) => {
      const v = peaks.reduce((sum, q) => sum + q.height * lorentz(p.at, q.at), 0);
      return y(v);
    });
    return { totalPath, parts, tops };
  }, [peaks]);

  const lastP = useRef(-1);
  useScrollFrame(() => {
    const fig = figRef.current;
    if (!fig) return;
    let p = 1;
    if (!prefersReducedMotion()) {
      const r = fig.getBoundingClientRect();
      const start = viewportH() * 0.9;
      const end = viewportH() * 0.3;
      p = easeOut(clamp((start - r.top) / (start - end)));
    }
    if (Math.abs(p - lastP.current) < 0.0005) return; // off-screen or idle: no writes
    lastP.current = p;
    return () => {
      totalRef.current?.style.setProperty('stroke-dashoffset', String(1 - p));
      peaks.forEach((peak, i) => {
        const local = clamp((p - peak.at / W) * 7 + 0.4);
        const part = partRefs.current[i];
        if (part) part.style.opacity = String(local * 0.85);
        const label = labelRefs.current[i];
        if (label) {
          label.style.opacity = String(local);
          label.style.setProperty('--lift', `${(1 - local) * 8}px`);
        }
      });
    };
  });

  return (
    <figure ref={figRef} className="spectrum">
      <div className="spectrum__plot">
        {yLabel && (
          <span className="spectrum__ylabel" aria-hidden="true">
            {yLabel}
          </span>
        )}
        <div className="spectrum__canvas">
          <svg viewBox={`0 0 ${W} ${H}`} className="spectrum__svg" role="img" aria-label={`A spectrum with ${peaks.length} labelled peaks: ${peaks.map((p) => p.label).join(', ')}.`}>
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1="0" x2={W} y1={BASE - (BASE - TOP) * f} y2={BASE - (BASE - TOP) * f} className="spectrum__grid" />
            ))}
            {geo.parts.map((d, i) => (
              <path key={i} d={d} className={cx('spectrum__part', `spectrum__part--${i % 3}`)} ref={(el) => void (partRefs.current[i] = el)} />
            ))}
            <path ref={totalRef} d={geo.totalPath} pathLength={1} className="spectrum__total" />
            <line x1="0" x2={W} y1={BASE} y2={BASE} className="spectrum__axis" />
            {peaks.map((p, i) => (
              <g key={i} className="spectrum__tick">
                <line x1={p.at} x2={p.at} y1={BASE} y2={BASE + 10} />
              </g>
            ))}
          </svg>
          <ol className="spectrum__labels">
            {peaks.map((p, i) => (
              <li
                key={p.label}
                ref={(el) => void (labelRefs.current[i] = el)}
                className={cx('spectrum__label', p.at < EDGE && 'is-start', p.at > W - EDGE && 'is-end')}
                style={vars({ '--x': `${(p.at / W) * 100}%`, '--y': `${(geo.tops[i] / H) * 100}%` })}
              >
                <span className="spectrum__num">{i + 1}</span>
                <span className="spectrum__name">{p.label}</span>
              </li>
            ))}
          </ol>
          {xLabel && (
            <span className="spectrum__xlabel" aria-hidden="true">
              {xLabel} →
            </span>
          )}
        </div>
      </div>
      <ol className="spectrum__legend" aria-hidden="true">
        {peaks.map((p, i) => (
          <li key={p.label}>
            <span className="spectrum__num">{i + 1}</span> {p.label}
          </li>
        ))}
      </ol>
      {caption && <figcaption className="fig-caption">{caption}</figcaption>}
    </figure>
  );
}
