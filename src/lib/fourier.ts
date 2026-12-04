/*
 * Epicycles: a closed line drawn by circles turning on circles.
 *
 * The data (made by scripts/fourier) is the line's Fourier series: for each circle a
 * whole-number frequency f and a complex coefficient c, so that the line at time
 * t ∈ [0, 1) is  z(t) = Σ c · e^(2πi·f·t).  The circles are sorted largest first.
 *
 * One inverse FFT gives every point of the line at once (a few ms); each frame then
 * only reveals more of it and works out the chain of circles for the current moment.
 */

export interface FourierData {
  width: number;
  height: number;
  samples: number;
  freq: number[];
  re: number[];
  im: number[];
  /** Run lengths of pen down / pen up / pen down…, starting with pen down. */
  pen: number[];
  /** Lettering only: the exact glyph outlines, for the final fill. */
  glyphs?: { d: string; char: string }[];
}

export interface Prepared {
  width: number;
  height: number;
  n: number;
  /** The line, n points. */
  xs: Float32Array;
  ys: Float32Array;
  /** pen[k] = 1 when the segment from point k to point k + 1 is inked. */
  pen: Uint8Array;
  /** Circles in drawing order (largest first); index 0 is the fixed centre. */
  f: Float64Array;
  cr: Float64Array;
  ci: Float64Array;
  r: Float64Array;
  circles: number;
  glyphs?: { d: string; char: string }[];
  /** How far the circles reach past each edge of the frame; the machine canvas is that much larger. */
  reach: Reach;
}

export interface Reach {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const TAU = Math.PI * 2;

/** In-place radix-2 FFT; sign +1 computes Σ x[k]·e^(+2πi·k·n/N). */
function fft(re: Float64Array, im: Float64Array, sign: 1 | -1) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (sign * TAU) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let ur = 1;
      let ui = 0;
      for (let j = 0; j < half; j++) {
        const a = i + j;
        const b = a + half;
        const tr = re[b] * ur - im[b] * ui;
        const ti = re[b] * ui + im[b] * ur;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nr = ur * wr - ui * wi;
        ui = ur * wi + ui * wr;
        ur = nr;
      }
    }
  }
}

export function prepare(d: FourierData): Prepared {
  const n = d.samples;
  if (n & (n - 1)) throw new Error('samples must be a power of two');
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const k = d.freq.length;
  const f = new Float64Array(k);
  const cr = new Float64Array(k);
  const ci = new Float64Array(k);
  const r = new Float64Array(k);
  for (let i = 0; i < k; i++) {
    const bin = ((d.freq[i] % n) + n) % n;
    re[bin] += d.re[i];
    im[bin] += d.im[i];
    f[i] = d.freq[i];
    cr[i] = d.re[i];
    ci[i] = d.im[i];
    r[i] = Math.hypot(d.re[i], d.im[i]);
  }
  fft(re, im, 1);
  const xs = new Float32Array(n);
  const ys = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = re[i];
    ys[i] = im[i];
  }
  const pen = new Uint8Array(n);
  let at = 0;
  d.pen.forEach((run, i) => {
    if (i % 2 === 0) pen.fill(1, at, Math.min(n, at + run));
    at += run;
  });
  return { width: d.width, height: d.height, n, xs, ys, pen, f, cr, ci, r, circles: k - 1, glyphs: d.glyphs, reach: reachOf(d.width, d.height, f, cr, ci, r) };
}

/** How far the big circles swing outside the drawing's frame during one turn (frame units). */
function reachOf(w: number, h: number, f: Float64Array, cr: Float64Array, ci: Float64Array, r: Float64Array): Reach {
  let x0 = 0;
  let y0 = 0;
  let x1 = w;
  let y1 = h;
  const m = Math.min(f.length, 80);
  for (let s = 0; s < 360; s++) {
    const t = s / 360;
    let x = cr[0];
    let y = ci[0];
    for (let i = 1; i < m; i++) {
      x0 = Math.min(x0, x - r[i]);
      y0 = Math.min(y0, y - r[i]);
      x1 = Math.max(x1, x + r[i]);
      y1 = Math.max(y1, y + r[i]);
      const a = TAU * f[i] * t;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      x += cr[i] * cos - ci[i] * sin;
      y += cr[i] * sin + ci[i] * cos;
    }
  }
  const pad = 4;
  return { left: -x0 + pad, top: -y0 + pad, right: x1 - w + pad, bottom: y1 - h + pad };
}

/* ── The drawing machine ─────────────────────────────────────────── */

export interface EngineOptions {
  /** Milliseconds for one full turn of the slowest circle, i.e. the whole drawing. */
  duration: number;
  /** Ink width in CSS px. */
  lineWidth: number;
  onDone?: () => void;
  /** Called every frame with progress 0…1 (keep it cheap: no React state). */
  onFrame?: (t: number) => void;
}

