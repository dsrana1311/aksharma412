"""
"Happy Birthday!" in Fraunces italic → glyph outlines → one path → epicycles.

    python lettering.py <fraunces-italic.woff2> <out-dir> [--preview DIR]

Writes birthday-wide.json (one line) and birthday-stacked.json ("Happy" over
"Birthday!", for phones). Each holds the Fourier terms of the outlines and, for the
final ink, the exact glyph outlines as SVG path data.
Needs fonttools, brotli and uharfbuzz besides the linework requirements.
"""

from __future__ import annotations

import argparse
import io
import json
from pathlib import Path

import numpy as np
import uharfbuzz as hb
from fontTools.ttLib import TTFont

import linework as lw

# Same settings as .ch06__letter in the stylesheet: italic, light, soft and wonky.
VARIATIONS = {'wght': 300, 'opsz': 144, 'SOFT': 100, 'WONK': 1}
TRACKING = -0.045  # em, the title's letter-spacing
EM = 400.0  # output units per em
LINE_GAP = 0.98  # em, baseline to baseline when stacked
PAD = 0.12  # em of padding around the ink


class Recorder:
    """fontTools-style pen that keeps contours as lists of drawing commands."""

    def __init__(self):
        self.contours: list[list[tuple]] = []

    def moveTo(self, p):
        self.contours.append([('M', p)])

    def lineTo(self, p):
        self.contours[-1].append(('L', p))

    def qCurveTo(self, *pts):
        # TrueType: implied on-curve points between consecutive off-curve points
        *offs, end = pts
        start = self.contours[-1][-1][-1]
        for i, c in enumerate(offs):
            nxt = end if i == len(offs) - 1 else ((c[0] + offs[i + 1][0]) / 2, (c[1] + offs[i + 1][1]) / 2)
            self.contours[-1].append(('Q', c, nxt))
            start = nxt

    def curveTo(self, c1, c2, p):
        self.contours[-1].append(('C', c1, c2, p))

    def closePath(self):
        pass

    def endPath(self):
        pass


def flatten(contour, tf, step=0.6) -> np.ndarray:
    pts = []
    cur = None
    for cmd in contour:
        if cmd[0] == 'M':
            cur = np.array(tf(cmd[1]))
            pts.append(cur)
        elif cmd[0] == 'L':
            cur = np.array(tf(cmd[1]))
            pts.append(cur)
        elif cmd[0] == 'Q':
            c, p = np.array(tf(cmd[1])), np.array(tf(cmd[2]))
            n = max(2, int(np.hypot(*(p - cur)) / step) + int(np.hypot(*(c - cur)) / step))
            t = np.linspace(0, 1, n + 1)[1:, None]
            pts.extend((1 - t) ** 2 * cur + 2 * (1 - t) * t * c + t**2 * p)
            cur = p
        elif cmd[0] == 'C':
            c1, c2, p = (np.array(tf(q)) for q in cmd[1:])
            n = max(2, int((np.hypot(*(c1 - cur)) + np.hypot(*(c2 - c1)) + np.hypot(*(p - c2))) / step))
            t = np.linspace(0, 1, n + 1)[1:, None]
            pts.extend((1 - t) ** 3 * cur + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t**2 * c2 + t**3 * p)
            cur = p
    p = np.array(pts)
    if np.hypot(*(p[0] - p[-1])) > 1e-6:
        p = np.vstack([p, p[:1]])
    return p


def svg_d(contours, tf) -> str:
    out = []
    f = lambda q: f'{tf(q)[0]:.1f} {tf(q)[1]:.1f}'  # noqa: E731
    for contour in contours:
        for cmd in contour:
            if cmd[0] == 'M':
                out.append('M' + f(cmd[1]))
            elif cmd[0] == 'L':
                out.append('L' + f(cmd[1]))
            elif cmd[0] == 'Q':
                out.append('Q' + f(cmd[1]) + ' ' + f(cmd[2]))
            elif cmd[0] == 'C':
                out.append('C' + f(cmd[1]) + ' ' + f(cmd[2]) + ' ' + f(cmd[3]))
        out.append('Z')
    return ''.join(out)


