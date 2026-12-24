"""Drawing kit for village buildings: palettes, masks, tiles, stones, beams and doors.

Needs Pillow and numpy. Used by village_homes.py.
"""
from math import pi

import numpy as np
from PIL import Image, ImageDraw

INK = '#2b0a24'
# Light to dark.
WOOD = '#e8914d #c86e38 #ab562e #7c3725'.split()
DOOR = '#b8744e #a35337 #83392c #5a2424'.split()
STONE = '#c0b8cf #9690b0 #777198 #544c78'.split()
PLASTER = '#fdeccb #f5dfbb #e2c3a2 #c99f8a'.split()
GLOW = '#fff8bc #ffd84e #f7a325 #cf6420'.split()
GOLD = '#fff0a0 #fbd04a #e09a2c #9c5522'.split()
RED = '#f2724d #da4a3d #b23038 #7e152d'.split()
BLUE = '#54a6f5 #3a7ddd #2a5cb8 #1d2b68'.split()
NAVY = '#6f86d8 #4760b4 #334488 #1f2655'.split()
PURPLE = '#ca6fd6 #9a45b8 #74309a #481b66'.split()
TEAL = '#6ab8b7 #349a97 #2c7478 #1d4450'.split()
SLATE = '#8a8198 #665d7e #50476a #352a4c'.split()
GREEN = '#a6d65f #62a546 #417d3c #264f33'.split()
LILAC = '#cfd3ff #98a5ee #707dd0 #434a92'.split()
CLAY = '#f3a25f #d4703f #a94c31 #702a28'.split()
CREAM = '#fffbe8 #f7ead0 #dcc6b0 #a98d8a'.split()
IRON = '#a9a4bd #6f6a8c #4d476a #2f2848'.split()


def rgb(h):
    return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))


def shift(m, dx, dy):
    """Move a mask without wrapping; pixels from outside are empty."""
    h, w = m.shape
    out = np.zeros_like(m)
    out[max(0, dy):h+min(0, dy), max(0, dx):w+min(0, dx)] = \
        m[max(0, -dy):h-max(0, dy), max(0, -dx):w-max(0, dx)]
    return out


def grow(m, r):
    out = m.copy()
    for dy in range(-r, r+1):
        for dx in range(-r, r+1):
            if abs(dx) + abs(dy) <= r + (r > 1):
                out |= shift(m, dx, dy)
    return out


