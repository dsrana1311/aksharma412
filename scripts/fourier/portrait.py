"""
Photograph → one continuous line → epicycles.

    python portrait.py <photo.jpg> <out.json> [--preview DIR]

The photo itself never leaves your machine: only the line's Fourier coefficients are
written to <out.json>. The crop and the segmentation seeds below are tuned for the
portrait used on the site (subject against a stone wall, hands on hips).

Layers that make the drawing, merged into one line before tracing:
  1. outlines of the regions: background / skin / hair / shirt
  2. face detail (glasses, eyes, brows, nose, smile) from Canny edges inside the face
  3. a few long hair strands
  4. a few ribs of the knit, the collar and the cuffs
"""

from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np

import linework as lw

A = lambda pts: np.array(pts, np.int32)  # noqa: E731

# Crop in the original photo, as fractions (x0, y0, x1, y1): top of the hair to the hands.
CROP = (55 / 600, 195 / 900, 565 / 600, 800 / 900)
H = 1400  # working height in px; all seed coordinates below are in this frame (1180 x 1400)


def load(path: Path) -> np.ndarray:
    im = cv2.imread(str(path))
    if im is None:
        raise SystemExit(f'cannot read {path}')
    h, w = im.shape[:2]
    x0, y0, x1, y1 = int(CROP[0] * w), int(CROP[1] * h), int(CROP[2] * w), int(CROP[3] * h)
    crop = im[y0:y1, x0:x1]
    s = H / crop.shape[0]
    return cv2.resize(crop, (int(round(crop.shape[1] * s)), H), interpolation=cv2.INTER_AREA)


def keep_large(mask: np.ndarray, min_area: int) -> np.ndarray:
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    out = np.zeros(mask.shape, bool)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= min_area:
            out |= lab == i
    return out


def fill_holes(mask: np.ndarray, max_area: int) -> np.ndarray:
    inv = (~mask).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
    out = mask.copy()
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < max_area:
            out |= lab == i
    return out


def smooth_mask(mask: np.ndarray, sigma: float) -> np.ndarray:
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), sigma) > 0.5


