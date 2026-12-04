import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { EpicycleEngine, prepare, type FourierData, type Prepared } from '../lib/fourier';
import { cx, vars } from '../lib/rich';

export interface EpicyclesHandle {
  play: () => void;
  pause: () => void;
  /** Show the finished drawing at once. */
  finish: () => void;
  /** Wipe it and draw again. */
  replay: () => void;
}

interface EpicyclesProps {
  ref?: Ref<EpicyclesHandle>;
  data: Prepared;
  /** Milliseconds for the whole drawing. */
  duration: number;
  /** Begin drawing (e.g. once scrolled into view). Later changes are ignored; use the handle. */
  start: boolean;
  /** Draw the finished line at once, without the circles (reduced motion, or already seen). */
  instant?: boolean;
  lineWidth?: number;
  className?: string;
  onDone?: () => void;
  /** A thin progress line under the drawing. */
  progress?: boolean;
}

/**
 * A closed line drawn by circles turning on circles (see lib/fourier.ts).
 * Two stacked canvases: the ink stays, the machine is redrawn every frame.
 * Decorative: the surrounding figure carries the accessible description.
 */
export function Epicycles({ ref, data, duration, start, instant = false, lineWidth = 1.25, className, onDone, progress = false }: EpicyclesProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const machineRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const engine = useRef<EpicycleEngine | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const host = hostRef.current!;
    const e = new EpicycleEngine(data, host, inkRef.current!, machineRef.current!, {
      duration,
      lineWidth,
      onDone: () => {
        host.classList.add('is-done');
        done.current?.();
      },
      onFrame: (t) => {
        if (barRef.current) barRef.current.style.transform = `scaleX(${t.toFixed(4)})`;
      },
    });
    engine.current = e;

    const ro = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      e.resize(box.width, box.height);
    });
    ro.observe(host);

    // pause whenever the drawing is off screen
    const io = new IntersectionObserver(([entry]) => e.setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(host);

    if (instant) e.finish();
    return () => {
      ro.disconnect();
      io.disconnect();
      e.destroy();
      engine.current = null;
    };
    // the engine is rebuilt only for new data; timing props are read once
  }, [data]);

  useEffect(() => {
    if (start && !instant) engine.current?.play();
  }, [start, instant, data]);

  useImperativeHandle(ref, () => ({
    play: () => engine.current?.play(),
    pause: () => engine.current?.pause(),
    finish: () => engine.current?.finish(),
    replay: () => {
      hostRef.current?.classList.remove('is-done');
      engine.current?.replay();
    },
  }));

  return (
    <div ref={hostRef} className={cx('epicycles', className)} style={vars({ '--epi-ratio': `${data.width} / ${data.height}` })} aria-hidden="true">
      <canvas ref={inkRef} className="epicycles__ink" />
      <canvas
        ref={machineRef}
        className="epicycles__machine"
        style={{
          left: `${(-data.reach.left / data.width) * 100}%`,
          top: `${(-data.reach.top / data.height) * 100}%`,
          width: `${((data.width + data.reach.left + data.reach.right) / data.width) * 100}%`,
          height: `${((data.height + data.reach.top + data.reach.bottom) / data.height) * 100}%`,
        }}
      />
      {progress && (
        <span className="epicycles__progress">
          <span ref={barRef} className="epicycles__bar" />
        </span>
      )}
    </div>
  );
}

type Loader = () => Promise<{ default: unknown }>;
const cache = new Map<Loader, Prepared>();

/** Loads a drawing's JSON on demand (its own chunk) and prepares it once. */
export function useFourierData(load: Loader | null): Prepared | null {
  const [data, setData] = useState<Prepared | null>(() => (load && cache.get(load)) || null);
  useEffect(() => {
    if (!load) return;
    const hit = cache.get(load);
    if (hit) {
      setData(hit);
      return;
    }
    let live = true;
    load()
      .then((m) => {
        const prepared = prepare(m.default as FourierData);
        cache.set(load, prepared);
        if (live) setData(prepared);
      })
      .catch(() => {
        /* the static fallback stays */
      });
    return () => {
      live = false;
    };
  }, [load]);
  return data;
}