class House:
    def __init__(self, w, h, seed):
        self.w, self.h = w, h
        self.px = np.zeros((h, w, 4), np.uint8)
        self.rng = np.random.default_rng(seed)
        self.Y, self.X = np.mgrid[0:h, 0:w]
        self.floor = h - 3

    # --- masks ---
    def poly(self, *pts):
        im = Image.new('1', (self.w, self.h))
        ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=1, outline=1)
        return np.array(im)

    def box(self, x0, y0, x1, y1):
        return (self.X >= x0) & (self.X <= x1) & (self.Y >= y0) & (self.Y <= y1)

    def oval(self, cx, cy, rx, ry=None):
        return ((self.X-cx)/rx)**2 + ((self.Y-cy)/(ry or rx))**2 <= 1

    def arch(self, cx, base, w, h):
        r = w / 2
        return self.box(cx-r, base-h+r, cx+r, base) | (self.oval(cx, base-h+r, r+.3) & (self.Y <= base-h+r))

    def bar(self, x0, y0, x1, y1, t):
        dx, dy = x1-x0, y1-y0
        n = max(1e-6, (dx*dx+dy*dy)**.5)
        nx, ny = -dy/n*t/2, dx/n*t/2
        return self.poly((x0+nx, y0+ny), (x1+nx, y1+ny), (x1-nx, y1-ny), (x0-nx, y0-ny))

    # --- painting ---
    def ink(self, m):
        self.px[m] = (*rgb(INK), 255)

    def flat(self, m, col):
        self.px[m] = (*rgb(col), 255)

    def put(self, m, ramp, idx):
        self.px[m] = np.array([(*rgb(c), 255) for c in ramp], np.uint8)[idx[m]]

    def form(self, m, ramp, grain=None, edge=2, lit=2):
        """A solid piece: ink edge, light from the top left, optional wood grain."""
        if edge:
            self.ink(grow(m, edge))
        idx = np.ones(m.shape, int)
        if grain:
            for _ in range(int(m.sum()/45)):
                y, x = self.rng.integers(self.h), self.rng.integers(self.w)
                n = self.rng.integers(4, 11)
                if grain == 'h':
                    idx[y, x:x+n] = 2
                else:
                    idx[y:y+n, x] = 2
        idx[m & ~shift(m, 0, -2)] = 2
        idx[m & ~shift(m, -1, 0)] = 2
        idx[m & ~shift(m, 0, lit)] = 0
        idx[m & ~shift(m, 1, 0)] = 0
        self.put(m, ramp, idx)

    def tiles(self, m, ramp, tw=14, th=9, cx=None, taper=None, sag=0, edge=2):
        """Overlapping shingles. taper(y) narrows the columns towards a cone's tip."""
        self.ink(grow(m, edge))
        cx = self.w/2 if cx is None else cx
        top = np.argwhere(m)[:, 0].min()
        y = self.Y - top + sag*np.abs(self.X-cx)
        row = (y // th).astype(int)
        inrow = (y % th).astype(int)
        u = self.X - cx
        if taper is not None:
            u = u / np.maximum(taper(self.Y), .15)
        jitter = self.rng.uniform(-2, 2, 90)
        u = u + (row % 2)*tw/2 + jitter[row.clip(0, 89)] + 40*tw
        col = (u // tw).astype(int)
        inc = u % tw
        idx = np.ones(m.shape, int)
        tone = self.rng.choice([0, 1, 1, 1, 2], (90, 90))
        t = tone[row.clip(0, 89), col.clip(0, 89)]
        idx[t == 2] = 2
        idx[(t == 0) & (inrow < th/2)] = 0
        idx[inrow == 1] = 0
        idx[inrow >= th-3] = 2
        idx[(inc > tw-3) & (inrow > 1)] = 2
        idx[(inrow == th-1) | (inc < 1.1)] = 3
        idx[(inrow == th-2) & ((inc < 2.2) | (inc > tw-1.2))] = 3
        self.put(m, ramp, idx)
        lower = m & ~shift(m, 0, -3)
        self.px[lower & (idx < 2)] = (*rgb(ramp[2]), 255)

    def stones(self, m, ramp=STONE, sh=10, sw=17, edge=2):
        if edge:
            self.ink(grow(m, edge))
        bottom = np.argwhere(m)[:, 0].max()
        idx = np.full(m.shape, 3)
        for r in range(self.h//sh + 1):
            y1 = bottom - r*sh
            x = -int(self.rng.integers(0, sw))
            while x < self.w:
                n = int(self.rng.integers(sw-5, sw+6))
                b = self.box(x, y1-sh+2, x+n-2, y1)
                b &= ~(((self.X == x) | (self.X == x+n-2)) & ((self.Y == y1) | (self.Y == y1-sh+2)))
                idx[b] = 1 if self.rng.random() < .62 else 2
                idx[b & (self.Y >= y1-1)] = 2
                idx[b & (self.Y == y1-sh+2)] = 0
                idx[b & (self.X <= x+1) & (self.Y < y1-sh/2)] = 0
                x += n
        self.put(m, ramp, idx)

    def plaster(self, m, ramp=PLASTER):
        self.ink(grow(m, 2))
        idx = np.ones(m.shape, int)
        for _ in range(int(m.sum()/130)):
            y, x = self.rng.integers(self.h), self.rng.integers(self.w)
            w, k = self.rng.integers(4, 11), self.rng.choice([0, 0, 2])
            idx[y:y+3, x:x+w] = k
            idx[y+3:y+5, x+2:x+w-1] = k
        for d, k in ((6, 2), (3, 3)):
            idx[m & ~shift(m, 0, d)] = k
        self.put(m, ramp, idx)

    # --- parts ---
    def beam(self, x0, y0, x1, y1, t=7, ramp=WOOD):
        self.form(self.bar(x0, y0, x1, y1, t), ramp, 'h' if abs(x1-x0) > abs(y1-y0) else 'v')

    def lit(self, m, bars=(1, 1), dark=None):
        """A glowing pane, brightest low in the middle."""
        ys, xs = np.where(m)
        cx, y0, y1 = xs.mean(), ys.min(), ys.max()
        d = np.abs(self.X-cx)/(np.ptp(xs)+1) + np.abs(self.Y-(y0+(y1-y0)*.68))/(y1-y0+1)
        self.put(m, GLOW, np.digitize(d, [.2, .5, .78]))
        if dark is not None:
            self.flat(m & dark, '#6b2b22')
        for k in range(bars[0]):
            x = round(xs.min() + (np.ptp(xs))*(k+1)/(bars[0]+1))
            self.flat(m & (np.abs(self.X-x) <= .6), INK)
        for k in range(bars[1]):
            y = round(y0 + (y1-y0)*(k+1)/(bars[1]+1))
            self.flat(m & (np.abs(self.Y-y) <= .6), INK)

    def window(self, cx, base, w=16, h=22, arch=True, frame=WOOD, bars=(1, 1), dark=None, sill=True):
        hole = self.arch(cx, base, w, h) if arch else self.box(cx-w/2, base-h, cx+w/2, base)
        self.form(grow(hole, 4), frame)
        self.ink(grow(hole, 1))
        self.lit(hole, bars, dark)
        if sill:
            self.form(self.box(cx-w/2-6, base+3, cx+w/2+6, base+6), frame, 'h')

    def flowers(self, cx, y, w, petals='#ffffff'):
        self.form(self.box(cx-w/2+2, y+3, cx+w/2-2, y+8), WOOD, 'h')
        leaves = np.zeros((self.h, self.w), bool)
        for k in range(int(w/4)):
            leaves |= self.oval(cx-w/2+3+k*4, y+1+self.rng.integers(-1, 2), 3.4)
        self.form(leaves, GREEN)
        for k in range(int(w/8)):
            x = int(cx - w/2 + 5 + k*8)
            up = k % 2
            self.flat(self.box(x-1, y-up, x+1, y-up) | self.box(x, y-1-up, x, y+1-up), petals)
            self.flat(self.box(x, y-up, x, y-up), GOLD[1])

    def door(self, cx, w=24, h=38, stone=True, ramp=DOOR, iron=True, rnd=False):
        b = self.floor
        hole = self.oval(cx, b-w/2, w/2) if rnd else self.arch(cx, b, w, h)
        if stone:
            ring = grow(hole, 1)
            for _ in range(3):
                ring = grow(ring, 2)
            ring &= self.Y <= b
            self.ink(grow(ring, 2) & (self.Y <= b+2))
            ang = np.arctan2(self.Y-(b-h+w/2), self.X-cx)
            low = self.Y > b-h+w/2
            k = np.where(low, (self.Y-(b-h+w/2)) // 9 + 20, np.floor((ang+pi)/(pi/7)))
            idx = np.where((k.astype(int)*7) % 3 == 0, 2, 1)
            idx[k != np.roll(k, 1, 0)] = 3
            idx[(k != np.roll(k, 1, 1)) & ~low] = 3
            idx[ring & ~shift(ring, 0, 1) & ~shift(ring, 1, 0)] = 0
            self.put(ring, STONE, idx)
        self.form(grow(hole, 2) & (self.Y <= b), WOOD)
        self.ink(hole)
        inner = hole & shift(hole, 1, 0) & shift(hole, -1, 0) & shift(hole, 0, 1)
        self.form(inner, ramp, 'v', edge=0)
        for x in range(int(cx-w/2)+6, int(cx+w/2)-1, 6):
            self.flat(inner & (self.X == x), ramp[3])
        if iron:
            for y in (b-h*.62, b-9):
                bar = inner & self.box(cx-w/2, y, cx+w/2, y+4)
                self.form(bar, IRON, edge=1)
                for x in (cx-w/3, cx+w/3):
                    self.flat(self.box(round(x), round(y)+1, round(x)+1, round(y)+2), IRON[0])
        x, y = int(cx+w/4), int(b-h*.4)
        self.ink(self.oval(x, y, 5))
        self.form(self.oval(x, y, 3.6), GOLD, edge=0)
        self.ink(self.oval(x, y+.4, 1.4))

    def lamp(self, x, y, arm=0):
        if arm:
            self.beam(x-arm, y-8, x+1, y-8, 3, IRON)
        self.form(self.box(x-1, y-7, x+1, y-3), IRON, edge=1)
        halo = self.oval(x, y+5, 12) & (self.px[..., 3] > 0)
        light = self.px[halo].astype(float)
        light[:, :3] = light[:, :3]*.62 + np.array(rgb('#ffcf5a'))*.38
        self.px[halo] = light.astype(np.uint8)
        self.form(self.poly((x-2, y-3), (x+2, y-3), (x+6, y+1), (x-6, y+1)), IRON, edge=1)
        self.form(self.box(x-4, y+3, x+4, y+11), GLOW, edge=2)
        self.flat(self.box(x-1, y+4, x+1, y+10), GLOW[0])
        self.form(self.box(x-3, y+14, x+3, y+15), IRON, edge=1)

    def chimney(self, x, y0, y1, w=20):
        self.stones(self.box(x-w/2, y0+8, x+w/2, y1), sw=11, sh=9)
        self.form(self.box(x-w/2-3, y0, x+w/2+3, y0+7), STONE)

    def banner(self, x, y, ramp, w=15, h=30):
        m = self.poly((x-w/2, y), (x+w/2, y), (x+w/2, y+h), (x, y+h-7), (x-w/2, y+h))
        self.form(m, GOLD)
        self.form(m & shift(m, 2, 0) & shift(m, -2, 0) & shift(m, 0, -3), ramp, edge=0, lit=1)
        self.form(self.box(x-w/2-3, y-3, x+w/2+3, y-1), GOLD, edge=1)

    def bracket(self, x, y, reach):
        """A sign arm to the right; returns the point where the sign hangs."""
        self.beam(x, y+13, x+reach*.45, y+1, 4)
        self.beam(x, y, x+reach, y, 5)
        self.form(self.oval(x+reach, y, 3.5), GOLD)
        cx = x + reach - 11
        for dx in (-5, 5):
            self.ink(self.box(cx+dx-1, y+3, cx+dx+1, y+9))
            self.flat(self.box(cx+dx, y+4, cx+dx, y+8), IRON[0])
        return cx, y+10

    def gable(self, cx, top, half, base, t=8, ramp=WOOD, fill=PLASTER):
        """A timbered gable end with barge boards."""
        self.plaster(self.poly((cx, top+4), (cx+half-2, base), (cx-half+2, base)), fill)
        self.beam(cx, top+10, cx, base, 6, ramp)
        for s in (-1, 1):
            self.beam(cx+s*half*.30, base, cx+s*half*.52, base-(base-top)*.36, 5, ramp)
        self.beam(cx-half+2, base, cx+half-2, base, 7, ramp)

    def eaves(self, cx, top, half, base, ramp, t=11):
        """The visible roof edge over a gable, as two strips of tiles."""
        for s in (-1, 1):
            m = self.poly((cx, top-t), (cx+s*(half+9), base-t+7), (cx+s*(half+9), base+6), (cx, top+3))
            m &= (self.X >= cx) if s > 0 else (self.X <= cx)
            self.tiles(m, ramp, 11, 60, cx=cx, sag=(base-top)/half)
            self.beam(cx, top+5, cx+s*(half+4), base+8, 4)