def union_outlines(glyphs, width, height, baselines, scale=4):
    """Rasterise every glyph (non-zero winding), merge them, and trace the merged ink.
    Returns [(outer, [holes])] left to right, in output units."""
    import cv2

    W, H = int(np.ceil(width * scale)), int(np.ceil(height * scale))
    ink = np.zeros((H, W), bool)
    for g in glyphs:
        wind = np.zeros((H, W), np.int16)
        for c in g['contours']:
            p = flatten(c, g['tf'], step=0.3)
            area = np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1])
            m = np.zeros((H, W), np.uint8)
            cv2.fillPoly(m, [np.round(p * scale * 16).astype(np.int32)], 1, cv2.LINE_8, shift=4)
            wind += np.int16(1 if area > 0 else -1) * m
        ink |= wind != 0
    cs, hier = cv2.findContours(ink.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    hier = hier[0]
    out = []
    for i, c in enumerate(cs):
        if hier[i][3] != -1:  # a hole; collected with its parent
            continue
        to_units = lambda cc: lw.smooth_polyline(cc[:, 0, :].astype(float), 2.0, closed=True) / scale  # noqa: E731
        outer = to_units(c)
        holes, j = [], hier[i][2]
        while j != -1:
            if cv2.contourArea(cs[j]) > 400 * scale * scale:  # pinholes between overlapping strokes
                holes.append(to_units(cs[j]))
            j = hier[j][0]
        out.append((outer, holes, float(outer[:, 0].min())))
    # line by line (nearest baseline below the middle of the x-height), then left to right
    line_of = lambda p: int(np.argmin([abs(float(p[:, 1].mean()) + 0.25 * EM - b) for b in baselines]))  # noqa: E731
    out.sort(key=lambda o: (line_of(o[0]), o[2]))
    return [(o, h) for o, h, _ in out]


def shape_line(font: hb.Font, upem: int, text: str):
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {'kern': True, 'liga': True})
    glyphs, x = [], 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        rec = Recorder()
        font.draw_glyph_with_pen(info.codepoint, rec)
        glyphs.append((x + pos.x_offset, pos.y_offset, rec.contours, info.cluster))
        x += pos.x_advance + TRACKING * upem
    return glyphs, x - TRACKING * upem


def build(font: hb.Font, upem: int, lines: list[str], samples: int, keep: int, out: Path, preview: Path | None):
    s = EM / upem
    shaped = [shape_line(font, upem, t) for t in lines]
    widest = max(w for _, w in shaped)
    # gather glyph geometry in output units (y down), each line centred
    glyphs = []
    for li, ((gl, width), text) in enumerate(zip(shaped, lines)):
        ox = (widest - width) / 2
        base = li * LINE_GAP * upem
        for gx, gy, contours, cluster in gl:
            if not contours:
                continue
            tf = (lambda gx=gx, gy=gy, ox=ox, base=base: lambda q: ((q[0] + gx + ox) * s, (-(q[1] + gy) + base) * s))()
            glyphs.append({'char': text[cluster], 'contours': contours, 'tf': tf})
    # bounds of the ink → frame with padding
    allpts = np.vstack([flatten(c, g['tf']) for g in glyphs for c in g['contours']])
    x0, y0 = allpts.min(0) - PAD * EM
    x1, y1 = allpts.max(0) + PAD * EM
    width, height = x1 - x0, y1 - y0
    for g in glyphs:
        inner = g['tf']
        g['tf'] = (lambda inner=inner: lambda q: (inner(q)[0] - x0, inner(q)[1] - y0))()

    # The italic letters overlap; trace the outline of their union so no lines cross inside.
    polys = []
    pen_at = np.array([0.0, height / 2])
    baselines = [li * LINE_GAP * EM - y0 for li in range(len(lines))]
    for outer, holes in union_outlines(glyphs, width, height, baselines):
        for p in [outer] + holes:
            k = int(np.argmin(np.hypot(*(p - pen_at).T)))
            p = np.vstack([p[k:], p[:k], p[k : k + 1]])
            p = lw.resample(p, 0.8)
            polys.append(p)
            pen_at = p[-1]

    z, pen = lw.build_curve(polys, samples, jump_speed=4.0, pen_up_over=0.5)
    terms = lw.epicycles(z, keep)
    fill = [{'d': svg_d(g['contours'], g['tf']), 'char': g['char']} for g in glyphs]
    size = lw.export(out, terms, samples, pen, width, height, extra={'glyphs': fill})
    total = sum(lw.poly_length(p) for p in polys)
    print(f'{out.name}: {len(polys)} contours, {total:.0f} units of outline, {width:.0f}x{height:.0f}, {size / 1024:.0f} KB')

    if preview:
        import cv2

        approx = lw.reconstruct(terms, samples)
        img = lw.render_preview(approx, pen, int(width), int(height), 1.0, faint=False)
        cv2.imwrite(str(preview / (out.stem + '.png')), img)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('font', type=Path)
    ap.add_argument('out', type=Path)
    ap.add_argument('--preview', type=Path)
    ap.add_argument('--samples', type=int, default=16384)
    ap.add_argument('--keep', type=int, default=2400)
    args = ap.parse_args()

    tt = TTFont(str(args.font))
    tt.flavor = None
    data = io.BytesIO()
    tt.save(data)
    face = hb.Face(hb.Blob(data.getvalue()))
    font = hb.Font(face)
    font.set_variations(VARIATIONS)
    upem = face.upem

    args.out.mkdir(parents=True, exist_ok=True)
    if args.preview:
        args.preview.mkdir(parents=True, exist_ok=True)
    build(font, upem, ['Happy Birthday!'], args.samples, args.keep, args.out / 'birthday-wide.json', args.preview)
    build(font, upem, ['Happy', 'Birthday!'], args.samples, args.keep, args.out / 'birthday-stacked.json', args.preview)


if __name__ == '__main__':
    main()