interface Palette {
  ink: string;
  ring: string;
  arm: string;
  tip: string;
  glow: string;
}

function readPalette(el: Element): Palette {
  const s = getComputedStyle(el);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    ink: v('--epi-ink', '#f7f1e8'),
    ring: v('--epi-ring', 'rgba(185, 181, 216, 0.5)'),
    arm: v('--epi-arm', 'rgba(247, 241, 232, 0.55)'),
    tip: v('--epi-tip', '#e8cf8c'),
    glow: v('--epi-glow', 'rgba(232, 207, 140, 0.55)'),
  };
}

export class EpicycleEngine {
  private t = 0;
  private drawnTo = 0;
  private raf = 0;
  private last = 0;
  private wanted = false;
  private visible = true;
  private finished = false;
  private cssW = 0;
  private dpr = 1;
  private scale = 1;
  private offX = 0;
  private offY = 0;
  private colors: Palette;
  private inkCtx: CanvasRenderingContext2D;
  private mCtx: CanvasRenderingContext2D;

  constructor(
    private p: Prepared,
    private host: HTMLElement,
    private ink: HTMLCanvasElement,
    private machine: HTMLCanvasElement,
    private opts: EngineOptions,
  ) {
    this.inkCtx = ink.getContext('2d')!;
    this.mCtx = machine.getContext('2d')!;
    this.colors = readPalette(host);
  }

  get progress() {
    return this.t;
  }

  get done() {
    return this.finished;
  }

  resize(cssW: number, cssH: number) {
    if (cssW < 1 || cssH < 1) return;
    this.cssW = cssW;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.scale = cssW / this.p.width;
    this.ink.width = Math.round(cssW * this.dpr);
    this.ink.height = Math.round(cssH * this.dpr);
    // the machine canvas bleeds past the frame so the big circles are never cut off
    const { left, top, right, bottom } = this.p.reach;
    this.machine.width = Math.round((cssW + (left + right) * this.scale) * this.dpr);
    this.machine.height = Math.round((cssH + (top + bottom) * this.scale) * this.dpr);
    this.offX = left * this.scale;
    this.offY = top * this.scale;
    this.colors = readPalette(this.host);
    const redo = this.drawnTo;
    this.drawnTo = 0;
    this.inkTo(redo);
    this.drawMachine();
  }

  /** Start or resume. */
  play() {
    if (this.finished) return;
    this.wanted = true;
    this.loop();
  }

