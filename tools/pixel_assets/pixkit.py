"""pixkit: tiny pixel-art construction kit.

Shapes are drawn on a pixel grid as (material, tone) cells. Each shape shades itself
from a top-left light source (4-tone hue-shifted ramps), then post passes add
inner contour lines between overlapping parts and a selective outline
(soft ramp-coloured outline on lit sides, ink on shadow sides).
"""
import math
from PIL import Image

INK = (14, 11, 22)

def hx(s):
    s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

# 4-tone ramps: [shadow, base, light, highlight]; shadows lean violet, lights lean warm
RAMPS = {k: [hx(c) for c in v] for k, v in {
    'skin':   ['#7a3e3a', '#c06a4f', '#e8a77a', '#f6d3a8'],
    'pale':   ['#5e4a6a', '#a690a8', '#d8c8d8', '#f4ecf4'],
    'hairB':  ['#2a1a14', '#5a3420', '#8e5a2e', '#c08a4a'],
    'hairP':  ['#2a1640', '#55307a', '#8a5ab0', '#c49ae0'],
    'hairK':  ['#0e0b16', '#1f1a2e', '#3a3350', '#5e5878'],
    'steel':  ['#2c3463', '#5a6a94', '#9aabc6', '#e1e8f0'],
    'red':    ['#4a1820', '#8e2f3a', '#c8443e', '#e87a5a'],
    'blue':   ['#1b1f3b', '#2c3463', '#3f5aa8', '#6f9ad8'],
    'purple': ['#2a1640', '#4e2a6e', '#8a5ab0', '#b98ad8'],
    'green':  ['#1d3b2a', '#2f5a3a', '#5ba04a', '#9ccf6a'],
    'lime':   ['#24502e', '#3f8a3a', '#7cc44e', '#c6ec7a'],
    'leather':['#2a1a12', '#4a2e1c', '#7a4a2a', '#a8703e'],
    'wood':   ['#3b2416', '#6b3f22', '#a0652f', '#cf9450'],
    'gold':   ['#6a4210', '#b8862b', '#f4c542', '#fff0a8'],
    'bone':   ['#5a4a46', '#a89878', '#d8c8a0', '#f6ecd0'],
    'ice':    ['#1b3b5a', '#2f6f8f', '#6fc3d8', '#c8f0f8'],
    'black':  ['#0e0b16', '#1f1a2e', '#35304a', '#55506e'],
    'stone':  ['#2a2530', '#4a4252', '#6e6578', '#9a91a0'],
    'fire':   ['#8e2f3a', '#d9572b', '#f4a03a', '#fbe58a'],
    'brown':  ['#3a2014', '#6a3a20', '#9a5a30', '#c4844a'],
    'teal':   ['#123a3a', '#1f6a62', '#3aa88a', '#8ae0b8'],
    'cream':  ['#7a6a58', '#c9b48a', '#f2e3c0', '#fffaf0'],
}.items()}
FIXED = {'ink': INK, 'white': (255, 250, 240), 'eyeR': (255, 74, 58), 'eyeC': (120, 240, 255),
         'eyeG': (150, 255, 120), 'eyeY': (255, 220, 90), 'blush': (232, 122, 110), 'mouth': (90, 30, 40)}
L = (-0.55, -0.65, 0.53)  # light from top-left, slightly toward viewer
_n = math.sqrt(sum(v * v for v in L)); L = tuple(v / _n for v in L)


