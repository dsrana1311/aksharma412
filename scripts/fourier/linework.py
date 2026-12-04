"""
Shared helpers: turn line drawings into ONE closed path, and that path into circles.

    raster lines  ->  skeleton graph  ->  polylines  ->  one ordered tour
                  ->  resampled closed curve z(t)  ->  DFT  ->  epicycles (JSON)

Used by portrait.py and lettering.py. Needs numpy, opencv-python-headless, scikit-image.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import cv2
import numpy as np
from skimage.morphology import skeletonize

# ── skeleton → polylines ────────────────────────────────────────────────────

_ORTHO = ((-1, 0), (1, 0), (0, -1), (0, 1))
_DIAG = ((-1, -1), (-1, 1), (1, -1), (1, 1))


def skeleton_polylines(lines: np.ndarray, spur: int = 6) -> list[np.ndarray]:
    """Thin a boolean line image and walk it into polylines of (x, y) points.

    Uses m-adjacency (a diagonal neighbour counts only if no orthogonal pixel already
    links the two), so staircase corners do not read as junctions.
    """
    sk = skeletonize(lines.astype(bool))
    ys, xs = np.nonzero(sk)
    pix = set(zip(ys.tolist(), xs.tolist()))

    def nbrs(p):
        y, x = p
        out = [(y + dy, x + dx) for dy, dx in _ORTHO if (y + dy, x + dx) in pix]
        for dy, dx in _DIAG:
            q = (y + dy, x + dx)
            if q in pix and (y + dy, x) not in pix and (y, x + dx) not in pix:
                out.append(q)
        return out

    adj = {p: nbrs(p) for p in pix}
    deg = {p: len(n) for p, n in adj.items()}
    used: set[tuple] = set()
    paths: list[list[tuple]] = []

    def walk(a, b):
        path = [a, b]
        used.add((a, b))
        used.add((b, a))
        prev, cur = a, b
        while deg[cur] == 2:
            nxt = [q for q in adj[cur] if q != prev and (cur, q) not in used]
            if not nxt:
                break
            q = nxt[0]
            used.add((cur, q))
            used.add((q, cur))
            path.append(q)
            prev, cur = cur, q
        return path

    for p in pix:
        if deg[p] != 2:
            for q in adj[p]:
                if (p, q) not in used:
                    paths.append(walk(p, q))
    for p in pix:  # closed loops with no junction or end
        if deg[p] == 2:
            for q in adj[p]:
                if (p, q) not in used:
                    paths.append(walk(p, q))

    # prune short spurs hanging off junctions
    out = []
    for path in paths:
        a, b = path[0], path[-1]
        dangling = (deg[a] == 1) != (deg[b] == 1)
        if dangling and len(path) < spur:
            continue
        if deg[a] == 1 and deg[b] == 1 and len(path) < 3:
            continue
        out.append(np.array([(x, y) for y, x in path], dtype=np.float64))
    return out


def poly_length(p: np.ndarray) -> float:
    return float(np.sum(np.hypot(*np.diff(p, axis=0).T))) if len(p) > 1 else 0.0


def smooth_polyline(p: np.ndarray, sigma: float, closed: bool = False) -> np.ndarray:
    """Gaussian smoothing along the line; the end points stay where they are."""
    if sigma <= 0 or len(p) < 5:
        return p
    r = int(math.ceil(3 * sigma))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    if closed:
        ext = np.concatenate([p[-r:], p, p[:r]])
        out = np.stack([np.convolve(ext[:, i], k, mode='valid') for i in range(2)], 1)
        return out
    ext = np.concatenate([np.repeat(p[:1], r, 0), p, np.repeat(p[-1:], r, 0)])
    out = np.stack([np.convolve(ext[:, i], k, mode='valid') for i in range(2)], 1)
    out[0], out[-1] = p[0], p[-1]
    return out


def resample(p: np.ndarray, step: float) -> np.ndarray:
    seg = np.hypot(*np.diff(p, axis=0).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    if s[-1] < step:
        return p[[0, -1]] if len(p) > 1 else p
    t = np.linspace(0, s[-1], max(2, int(round(s[-1] / step)) + 1))
    return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)


def draw_polylines(shape, polys, thickness=2, value=255) -> np.ndarray:
    img = np.zeros(shape[:2], np.uint8)
    for p in polys:
        if len(p) >= 2:
            cv2.polylines(img, [np.round(p * 4).astype(np.int32)], False, value, thickness, cv2.LINE_AA, shift=2)
    return img


# ── many polylines → one tour ───────────────────────────────────────────────


def order_tour(polys: list[np.ndarray], start: tuple[float, float], passes: int = 3) -> list[tuple[int, bool]]:
    """Greedy nearest-end ordering (each line may be reversed), then 2-opt on the jumps.
    Returns (index, reversed) pairs in drawing order."""
    remaining = list(range(len(polys)))
    heads = np.array([p[0] for p in polys])
    tails = np.array([p[-1] for p in polys])
    alive = np.ones(len(polys), bool)
    cur = np.array(start, float)
    seq: list[tuple[int, bool]] = []
    for _ in range(len(polys)):
        dh = np.hypot(*(heads - cur).T)
        dt = np.hypot(*(tails - cur).T)
        dh[~alive] = np.inf
        dt[~alive] = np.inf
        i, j = int(np.argmin(dh)), int(np.argmin(dt))
        if dh[i] <= dt[j]:
            seq.append((i, False))
            cur = tails[i]
            alive[i] = False
        else:
            seq.append((j, True))
            cur = heads[j]
            alive[j] = False
    del remaining

    def ends(k):
        i, rev = seq[k]
        a, b = polys[i][0], polys[i][-1]
        return (b, a) if rev else (a, b)

    # 2-opt: reversing seq[i+1..j] flips each line inside it too.
    n = len(seq)
    for _ in range(passes):
        improved = False
        E = [ends(k) for k in range(n)]
        S = np.array([e[0] for e in E])  # start of each line
        T = np.array([e[1] for e in E])  # end of each line
        for i in range(n - 2):
            a_end = T[i]
            # current: T[i] -> S[i+1] ... T[j] -> S[j+1];  new: T[i] -> T[j] ... S[i+1] -> S[j+1]
            js = np.arange(i + 2, n)
            nxt = np.where(js + 1 < n, js + 1, -1)
            d_old = np.hypot(*(a_end - S[i + 1])) + np.where(nxt >= 0, np.hypot(*(T[js] - S[nxt]).T), 0)
            d_new = np.hypot(*(a_end - T[js]).T) + np.where(nxt >= 0, np.hypot(*(S[i + 1] - S[nxt]).T), 0)
            gain = d_old - d_new
            k = int(np.argmax(gain))
            if gain[k] > 1e-6:
                j = int(js[k])
                seq[i + 1 : j + 1] = [(idx, not rev) for idx, rev in reversed(seq[i + 1 : j + 1])]
                E = [ends(m) for m in range(n)]
                S = np.array([e[0] for e in E])
                T = np.array([e[1] for e in E])
                improved = True
        if not improved:
            break
    return seq


# ── tour → closed curve → epicycles ─────────────────────────────────────────


def build_curve(tour: list[np.ndarray], n: int, jump_speed: float = 3.0, pen_up_over: float = 6.0,
                weights: list[float] | None = None):
    """Join the tour into one closed curve, sampled at n points.

    Drawn lines are sampled evenly by length, times the stroke's weight (more weight: the
    pen moves slower there and gets more of the circles' detail); jumps between lines (and
    the closing jump) move `jump_speed` times faster. Returns (z, pen) where pen[k] is 1
    while drawing and 0 during a jump longer than `pen_up_over` units (the pen lifts).
    """
    def tangent(p, at_end):
        k = min(len(p) - 1, 4)
        d = (p[-1] - p[-1 - k]) if at_end else (p[k] - p[0])
        n_ = float(np.hypot(*d))
        return d / n_ if n_ > 1e-9 else np.zeros(2)

    # Build (point, time, ink) with time running at `weight` per unit of drawn line.
    pts, times, ink = [], [], []
    clock = 0.0
    for idx, p in enumerate(tour):
        wt = weights[idx] if weights else 1.0
        seg = np.concatenate([[0.0], np.hypot(*np.diff(p, axis=0).T)])
        pts.append(p)
        times.append(clock + np.cumsum(seg) * wt)
        ink.append(np.ones(len(p), bool))
        clock = times[-1][-1]
        nxt = tour[(idx + 1) % len(tour)]
        wn = weights[(idx + 1) % len(tour)] if weights else 1.0
        a, b = p[-1], nxt[0]
        gap = float(np.hypot(*(b - a)))
        if gap <= 1e-9:
            continue
        if gap <= pen_up_over:  # short, visible link: straight, at drawing pace
            m = max(2, int(np.ceil(gap)))
            u = np.linspace(0, 1, m + 1)[1:-1, None]
            pts.append(a + (b - a) * u)
            times.append(clock + u[:, 0] * gap * wt)
            ink.append(np.ones(len(u), bool))
            clock += gap * wt
            continue
        # hidden jump: a Hermite curve that leaves and arrives along the strokes, with the
        # pen's speed continuous at both ends, so the circles need no sharp corner here
        dur = max(6.0, gap / jump_speed)
        m0 = tangent(p, True) * dur / wt
        m1 = tangent(nxt, False) * dur / wn
        steps = max(8, int(dur * 3))
        u = np.linspace(0, 1, steps + 1)[1:-1, None]
        h00, h10 = 2 * u**3 - 3 * u**2 + 1, u**3 - 2 * u**2 + u
        h01, h11 = -2 * u**3 + 3 * u**2, u**3 - u**2
        pts.append(h00 * a + h10 * m0 + h01 * b + h11 * m1)
        times.append(clock + u[:, 0] * dur)
        ink.append(np.zeros(len(u), bool))
        clock += dur
    P = np.concatenate(pts)
    T = np.concatenate(times)
    INK = np.concatenate(ink)
    # the loop closes back at the first point at time `clock`
    Pc = np.vstack([P, P[:1]])
    Tc = np.concatenate([T, [clock]])
    INKc = np.concatenate([INK, INK[:1]])
    t = np.linspace(0, clock, n, endpoint=False)
    x = np.interp(t, Tc, Pc[:, 0])
    y = np.interp(t, Tc, Pc[:, 1])
    idx = np.clip(np.searchsorted(Tc, t, side='right') - 1, 0, len(INKc) - 2)
    pen = (INKc[idx] & INKc[idx + 1]).astype(np.uint8)
    return x + 1j * y, pen


def epicycles(z: np.ndarray, keep: int):
    """DFT of the closed curve; the `keep` largest terms, biggest first (after the centre)."""
    n = len(z)
    c = np.fft.fft(z) / n
    f = np.fft.fftfreq(n, d=1.0 / n).astype(int)
    order = np.argsort(-np.abs(c))
    order = [k for k in order if f[k] != 0][: keep - 1]
    centre = c[f == 0][0]
    terms = [(0, centre)] + [(int(f[k]), c[k]) for k in order]
    return terms


def reconstruct(terms, n: int) -> np.ndarray:
    t = np.arange(n) / n
    z = np.zeros(n, complex)
    for f, c in terms:
        z += c * np.exp(2j * np.pi * f * t)
    return z


def pen_runs(pen: np.ndarray) -> list[int]:
    """Run-length encoding of the pen mask, starting with a pen-down run (may be 0)."""
    runs, cur, count = [], 1, 0
    for v in pen.tolist():
        if v == cur:
            count += 1
        else:
            runs.append(count)
            cur, count = v, 1
    runs.append(count)
    return runs


def export(path: Path, terms, n: int, pen: np.ndarray, width: float, height: float, extra: dict | None = None):
    """Compact JSON: freq / re / im arrays (frame units, 2 decimals), pen runs."""
    data = {
        'width': round(width, 2),
        'height': round(height, 2),
        'samples': n,
        'freq': [f for f, _ in terms],
        're': [round(float(c.real), 3) for _, c in terms],
        'im': [round(float(c.imag), 3) for _, c in terms],
        'pen': pen_runs(pen),
    }
    if extra:
        data.update(extra)
    path.write_text(json.dumps(data, separators=(',', ':')))
    return path.stat().st_size


def render_preview(z: np.ndarray, pen: np.ndarray, w: int, h: int, scale: float = 1.0, faint: bool = True) -> np.ndarray:
    img = np.full((int(h * scale), int(w * scale)), 255, np.uint8)
    pts = np.stack([z.real, z.imag], 1) * scale
    for k in range(len(z)):
        a, b = pts[k], pts[(k + 1) % len(z)]
        down = pen[k] and pen[(k + 1) % len(z)]
        if down:
            cv2.line(img, tuple(np.round(a * 4).astype(int)), tuple(np.round(b * 4).astype(int)), 30, 1, cv2.LINE_AA, shift=2)
        elif faint:
            cv2.line(img, tuple(np.round(a * 4).astype(int)), tuple(np.round(b * 4).astype(int)), 225, 1, cv2.LINE_AA, shift=2)
    return img
