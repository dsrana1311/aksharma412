import { prefersReducedMotion } from './hooks';

/*
 * Paper-punch confetti: small discs and strips in the palette, thrown once from a
 * point and allowed to fall. A temporary canvas is created and removed afterwards.
 */

const COLOURS = ['#E8CF8C', '#E8B7A5', '#B9B5D8', '#A9B9A2', '#493B50', '#FFFFFF', '#D8C9B8'];

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  spin: number;
  angle: number;
  disc: boolean;
  colour: string;
  life: number;
}

let running = 0;

export function throwConfetti(originX: number, originY: number, count = 56) {
  if (prefersReducedMotion() || running > 2) return;
  running++;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    running--;
    return;
  }
  ctx.scale(dpr, dpr);

  const pieces: Piece[] = Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95;
    const speed = 6 + Math.random() * 8;
    return {
      x: originX + (Math.random() - 0.5) * 60,
      y: originY + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 2.6 + Math.random() * 3.2,
      spin: (Math.random() - 0.5) * 0.3,
      angle: Math.random() * Math.PI,
      disc: i % 3 !== 0,
      colour: COLOURS[i % COLOURS.length],
      life: 0,
    };
  });

  const DURATION = 170; // frames
  let frame = 0;
  const tick = () => {
    frame++;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of pieces) {
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.24;
      p.x += p.vx + Math.sin((frame + p.r * 10) / 14) * 0.4;
      p.y += p.vy;
      p.angle += p.spin;
      const fade = frame > DURATION * 0.6 ? 1 - (frame - DURATION * 0.6) / (DURATION * 0.4) : 1;
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.colour;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.disc) {
        ctx.scale(1, Math.abs(Math.cos(p.angle * 1.3)) * 0.6 + 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.colour === '#FFFFFF') {
          ctx.strokeStyle = 'rgba(73,59,80,0.25)';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      } else {
        ctx.fillRect(-p.r * 1.4, -p.r * 0.45, p.r * 2.8, p.r * 0.9);
      }
      ctx.restore();
    }
    if (frame < DURATION) requestAnimationFrame(tick);
    else {
      canvas.remove();
      running--;
    }
  };
  requestAnimationFrame(tick);
}