class Pix:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [[None] * w for _ in range(h)]  # (mat, tone, id)
        self.n = 0

    # ---------- primitive helpers ----------
    def _put(self, x, y, mat, tone, sid):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = (mat, max(0, min(3, tone)), sid)

    def _id(self):
        self.n += 1; return self.n

    @staticmethod
    def _tone(i, bias=0.0):
        i += bias
        return 0 if i < 0.18 else 1 if i < 0.5 else 2 if i < 0.82 else 3

    def ellipse(self, cx, cy, rx, ry, mat, bias=0.0, flat=None):
        sid = self._id()
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
                d = nx * nx + ny * ny
                if d <= 1.0:
                    if flat is not None: t = flat
                    else:
                        nz = math.sqrt(max(0, 1 - d))
                        t = self._tone(max(0, nx * L[0] + ny * L[1] + nz * L[2]), bias)
                    self._put(x, y, mat, t, sid)
        return sid

    def rect(self, x, y, w, h, mat, base=1, bevel=True):
        sid = self._id()
        for j in range(h):
            for i in range(w):
                t = base
                if bevel:
                    if j == 0 or i == 0: t = base + 1
                    if j == 0 and i == 0: t = base + 2
                    if j == h - 1 or i == w - 1: t = base - 1
                self._put(x + i, y + j, mat, t, sid)
        return sid

    def poly(self, pts, mat, shade='cyl', base=1, bias=0.0):
        """Filled polygon. shade='cyl' -> horizontal cylinder shading; 'flat' -> one tone with top light edge."""
        sid = self._id()
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        cells = []
        for y in range(int(y0), int(math.ceil(y1)) + 1):
            for x in range(int(x0), int(math.ceil(x1)) + 1):
                if self._inside(x + .5, y + .5, pts): cells.append((x, y))
        cs = set(cells)
        for x, y in cells:
            if shade == 'cyl':
                u = (x + .5 - x0) / max(1, (x1 - x0))
                t = self._tone(max(0, 0.95 - u * 1.0 + 0.1), bias)
            elif shade == 'vert':
                u = (y + .5 - y0) / max(1, (y1 - y0))
                t = self._tone(max(0, 0.95 - u), bias)
            else:
                t = base
            if shade == 'flat' and (x, y - 1) not in cs: t = base + 1
            self._put(x, y, mat, t, sid)
        return sid

    @staticmethod
    def _inside(x, y, pts):
        c = False; n = len(pts)
        for i in range(n):
            (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: c = not c
        return c

    def line(self, x0, y0, x1, y1, mat, tone=1, w=1, shade=False):
        sid = self._id()
        steps = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for s in range(steps + 1):
            t = s / max(1, steps)
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            for oy in range(w):
                for ox in range(w):
                    tt = tone
                    if shade and w > 1: tt = tone + 1 if (ox == 0 and oy == 0) else tone - (1 if ox == w - 1 else 0)
                    self._put(round(x - (w - 1) / 2 + ox), round(y - (w - 1) / 2 + oy), mat, tt, sid)
        return sid

    def px(self, x, y, mat, tone=1):
        self._put(x, y, mat, tone, self._id())

    def erase(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h: self.g[int(y)][int(x)] = None

    # ---------- post passes & export ----------
    def contours(self, min_gap=1):
        """Back part gets its darkest tone where a later (front) part of another material overlaps it."""
        out = [row[:] for row in self.g]
        for y in range(self.h):
            for x in range(self.w):
                c = self.g[y][x]
                if not c or c[0] in FIXED: continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if 0 <= X < self.w and 0 <= Y < self.h:
                        q = self.g[Y][X]
                        if q and q[2] > c[2] + (min_gap - 1) and q[0] != c[0] and q[0] not in FIXED:
                            out[y][x] = (c[0], 0, c[2]); break
        self.g = out

    def color(self, c):
        m, t, _ = c
        return FIXED[m] if m in FIXED else RAMPS[m][t]

    def image(self, outline=True, flash=False):
        im = Image.new('RGBA', (self.w + 2, self.h + 2), (0, 0, 0, 0))
        P = im.load()
        for y in range(self.h):
            for x in range(self.w):
                c = self.g[y][x]
                if c: P[x + 1, y + 1] = (255, 250, 240, 255) if flash else self.color(c) + (255,)
        if outline:
            src = [[self.g[y][x] for x in range(self.w)] for y in range(self.h)]
            for y in range(-1, self.h + 1):
                for x in range(-1, self.w + 1):
                    if 0 <= x < self.w and 0 <= y < self.h and src[y][x]: continue
                    nb = None; side = None
                    for dx, dy, sd in ((1, 0, 'L'), (0, 1, 'T'), (-1, 0, 'R'), (0, -1, 'B')):
                        X, Y = x + dx, y + dy
                        if 0 <= X < self.w and 0 <= Y < self.h and src[Y][X]: nb = src[Y][X]; side = sd; break
                    if nb:
                        # selective outline: lit side (top/left) uses the part's darkest ramp tone, else ink
                        col = INK
                        if side in ('L', 'T') and nb[0] in RAMPS and not flash: col = RAMPS[nb[0]][0]
                        P[x + 1, y + 1] = col + (255,)
        return im


def sheet(frames, cols, pad=2, bg=(0, 0, 0, 0)):
    fw = max(f.width for f in frames); fh = max(f.height for f in frames)
    rows = (len(frames) + cols - 1) // cols
    out = Image.new('RGBA', (cols * (fw + pad) + pad, rows * (fh + pad) + pad), bg)
    for i, f in enumerate(frames):
        out.alpha_composite(f, (pad + (i % cols) * (fw + pad) + (fw - f.width) // 2, pad + (i // cols) * (fh + pad) + (fh - f.height)))
    return out