def segment(crop: np.ndarray):
    h, w = crop.shape[:2]
    # person vs wall
    gm = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    person = A([(470, 50), (620, 45), (760, 110), (860, 280), (930, 560), (1000, 700), (1080, 880), (1160, 1150),
                (1170, 1230), (1060, 1320), (900, 1400), (250, 1400), (60, 1260), (20, 1150), (120, 860), (190, 650),
                (260, 300), (360, 110)])
    cv2.fillPoly(gm, [person], cv2.GC_PR_FGD)
    for p in [A([(440, 200), (700, 200), (710, 450), (640, 520), (500, 520), (430, 440)]),
              A([(320, 700), (800, 700), (820, 1380), (300, 1380)]),
              A([(330, 350), (400, 300), (420, 700), (300, 800), (280, 700)]),
              A([(760, 330), (820, 330), (860, 700), (800, 800), (760, 600)]),
              A([(60, 1190), (110, 1210), (250, 1300), (240, 1330), (120, 1260), (60, 1220)]),
              A([(1130, 1190), (1000, 1280), (930, 1330), (940, 1350), (1020, 1300), (1140, 1220)]),
              A([(90, 1000), (200, 1000), (200, 1120), (70, 1120)]),
              A([(990, 950), (1060, 980), (1110, 1120), (1010, 1100)])]:
        cv2.fillPoly(gm, [p], cv2.GC_FGD)
    for p in [A([(0, 0), (1180, 0), (1180, 30), (0, 30)]),
              A([(0, 0), (300, 0), (250, 150), (150, 600), (60, 1000), (0, 1080)]),
              A([(860, 0), (1180, 0), (1180, 1120), (1150, 1080), (1080, 900), (1030, 760), (1000, 620), (930, 300)]),
              A([(876, 1020), (900, 1015), (915, 1120), (900, 1190), (884, 1140)]),
              A([(0, 1290), (60, 1320), (130, 1400), (0, 1400)]),
              A([(1180, 1280), (1180, 1400), (1000, 1400), (1080, 1330)])]:
        cv2.fillPoly(gm, [p], cv2.GC_BGD)
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(crop, gm, None, bgd, fgd, 10, cv2.GC_INIT_WITH_MASK)
    m = (gm == cv2.GC_FGD) | (gm == cv2.GC_PR_FGD)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    m = fill_holes(keep_large(m, 100000), 6000)

    # skin
    ycc = cv2.cvtColor(crop, cv2.COLOR_BGR2YCrCb)
    skin = ((ycc[..., 1] > 136) & (ycc[..., 2] < 132) & (ycc[..., 0] > 60) & m).astype(np.uint8)
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    skin = cv2.morphologyEx(skin, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
    skin = fill_holes(keep_large(skin, 3000), 20000)

    # hair vs shirt
    gm = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    cv2.fillPoly(gm, [A([(250, 300), (930, 300), (1000, 700), (820, 640), (780, 620), (400, 620), (330, 700), (200, 700)])], cv2.GC_PR_FGD)
    for p in [A([(380, 60), (700, 60), (780, 160), (420, 160)]), A([(300, 300), (380, 300), (360, 600), (280, 640)]),
              A([(790, 300), (840, 300), (880, 640), (820, 640)])]:
        cv2.fillPoly(gm, [p], cv2.GC_FGD)
    for p in [A([(450, 760), (740, 760), (760, 1380), (430, 1380)]), A([(70, 1030), (190, 1030), (190, 1120), (60, 1130)]),
              A([(1010, 1000), (1080, 1000), (1110, 1110), (1030, 1110)])]:
        cv2.fillPoly(gm, [p], cv2.GC_BGD)
    gm[~m] = cv2.GC_BGD
    gm[skin] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(crop, gm, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    hair = ((gm == cv2.GC_FGD) | (gm == cv2.GC_PR_FGD)).astype(np.uint8)
    hair = cv2.morphologyEx(hair, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    hair = cv2.morphologyEx(hair, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 0
    hair = keep_large(hair, 5000)

    # one clean label map: 0 wall, 1 skin, 2 hair, 3 shirt (small shirt crumbs join the hair)
    m = smooth_mask(m, 3)
    skin = smooth_mask(skin, 4) & m
    hair = smooth_mask(hair, 3) & m & ~skin
    shirt = m & ~skin & ~hair
    crumbs = shirt & ~keep_large(shirt, 20000)
    # the shadowed side of the neck reads as dark "shirt": above the collar it is skin
    above_collar = np.zeros_like(shirt)
    above_collar[:640, 480:700] = True
    neck_shadow = shirt & above_collar
    skin |= neck_shadow
    shirt &= ~neck_shadow
    hair |= crumbs
    shirt &= ~crumbs
    labels = np.zeros((h, w), np.uint8)
    labels[skin] = 1
    labels[hair] = 2
    labels[shirt] = 3
    return labels


def region_lines(labels: np.ndarray) -> np.ndarray:
    """1-px lines wherever the label changes (shared, so no double lines)."""
    b = np.zeros(labels.shape, bool)
    b[:, :-1] |= labels[:, :-1] != labels[:, 1:]
    b[:-1, :] |= labels[:-1, :] != labels[1:, :]
    return b


# Approximate lens rims (centre x, centre y, semi-axis x, semi-axis y), refined from the edges.
LENSES = [(495.5, 326, 64.5, 49), (651.5, 323, 65.5, 49)]


def lens_band(shape, lens, lo=0.84, hi=1.16) -> np.ndarray:
    cx, cy, a, b = lens
    yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]]
    r = np.hypot((xx - cx) / a, (yy - cy) / b)
    return (r > lo) & (r < hi)


def glasses_lines(crop: np.ndarray) -> list[np.ndarray]:
    """Each lens traced by angle: outer rim radius per angle from faint edges, smoothed into
    one closed curve; plus the heavy upper rim as a second arc just inside it."""
    gray = cv2.cvtColor(cv2.bilateralFilter(crop, 9, 30, 7), cv2.COLOR_BGR2GRAY)
    e = cv2.Canny(cv2.GaussianBlur(gray, (0, 0), 1.6), 8, 24, L2gradient=True) > 0
    out = []
    bins = 144
    for lens in LENSES:
        cx, cy, a, b = lens
        ys, xs = np.nonzero(e & lens_band(e.shape, lens, 0.9, 1.1))
        ang = np.arctan2((ys - cy) / b, (xs - cx) / a)
        rad = np.hypot((xs - cx) / a, (ys - cy) / b)
        k = ((ang + np.pi) / (2 * np.pi) * bins).astype(int) % bins
        r = np.full(bins, np.nan)
        for i in range(bins):
            v = rad[k == i]
            if len(v) >= 2:
                r[i] = np.percentile(v, 80)  # the outer edge of the rim
        # fill gaps around the circle, then smooth circularly
        idx = np.arange(bins)
        good = ~np.isnan(r)
        r = np.interp(idx, np.concatenate([idx[good] - bins, idx[good], idx[good] + bins]), np.tile(r[good], 3))
        kern = np.exp(-0.5 * (np.arange(-6, 7) / 2.5) ** 2)
        kern /= kern.sum()
        r = np.convolve(np.concatenate([r[-6:], r, r[:6]]), kern, mode='valid')
        r = np.clip(r, 0.93, 1.07)
        t = (idx + 0.5) / bins * 2 * np.pi - np.pi
        rim = np.stack([cx + a * r * np.cos(t), cy + b * r * np.sin(t)], 1)
        rim = lw.resample(np.vstack([rim, rim[:1]]), 1.0)
        out.append(rim)
        # heavy upper rim: an inner arc across the top third
        top = (t > -np.pi * 0.86) & (t < -np.pi * 0.14)
        inner = np.stack([cx + a * (r - 0.11) * np.cos(t), cy + b * (r - 0.2) * np.sin(t)], 1)[top]
        out.append(lw.smooth_polyline(inner, 2.0))
    return out


# Smile and eyes, located in the 1180 x 1400 working frame.
MOUTH = (567, 420, 78, 26)  # ellipse around the open smile
IRISES = [(500, 298, 9), (631, 300, 9)]  # centre x, centre y, radius


def smile_mask(crop: np.ndarray) -> np.ndarray:
    """The open smile: white (not pink) teeth plus the dark corners, as one shape."""
    lab = cv2.cvtColor(crop, cv2.COLOR_BGR2LAB)
    L = cv2.GaussianBlur(lab[..., 0], (0, 0), 1.2)
    a = cv2.GaussianBlur(lab[..., 1], (0, 0), 1.2)
    h, w = L.shape
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy, ax, ay = MOUTH
    roi = ((xx - cx) / ax) ** 2 + ((yy - cy) / ay) ** 2 < 1
    m = ((((L > 160) & (a < 142)) | (L < 80)) & roi).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    return keep_large(m > 0, 400) & keep_largest(m > 0)


def keep_largest(mask: np.ndarray) -> np.ndarray:
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    if n < 2:
        return mask
    return lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))