  pause() {
    this.wanted = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  get playing() {
    return this.wanted && !this.finished;
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.loop();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  /** Jump to the finished drawing. */
  finish() {
    this.t = 1;
    this.inkTo(this.p.n);
    this.clearMachine();
    this.opts.onFrame?.(1);
    this.complete();
  }

  /** Wipe the paper and draw again from the start. */
  replay() {
    this.pause();
    this.t = 0;
    this.drawnTo = 0;
    this.finished = false;
    this.inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.inkCtx.clearRect(0, 0, this.ink.width, this.ink.height);
    this.colors = readPalette(this.host);
    this.drawMachine();
    this.play();
  }

  destroy() {
    this.pause();
  }

  private complete() {
    if (this.finished) return;
    this.finished = true;
    this.wanted = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.opts.onDone?.();
  }

  private loop() {
    if (this.raf || !this.wanted || !this.visible || this.finished) return;
    this.last = performance.now();
    const step = (now: number) => {
      // at most 1/20 s per frame, so a stalled tab does not leap ahead
      const dt = Math.min(now - this.last, 50);
      this.last = now;
      this.t = Math.min(1, this.t + dt / this.opts.duration);
      this.inkTo(Math.floor(this.t * this.p.n));
      this.opts.onFrame?.(this.t);
      if (this.t >= 1) {
        this.clearMachine();
        this.complete();
        return;
      }
      this.drawMachine();
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  /** Ink the line from where it stopped up to sample `target` (exclusive). */
  private inkTo(target: number) {
    const { xs, ys, pen, n } = this.p;
    if (!this.cssW) {
      // not laid out yet: remember the progress, resize() inks it
      this.drawnTo = Math.max(this.drawnTo, target);
      return;
    }
    if (target <= this.drawnTo) return;
    const c = this.inkCtx;
    const s = this.scale;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.strokeStyle = this.colors.ink;
    c.lineWidth = this.opts.lineWidth;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    let down = false;
    for (let k = this.drawnTo; k < target; k++) {
      const k2 = k + 1 === n ? 0 : k + 1;
      if (pen[k]) {
        if (!down) c.moveTo(xs[k] * s, ys[k] * s);
        c.lineTo(xs[k2] * s, ys[k2] * s);
        down = true;
      } else down = false;
    }
    c.stroke();
    this.drawnTo = target;
  }

  private clearMachine() {
    this.mCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.mCtx.clearRect(0, 0, this.machine.width, this.machine.height);
  }

  private drawMachine() {
    if (!this.cssW || this.finished) return;
    const { xs, ys, pen, n, f, cr, ci, r } = this.p;
    const c = this.mCtx;
    const s = this.scale;
    const col = this.colors;
    this.clearMachine();
    c.setTransform(this.dpr, 0, 0, this.dpr, this.offX * this.dpr, this.offY * this.dpr);

    const t = this.t;
    const tt = t * n;
    const k = Math.min(n - 1, Math.floor(tt));
    const k2 = k + 1 === n ? 0 : k + 1;
    const fr = tt - k;
    const tipX = (xs[k] + (xs[k2] - xs[k]) * fr) * s;
    const tipY = (ys[k] + (ys[k2] - ys[k]) * fr) * s;

    // the chain of circles, largest first, until they are smaller than a pixel
    let x = cr[0] * s;
    let y = ci[0] * s;
    const joints: number[] = [x, y];
    const rings: Array<[number, number, number]> = [];
    for (let i = 1; i < f.length; i++) {
      const rad = r[i] * s;
      if (rad < 0.3) break;
      const a = TAU * f[i] * t;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      if (rad >= 0.8) rings.push([x, y, rad]);
      x += (cr[i] * cos - ci[i] * sin) * s;
      y += (cr[i] * sin + ci[i] * cos) * s;
      joints.push(x, y);
    }
    joints.push(tipX, tipY);

    // circles: the big ones faint, the small ones near the pen a little stronger
    c.lineWidth = 0.75;
    c.strokeStyle = col.ring;
    const bands: Array<[number, number, number]> = [
      [0, 6, 0.42],
      [6, 30, 0.62],
      [30, rings.length, 0.85],
    ];
    for (const [from, to, alpha] of bands) {
      if (from >= rings.length) break;
      c.globalAlpha = alpha;
      c.beginPath();
      for (let i = from; i < Math.min(to, rings.length); i++) {
        const [cx, cy, rad] = rings[i];
        c.moveTo(cx + rad, cy);
        c.arc(cx, cy, rad, 0, TAU);
      }
      c.stroke();
    }
    c.globalAlpha = 1;

    // arms
    c.strokeStyle = col.arm;
    c.lineWidth = 0.9;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(joints[0], joints[1]);
    for (let i = 2; i < joints.length; i += 2) c.lineTo(joints[i], joints[i + 1]);
    c.stroke();
    c.fillStyle = col.arm;
    for (let i = 0; i < Math.min(joints.length - 2, 48); i += 2) {
      c.beginPath();
      c.arc(joints[i], joints[i + 1], i === 0 ? 2 : 1.15, 0, TAU);
      c.fill();
    }

    // fresh ink: the last stretch of line glows and cools behind the pen
    const tail = Math.max(24, Math.round(n / 140));
    const steps = 6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = col.tip;
    c.shadowColor = col.glow;
    c.shadowBlur = 8;
    for (let part = 0; part < steps; part++) {
      const a = k - Math.round((tail * (steps - part)) / steps);
      const b = k - Math.round((tail * (steps - part - 1)) / steps);
      c.globalAlpha = ((part + 1) / steps) ** 1.6;
      c.lineWidth = this.opts.lineWidth * (1 + (part + 1) / steps);
      c.beginPath();
      let down = false;
      for (let j = Math.max(0, a); j < b; j++) {
        if (pen[j]) {
          if (!down) c.moveTo(xs[j] * s, ys[j] * s);
          c.lineTo(xs[j + 1] * s, ys[j + 1] * s);
          down = true;
        } else down = false;
      }
      if (part === steps - 1 && pen[k]) {
        if (!down) c.moveTo(xs[k] * s, ys[k] * s);
        c.lineTo(tipX, tipY);
      }
      c.stroke();
    }
    c.shadowBlur = 0;
    c.globalAlpha = 1;

    // the pen: bright while drawing, dim while lifted between strokes
    const down = pen[k] === 1;
    const g = c.createRadialGradient(tipX, tipY, 0, tipX, tipY, down ? 14 : 8);
    g.addColorStop(0, col.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = down ? 1 : 0.5;
    c.fillStyle = g;
    c.beginPath();
    c.arc(tipX, tipY, down ? 14 : 8, 0, TAU);
    c.fill();
    c.fillStyle = col.tip;
    c.beginPath();
    c.arc(tipX, tipY, down ? 2.4 : 1.6, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  }
}