BROWS = [(440, 240, 548, 282), (598, 240, 712, 282)]  # search boxes x0, y0, x1, y1


def brow_masks(crop: np.ndarray) -> list[np.ndarray]:
    """Each eyebrow: pixels clearly darker than the surrounding forehead."""
    L = cv2.GaussianBlur(cv2.cvtColor(crop, cv2.COLOR_BGR2LAB)[..., 0], (0, 0), 1.5).astype(np.float32)
    bg = cv2.GaussianBlur(L, (0, 0), 12)
    out = []
    for x0, y0, x1, y1 in BROWS:
        m = (L[y0:y1, x0:x1] < bg[y0:y1, x0:x1] - 14).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
        full = np.zeros(L.shape, bool)
        full[y0:y1, x0:x1] = keep_largest(m > 0)
        out.append(full)
    return out


def closed_outline(mask: np.ndarray, sigma: float) -> list[np.ndarray]:
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        p = lw.smooth_polyline(c[:, 0, :].astype(float), sigma, closed=True)
        out.append(np.vstack([p, p[:1]]))
    return out


def tooth_gaps(crop: np.ndarray, smile: np.ndarray) -> list[np.ndarray]:
    """Short upright strokes where a column across the teeth is darker than its neighbours."""
    L = cv2.GaussianBlur(cv2.cvtColor(crop, cv2.COLOR_BGR2LAB)[..., 0], (0, 0), 1.0).astype(np.float32)
    ys, xs = np.nonzero(smile)
    x0, x1 = xs.min(), xs.max()
    span = x1 - x0
    cols, top, bot = [], [], []
    for x in range(x0, x1 + 1):
        col = np.nonzero(smile[:, x])[0]
        if len(col) < 6:
            cols.append(np.nan), top.append(0), bot.append(0)
            continue
        cols.append(float(np.median(L[col, x])))
        top.append(col.min())
        bot.append(col.max())
    prof = np.array(cols)
    good = ~np.isnan(prof)
    prof = np.interp(np.arange(len(prof)), np.nonzero(good)[0], prof[good])
    prof = np.convolve(prof, np.ones(3) / 3, mode='same')
    out = []
    for i in range(3, len(prof) - 3):
        x = x0 + i
        if not (x0 + 0.2 * span < x < x1 - 0.12 * span):  # front teeth only, not the dark corners
            continue
        window = prof[i - 3 : i + 4]
        if prof[i] == window.min() and window.max() - prof[i] > 9 and bot[i] - top[i] > 8:
            h = bot[i] - top[i]
            out.append(np.array([[x, top[i] + 0.18 * h], [x - 0.6, bot[i] - 0.12 * h]], float))
    return out


def feature_lines(crop: np.ndarray) -> list[np.ndarray]:
    """Brows and smile as clean outlines, the gaps between the front teeth, the irises."""
    out = []
    for brow in brow_masks(crop):
        out += closed_outline(brow, 2.0)
    smile = smile_mask(crop)
    out += closed_outline(smile, 2.2)
    out += tooth_gaps(crop, smile)
    for cx, cy, r in IRISES:  # the lower part of each iris; the upper lid hides the rest
        t = np.radians(np.linspace(-30, 210, 60))
        out.append(np.stack([cx + r * np.cos(t), cy + r * np.sin(t)], 1))
    return out


def face_lines(crop: np.ndarray, labels: np.ndarray, boundary: np.ndarray) -> list[np.ndarray]:
    """Eyes, brows, nose, lips, chin, bridge and temples: Canny edges inside the face only."""
    gray = cv2.cvtColor(cv2.bilateralFilter(crop, 9, 30, 7), cv2.COLOR_BGR2GRAY)
    g = cv2.GaussianBlur(gray, (0, 0), 1.8)
    e = cv2.Canny(g, 20, 55, L2gradient=True) > 0
    for lens in LENSES:  # the rims come from glasses_lines
        e &= ~lens_band(e.shape, lens, 0.86, 1.14)
    e &= ~(cv2.dilate(smile_mask(crop).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0)
    for brow in brow_masks(crop):  # the brows come from feature_lines
        e &= ~(cv2.dilate(brow.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) > 0)
    skin = labels == 1
    face = np.zeros_like(skin)
    face[130:600, 380:800] = True  # the head, not the arms
    zone = cv2.dilate(skin.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    zone &= face
    # glasses temples run over the hair at both sides
    zone[250:335, 395:445] = True
    zone[250:335, 700:770] = True
    # leave the outline of the face to the region lines
    near_outline = cv2.dilate(boundary.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) > 0
    zone &= ~near_outline
    polys = lw.skeleton_polylines(e & zone, spur=4)
    return [lw.smooth_polyline(p, 1.2) for p in polys if lw.poly_length(p) >= 12]


def flow_field(gray: np.ndarray, inner: float = 1.5, outer: float = 9.0):
    """Unit vectors along the strands: the structure tensor's minor eigenvector."""
    g = cv2.GaussianBlur(gray.astype(np.float32), (0, 0), inner)
    gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)
    jxx = cv2.GaussianBlur(gx * gx, (0, 0), outer)
    jxy = cv2.GaussianBlur(gx * gy, (0, 0), outer)
    jyy = cv2.GaussianBlur(gy * gy, (0, 0), outer)
    theta = 0.5 * np.arctan2(2 * jxy, jxx - jyy) + np.pi / 2
    return np.cos(theta), np.sin(theta)


def streamlines(region: np.ndarray, vx: np.ndarray, vy: np.ndarray, sep: float, min_len: float,
                seed: int = 7, max_turn: float = 0.86) -> list[np.ndarray]:
    """Evenly spaced streamlines through a direction field, inside `region` (Jobard–Lefer style)."""
    h, w = region.shape
    d_test = sep * 0.5
    cell = d_test
    grid: dict[tuple[int, int], list[np.ndarray]] = {}

    def near(p, d):
        cx, cy = int(p[0] // cell), int(p[1] // cell)
        r = int(np.ceil(d / cell))
        for i in range(cx - r, cx + r + 1):
            for j in range(cy - r, cy + r + 1):
                for q in grid.get((i, j), ()):
                    if (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < d * d:
                        return True
        return False

    def field(p):
        x, y = int(round(p[0])), int(round(p[1]))
        return np.array([vx[y, x], vy[y, x]])

    def inside(p):
        x, y = int(round(p[0])), int(round(p[1]))
        return 0 <= x < w and 0 <= y < h and region[y, x]

    def integrate(p0, sign):
        pts, p = [], p0.astype(float)
        d = field(p) * sign
        for _ in range(900):
            v = field(p)
            if v @ d < 0:
                v = -v
            mid = p + v * 1.0
            if not inside(mid):
                break
            v2 = field(mid)
            if v2 @ v < 0:
                v2 = -v2
            if v2 @ d < max_turn:  # no sharp turns
                break
            nxt = p + v2 * 2.0
            if not inside(nxt) or near(nxt, d_test):
                break
            pts.append(nxt)
            d, p = v2, nxt
        return pts

    rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(region)
    order = rng.permutation(len(xs))
    lines = []
    for k in order[:: max(1, len(order) // 6000)]:
        p0 = np.array([xs[k], ys[k]], float)
        if near(p0, sep):
            continue
        fwd = integrate(p0, 1)
        bwd = integrate(p0, -1)
        pts = np.array(bwd[::-1] + [p0] + fwd)
        if len(pts) < 2 or lw.poly_length(pts) < min_len:
            continue
        lines.append(pts)
        for q in pts:
            grid.setdefault((int(q[0] // cell), int(q[1] // cell)), []).append(q)
    return [lw.smooth_polyline(p, 2.0) for p in lines]


def hair_lines(crop: np.ndarray, labels: np.ndarray, sep: float, min_len: float) -> list[np.ndarray]:
    """Strands that follow the flow of the hair."""
    vx, vy = flow_field(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), 1.5, 9.0)
    hair = cv2.erode((labels == 2).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) > 0
    return streamlines(hair, vx, vy, sep, min_len, seed=7)


def collar_line(labels: np.ndarray, depth: float = 17) -> list[np.ndarray]:
    """The crew neck's rib band: the neckline again, a little lower, where the shirt shows."""
    h, w = labels.shape
    pts = []
    for x in range(430, 760):
        col = labels[560:760, x]
        ys = np.nonzero(col == 3)[0]
        if not len(ys):
            continue
        y = 560 + ys[0]
        if labels[max(0, y - 3), x] != 1:  # only under the neck's skin
            continue
        yb = int(round(y + depth))
        if yb < h and labels[yb, x] == 3 and labels[yb, min(w - 1, x + 6)] == 3 and labels[yb, max(0, x - 6)] == 3:
            pts.append((x, y + depth))
    if len(pts) < 10:
        return []
    p = np.array(pts, float)
    return [lw.smooth_polyline(p, 4.0)]


def shirt_lines(crop: np.ndarray, labels: np.ndarray, sep: float, min_len: float) -> list[np.ndarray]:
    """A few ribs of the knit, evenly spaced, following the fabric."""
    vx, vy = flow_field(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), 1.0, 14.0)
    shirt = cv2.erode((labels == 3).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
    return streamlines(shirt, vx, vy, sep, min_len, seed=3, max_turn=0.9)




def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('photo', type=Path)
    ap.add_argument('out', type=Path)
    ap.add_argument('--preview', type=Path)
    ap.add_argument('--samples', type=int, default=16384)
    ap.add_argument('--keep', type=int, default=3000)
    ap.add_argument('--hair-sep', type=float, default=30)
    ap.add_argument('--hair-min', type=float, default=90)
    ap.add_argument('--rib-sep', type=float, default=0, help='spacing of knit ribs; 0 leaves the shirt plain')
    ap.add_argument('--rib-min', type=float, default=220)
    args = ap.parse_args()

    crop = load(args.photo)
    h, w = crop.shape[:2]
    cache = args.preview / "labels.npy" if args.preview else None
    if cache and cache.exists():
        labels = np.load(cache)
    else:
        labels = segment(crop)
        if cache:
            cache.parent.mkdir(parents=True, exist_ok=True)
            np.save(cache, labels)

    boundary = region_lines(labels)
    outline = lw.skeleton_polylines(cv2.dilate(boundary.astype(np.uint8), np.ones((2, 2), np.uint8)) > 0, spur=8)
    outline = [lw.smooth_polyline(p, 3.2) for p in outline if lw.poly_length(p) >= 10]
    face = face_lines(crop, labels, boundary) + glasses_lines(crop) + feature_lines(crop)
    hair = hair_lines(crop, labels, args.hair_sep, args.hair_min)
    ribs = shirt_lines(crop, labels, args.rib_sep, args.rib_min) if args.rib_sep > 0 else []
    outline += collar_line(labels)
    print(f'outline {len(outline)}, face {len(face)}, hair {len(hair)}, ribs {len(ribs)}')

    # Time per unit of line: the pen lingers on the face and hurries through hair and knit.
    groups = [(outline, 1.0), (face, 2.2), (hair, 0.75), (ribs, 0.6)]
    polys, weights = [], []
    for group, weight in groups:
        for p in group:
            polys.append(lw.resample(p, 1.0))
            weights.append(weight)
    total = sum(lw.poly_length(p) for p in polys)
    print(f'{len(polys)} strokes, {total:.0f} px of line')

    seq = lw.order_tour(polys, start=(470, 300), passes=4)
    tour = [polys[i][::-1] if rev else polys[i] for i, rev in seq]
    speed = [weights[i] for i, _ in seq]
    jumps = [float(np.hypot(*(tour[(i + 1) % len(tour)][0] - tour[i][-1]))) for i in range(len(tour))]
    print(f'jumps: total {sum(jumps):.0f} px, over 6 px: {sum(j > 6 for j in jumps)}')

    z, pen = lw.build_curve(tour, args.samples, jump_speed=3.0, pen_up_over=6.0, weights=speed)
    terms = lw.epicycles(z, args.keep)
    size = lw.export(args.out, terms, args.samples, pen, w, h)
    print(f'wrote {args.out} ({size / 1024:.0f} KB, {len(terms)} circles)')

    if args.preview:
        args.preview.mkdir(parents=True, exist_ok=True)
        ov = crop.copy()
        colors = {1: (0, 200, 255), 2: (255, 80, 200), 3: (80, 255, 80)}
        for k, c in colors.items():
            ov[labels == k] = (ov[labels == k] * 0.5 + np.array(c) * 0.5).astype(np.uint8)
        cv2.imwrite(str(args.preview / 'regions.png'), cv2.resize(ov, (w // 2, h // 2)))
        exact = lw.render_preview(z, pen, w, h, 1.0)
        cv2.imwrite(str(args.preview / 'line_exact.png'), exact)
        approx = lw.reconstruct(terms, args.samples)
        cv2.imwrite(str(args.preview / 'line_fourier.png'), lw.render_preview(approx, pen, w, h, 1.0))


if __name__ == '__main__':
    main()
