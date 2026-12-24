"""Build the nine villager and hero homes in the style of assets/village.

Needs Pillow and numpy. One art pixel becomes 2x2 image pixels, like the existing
buildings. Writes assets/village/home_*.webp; run from anywhere.
"""
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'assets/village'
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

    def save(self, name, crop=True):
        im = Image.fromarray(self.px)
        if crop:
            x0, y0, x1, y1 = im.getbbox()
            im = im.crop((x0, y0, x1, y1))
        im = im.resize((im.width*2, im.height*2), 0)
        im.save(OUT / f'home_{name}.webp', lossless=True, method=6)
        return im


# ---------- homes ----------
def loen():
    """Watch post: a stone tower with a lookout on top."""
    a = House(170, 230, 11)
    f, cx = a.floor, 80
    a.stones(a.poly((cx-36, f), (cx-31, 112), (cx+31, 112), (cx+36, f)))
    a.stones(a.box(cx-42, f-14, cx+42, f), sh=13, sw=20)
    for x in range(-36, 37, 18):
        a.stones(a.box(cx+x-6, 96, cx+x+6, 108), sw=30, sh=13)
    a.stones(a.box(cx-42, 107, cx+42, 115), sw=16, sh=9)
    a.plaster(a.box(cx-26, 66, cx+26, 97))
    for x in (-26, 26):
        a.beam(cx+x, 62, cx+x, 98)
    a.beam(cx-29, 97, cx+29, 97, 6)
    a.window(cx, 91, 26, 20, arch=False, bars=(2, 0), sill=False)
    a.tiles(a.poly((cx, 12), (cx+44, 64), (cx+40, 68), (cx-40, 68), (cx-44, 64)), CLAY, 15, 9, cx,
            lambda y: (y-6)/58, sag=.06)
    a.form(a.oval(cx, 12, 4), GOLD)
    a.beam(cx, 0, cx, 9, 3, GOLD)
    a.form(a.poly((cx+2, 1), (cx+24, 4), (cx+17, 8), (cx+24, 13), (cx+2, 12)), BLUE)
    a.door(cx, 25, 40)
    a.window(cx, 156, 11, 20, sill=False, frame=STONE)
    a.banner(cx-24, 127, BLUE, 14, 34)
    a.banner(cx+24, 127, BLUE, 14, 34)
    a.lamp(cx+25, 178)
    # Spear rack.
    for i, x in enumerate((133, 141, 149)):
        a.beam(x, f-56+i*3, x, f-2, 3)
        a.form(a.poly((x, f-70+i*3), (x+3, f-60+i*3), (x, f-55+i*3), (x-3, f-60+i*3)), CREAM, edge=1)
    a.beam(127, f-34, 155, f-34, 5)
    a.beam(127, f-10, 155, f-10, 5)
    return a.save('loen')


def ethan():
    """Elder's study: a low blue-roofed house with a stargazing turret."""
    a = House(200, 212, 12)
    f, cx = a.floor, 74
    # Turret with a dome and a telescope.
    tx = 146
    a.stones(a.box(tx-22, 92, tx+22, f))
    a.form(a.box(tx-26, 86, tx+26, 92), WOOD, 'h')
    dome = a.oval(tx, 86, 27, 32) & (a.Y <= 83)
    a.tiles(dome, NAVY, 13, 9, tx, lambda y: np.sqrt(np.clip(1-((86-y)/33)**2, .02, 1)))
    a.ink(grow(a.poly((tx-4, 82), (tx+8, 82), (tx+14, 58), (tx+2, 56)), 2))
    a.flat(a.poly((tx-4, 82), (tx+8, 82), (tx+14, 58), (tx+2, 56)), '#3a1a3c')
    a.beam(tx+2, 76, tx+30, 44, 9, GOLD)
    a.beam(tx+26, 49, tx+33, 41, 13, GOLD)
    a.form(a.oval(tx-10, 50, 3), GOLD, edge=1)
    a.window(tx, 140, 16, 26, frame=STONE)
    a.window(tx, 184, 12, 18, frame=STONE)
    # House.
    a.chimney(26, 52, 100)
    a.tiles(a.poly((16, 78), (132, 78), (142, 126), (6, 126)), NAVY)
    a.plaster(a.box(14, 126, 134, f-12))
    a.stones(a.box(12, f-16, 136, f))
    for x in (15, 133):
        a.beam(x, 126, x, f-16, 8)
    a.gable(cx, 66, 46, 134)
    a.window(cx, 124, 20, 26, bars=(1, 1))
    a.eaves(cx, 62, 46, 130, NAVY)
    a.form(a.oval(cx, 54, 6), GOLD)
    a.beam(20, 136, 128, 136, 7)
    a.door(cx, 27, 42)
    a.window(35, 178, 16, 22)
    a.window(113, 178, 16, 22)
    a.flowers(35, 184, 26, '#fff3c0')
    a.flowers(113, 184, 26, '#fff3c0')
    a.lamp(cx-24, 154)
    a.lamp(cx+24, 154)
    # Stacked books by the wall.
    for i, r in enumerate((RED, GREEN, BLUE)):
        a.form(a.box(150-i, f-5-i*7, 170+i*2-3, f-1-i*7), r, edge=2)
        a.flat(a.box(152, f-3-i*7, 166, f-3-i*7), CREAM[1])
    return a.save('ethan')


def lia():
    """Lantern archive: a bookish cottage under seven little lanterns."""
    a = House(190, 206, 13)
    f, cx = a.floor, 78
    a.tiles(a.poly((22, 74), (134, 74), (146, 120), (10, 120)), LILAC)
    a.plaster(a.box(18, 120, 138, f-10))
    a.stones(a.box(16, f-14, 140, f))
    for x in (19, 137):
        a.beam(x, 122, x, f-14, 8)
    a.gable(cx, 44, 50, 118)
    a.window(cx, 108, 24, 32, bars=(1, 2))
    a.eaves(cx, 40, 50, 112, LILAC)
    star = a.poly(*[(cx+(11 if k % 2 == 0 else 4.5)*sin(k*pi/5), 27-(11 if k % 2 == 0 else 4.5)*cos(k*pi/5)) for k in range(10)])
    a.form(star, GOLD)
    a.beam(24, 128, 132, 128, 7)
    # Shop-size window full of books.
    hole = a.box(32, 146, 74, 176)
    a.form(grow(hole, 4), WOOD)
    a.ink(grow(hole, 1))
    a.lit(hole, (0, 0))
    for y in (160, 175):
        x = 33
        while x < 72:
            w, h = int(a.rng.integers(3, 6)), int(a.rng.integers(8, 12))
            r = [RED, BLUE, GREEN, PURPLE, GOLD, TEAL][int(a.rng.integers(6))]
            a.form(a.box(x, y-h, min(73, x+w-1), y-1), r, edge=0, lit=1)
            a.ink(a.box(x+w, y-h, x+w, y-1) & hole)
            x += w + 1
        a.flat(a.box(32, y, 74, y+1), WOOD[2])
    a.flowers(53, 183, 48, '#9fc4ff')
    a.door(108, 25, 40, ramp=NAVY)
    # Seven lanterns on a string; the last one is dark.
    a.ink((np.abs(a.Y - 133 - np.round(5*np.sin((a.X-24)*pi/108))) <= .5) & (a.X > 20) & (a.X < 136))
    for i in range(7):
        x = 24 + i*18
        y = 133 + round(5*sin(i*pi/6))
        a.form(a.box(x-2, y+2, x+2, y+7), GLOW if i < 6 else IRON, edge=1)
    sx, sy = a.bracket(141, 134, 34)
    a.form(a.poly((sx-12, sy+2), (sx, sy+5), (sx+12, sy+2), (sx+12, sy+18), (sx, sy+21), (sx-12, sy+18)), BLUE)
    a.form(a.poly((sx-9, sy+1), (sx-1, sy+4), (sx-1, sy+17), (sx-9, sy+14)), CREAM, edge=0)
    a.form(a.poly((sx+9, sy+1), (sx+1, sy+4), (sx+1, sy+17), (sx+9, sy+14)), CREAM, edge=0)
    return a.save('lia')


def sword():
    """The swordsman's cottage: red roof, crest and a training dummy."""
    a = House(200, 196, 14)
    f, cx = a.floor, 78
    a.chimney(122, 36, 96)
    a.tiles(a.poly((20, 66), (136, 66), (148, 112), (8, 112)), RED)
    a.plaster(a.box(16, 112, 140, f-10))
    a.stones(a.box(14, f-16, 142, f))
    for x in (17, 139):
        a.beam(x, 114, x, f-16, 8)
    a.gable(cx, 46, 50, 116)
    a.eaves(cx, 42, 50, 110, RED)
    a.beam(22, 122, 134, 122, 7)
    # Crest.
    s = a.poly((cx-16, 72), (cx, 67), (cx+16, 72), (cx+15, 92), (cx, 106), (cx-15, 92))
    a.form(s, GOLD)
    a.form(s & shift(s, 3, 0) & shift(s, -3, 0) & shift(s, 0, 3) & shift(s, 0, -3), RED, edge=1)
    a.beam(cx, 76, cx, 92, 3, CREAM)
    a.form(a.box(cx-5, 91, cx+5, 92), GOLD, edge=1)
    a.beam(cx, 95, cx, 97, 2, WOOD)
    a.door(cx, 27, 42)
    a.window(38, 164, 17, 24)
    a.window(118, 164, 17, 24)
    a.flowers(38, 170, 27, '#ff9d8a')
    a.flowers(118, 170, 27, '#ff9d8a')
    a.lamp(cx-24, 138)
    a.lamp(cx+24, 138)
    # Dummy.
    x = 172
    a.beam(x, f-40, x, f-2, 5)
    a.beam(x-17, f-40, x+17, f-40, 5)
    a.form(a.oval(x, f-32, 10, 14), GOLD, 'v')
    a.ink(a.box(x-10, f-32, x+10, f-31))
    a.form(a.oval(x, f-54, 8), GOLD, 'v')
    a.form(a.oval(x, f-59, 9, 6) & (a.Y < f-57), IRON)
    a.form(a.oval(x, f-29, 4), RED, edge=1)
    return a.save('sword')


def mage():
    """A crooked tower under a witch's hat, with a flame for a finial."""
    a = House(180, 260, 15)
    f, cx = a.floor, 84
    a.stones(a.poly((cx-34, f), (cx-27, 124), (cx+27, 124), (cx+34, f)), sw=16)
    a.plaster(a.poly((cx-32, 128), (cx-38, 100), (cx+38, 100), (cx+32, 128)))
    for s in (-1, 1):
        a.beam(cx+s*33, 128, cx+s*38, 100, 7)
        a.beam(cx+s*24, 144, cx+s*33, 130, 5)
    a.beam(cx-36, 129, cx+36, 129, 7)
    hat = a.poly((cx-30, 90), (cx-20, 60), (cx-6, 34), (cx+14, 18), (cx+40, 22), (cx+48, 34),
                 (cx+36, 30), (cx+24, 34), (cx+22, 52), (cx+26, 72), (cx+32, 90))
    a.tiles(hat, PURPLE, 13, 9, cx+4, lambda y: np.clip((y-12)/78, .3, 1))
    a.form(a.poly((cx-30, 82), (cx+30, 82), (cx+32, 90), (cx-33, 90)), GOLD)
    a.form(a.box(cx-7, 80, cx+7, 92), GOLD)
    a.form(a.box(cx-3, 84, cx+3, 88), LILAC, edge=1)
    brim = a.oval(cx, 97, 54, 9)
    a.tiles(brim, PURPLE, 12, 9, cx)
    # Flame hanging from the bent tip.
    tx, ty = cx+48, 44
    a.ink(a.box(tx-1, 34, tx, ty-6))
    a.form(a.oval(tx, ty+4, 8, 9) | a.poly((tx-5, ty), (tx+1, ty-12), (tx+6, ty)), ['#ffd84e', '#f98d2b', '#dd5526', '#a02d22'])
    a.flat(a.oval(tx, ty+6, 4, 5), GLOW[0])
    # Round moon window.
    ring = a.oval(cx, 116, 12)
    a.form(ring, WOOD)
    a.ink(a.oval(cx, 116, 9.5))
    a.lit(a.oval(cx, 116, 8.5), (0, 0))
    a.flat(a.oval(cx, 116, 8.5) & a.oval(cx+4, 113, 7), '#5a3190')
    a.window(cx-13, 174, 11, 22, frame=STONE)
    a.window(cx+15, 190, 11, 22, frame=STONE)
    a.door(cx-2, 25, 40, ramp=PURPLE)
    a.lamp(cx+25, 212)
    # Crystals.
    for x, h, r in ((132, 26, LILAC), (142, 36, PURPLE), (152, 20, LILAC)):
        a.form(a.poly((x-6, f), (x-6, f-h+8), (x, f-h), (x+6, f-h+8), (x+6, f)), r)
        a.flat(a.box(x-2, f-h+8, x-1, f-4), r[0])
    return a.save('mage')


def bard():
    """A green round-doored house with a porch stage and a lute sign."""
    a = House(200, 190, 16)
    f, cx = a.floor, 74
    # A pair of notes on the ridge.
    note = a.box(cx-8, 16, cx-6, 34) | a.box(cx+7, 13, cx+9, 31) | a.poly((cx-8, 14), (cx+9, 10), (cx+9, 15), (cx-8, 19))
    note |= a.oval(cx-10, 34, 5, 4) | a.oval(cx+5, 31, 5, 4)
    a.beam(cx, 28, cx, 46, 3)
    a.form(note, GOLD)
    y = lambda x: 44 + ((x-cx)/66)**2*56
    top = [(x, y(x)) for x in range(6, 143, 4)]
    a.tiles(a.poly(*top, (146, 112), (2, 112)), GREEN, 14, 9, cx, sag=.25)
    a.plaster(a.box(14, 112, 134, f-8))
    a.stones(a.box(12, f-12, 136, f))
    for x in (15, 133):
        a.beam(x, 114, x, f-12, 8)
    a.beam(18, 116, 130, 116, 7)
    # Dormer.
    a.plaster(a.arch(cx, 104, 40, 40))
    a.form(grow(a.arch(cx, 104, 34, 37), 3) & ~a.arch(cx, 104, 34, 37) & (a.Y < 104), WOOD)
    a.window(cx, 98, 20, 24)
    a.flowers(cx, 103, 36, '#ffe06a')
    a.door(44, 36, 36, stone=True, ramp=GREEN, iron=False, rnd=True)
    # Open stage with a curtain.
    hole = a.box(80, 128, 124, f-13)
    a.form(grow(hole, 4), WOOD)
    a.ink(grow(hole, 1))
    a.lit(hole, (0, 0))
    for x0, d in ((80, 1), (124, -1)):
        for i in range(3):
            xs = sorted((x0+d*i*4, x0+d*(i*4+3)))
            a.form(a.box(xs[0], 128, xs[1], f-14-i*9), RED, edge=0, lit=1)
            a.flat(a.box(xs[1], 128, xs[1], f-14-i*9), RED[3])
    a.form(a.box(80, 128, 124, 133), RED, edge=1)
    a.beam(102, 156, 102, f-15, 2, IRON)
    a.form(a.oval(102, 153, 3), IRON, edge=1)
    a.form(a.box(76, f-12, 128, f-6), WOOD, 'h')
    # Bunting.
    for i, r in enumerate((RED, GOLD, BLUE, GOLD, RED, BLUE, GOLD, RED)):
        x = 24 + i*14
        a.form(a.poly((x-4, 121), (x+4, 121), (x, 128)), r, edge=1, lit=1)
    sx, sy = a.bracket(137, 126, 36)
    a.beam(sx+2, sy+12, sx+12, sy-1, 4, DOOR)
    a.form(a.oval(sx-2, sy+17, 9, 8) | a.oval(sx+2, sy+11, 6), GOLD)
    a.ink(a.oval(sx-1, sy+16, 2.6))
    return a.save('bard')


def rogue():
    """A narrow crooked house in the shade, shutters half closed."""
    a = House(180, 232, 17)
    f, cx = a.floor, 76
    a.chimney(110, 28, 80, 16)
    a.stones(a.box(cx-36, 158, cx+36, f), SLATE)
    a.plaster(a.poly((cx-42, 152), (cx-39, 96), (cx+45, 90), (cx+42, 152)), '#d9c6c0 #bfa9ac #9c8596 #75607c'.split())
    dark = '#a8694a #85492f #683429 #47222a'.split()
    a.beam(cx-41, 152, cx-38, 98, 7, dark)
    a.beam(cx+41, 152, cx+44, 92, 7, dark)
    a.beam(cx-44, 154, cx+45, 154, 8, dark)
    a.beam(cx-37, 150, cx-22, 102, 5, dark)
    a.beam(cx+38, 150, cx+26, 102, 5, dark)
    roof = a.poly((cx-52, 102), (cx-28, 58), (cx+4, 12), (cx+12, 14), (cx+36, 54), (cx+58, 94), (cx+52, 98), (cx-46, 107))
    a.tiles(roof, SLATE, 14, 9, cx+4, lambda y: np.clip((y-2)/92, .25, 1))
    # Small attic window with a watching pair of eyes.
    a.form(a.poly((cx-14, 84), (cx+4, 56), (cx+22, 82)), dark)
    a.ink(a.poly((cx-6, 80), (cx+4, 64), (cx+14, 80)))
    for x in (cx, cx+6):
        a.flat(a.box(x, 74, x+1, 76), GLOW[1])
    a.window(cx+2, 140, 24, 26, arch=False, frame=dark, bars=(1, 1))
    for x in (cx-17, cx+21):
        a.form(a.box(x-5, 113, x+5, 141), RED, 'v')
        for y in (119, 126, 133):
            a.flat(a.box(x-3, y, x+3, y), RED[3])
    a.door(cx-8, 24, 38, ramp=SLATE)
    a.window(cx+25, 210, 11, 14, arch=False, frame=STONE, sill=False)
    a.lamp(cx+16, 176)
    sx, sy = a.bracket(cx+44, 118, 36)
    a.form(a.poly((sx-2, sy+8), (sx+2, sy+8), (sx+2, sy+22), (sx, sy+27), (sx-2, sy+22)), CREAM)
    a.form(a.box(sx-6, sy+5, sx+6, sy+7), GOLD, edge=1)
    a.beam(sx, sy-1, sx, sy+3, 3, RED)
    # Crates and a coil of rope.
    for x, y, n in ((130, f, 24), (152, f, 18), (134, f-26, 17)):
        a.form(a.box(x-n/2, y-n+2, x+n/2, y), dark, 'h')
        a.beam(x-n/2+3, y-3, x+n/2-3, y-n+5, 2, dark)
    a.form(a.oval(154, f-22, 7, 4), GOLD, edge=2)
    a.ink(a.oval(154, f-23, 3, 1.2))
    return a.save('rogue')


def monk():
    """A two-tier dojo with curled eaves and a gong."""
    a = House(210, 206, 18)
    f, cx = a.floor, 84

    def curl(top, y, inner, half, lift):
        pts = [(cx-inner, top), (cx+inner, top)]
        for k in range(11):
            t = k/10
            pts.append((cx+inner+(half-inner)*t, top+(y-top)*(1-(1-t)**1.9)-lift*max(0, t-.75)*4))
        pts += [(cx+half-4, y+4), (cx+half*.6, y+8), (cx-half*.6, y+8), (cx-half+4, y+4)]
        for k in range(10, -1, -1):
            t = k/10
            pts.append((cx-inner-(half-inner)*t, top+(y-top)*(1-(1-t)**1.9)-lift*max(0, t-.75)*4))
        m = a.poly(*pts)
        a.tiles(m, TEAL, 12, 9, cx, lambda v: np.clip(.45+(v-top)/(y-top)*.55, .4, 1.1))
        a.form(a.box(cx-inner-3, top-5, cx+inner+3, top), GOLD, 'h')
        for s in (-1, 1):
            a.form(a.oval(cx+s*half, y-lift-1, 4), GOLD)

    dark = '#e06a4a #b8402f #8c2a2c #5a1a2a'.split()
    a.stones(a.box(10, f-14, 158, f), sh=13, sw=22)
    a.plaster(a.box(24, 118, 144, f-16), CREAM)
    for x in (26, 54, 114, 142):
        a.beam(x, 118, x, f-17, 8, dark)
    a.beam(24, 124, 144, 124, 7, dark)
    a.plaster(a.box(48, 62, 120, 84), CREAM)
    for x in (50, 72, 96, 118):
        a.beam(x, 62, x, 84, 6, dark)
    for x in (61, 84, 107):
        a.ink(a.box(x-7, 66, x+7, 80))
        a.lit(a.box(x-6, 67, x+6, 79), (2, 1))
    curl(84, 108, 42, 78, 9)
    curl(26, 54, 18, 58, 9)
    a.form(a.oval(cx, 16, 5, 6), GOLD)
    # Round moon gate with sliding paper doors.
    gate = a.oval(cx, 158, 26) & (a.Y <= f-16)
    a.form(grow(gate, 4) & (a.Y <= f-16), dark)
    a.ink(grow(gate, 1) & (a.Y <= f-15))
    a.lit(gate, (5, 3))
    a.ink(gate & (np.abs(a.X-cx) <= 1))
    for x in (40, 128):
        a.ink(a.box(x-6, 134, x+6, 158))
        a.lit(a.box(x-5, 135, x+5, 157), (1, 3))
    a.form(a.box(cx-24, f-14, cx+24, f-8), STONE)
    a.form(a.box(cx-30, f-6, cx+30, f), STONE)
    # Gong.
    x = 184
    for s in (-1, 1):
        a.beam(x+s*17, f-56, x+s*17, f-2, 5, dark)
    a.beam(x-22, f-56, x+22, f-56, 6, dark)
    a.ink(a.box(x-7, f-52, x-6, f-44) | a.box(x+6, f-52, x+7, f-44))
    a.form(a.oval(x, f-32, 13), GOLD)
    a.form(a.oval(x, f-32, 5), GOLD, edge=1)
    return a.save('monk')


def alchemist():
    """A copper-roofed workshop: goggle windows, a pipe stack and a bubbling still."""
    copper = '#ffc07a #ee8a3c #bf5a2a #7c3026'.split()
    acid = '#eaffa0 #b4ea4c #6fbf35 #35803a'.split()
    glass = '#f4fff0 #cfe8d8 #93b8b4 #5a7a88'.split()
    a = House(214, 212, 19)
    f, cx = a.floor, 78

    def bubbles(*spots):
        for x, y, r in spots:
            a.form(a.oval(x, y, r+.4), acid, edge=1, lit=1)

    def flask(x, base, r, neck):
        """A round flask, two thirds full."""
        y = base - r
        a.form(a.oval(x, y, r+.4) | a.box(x-3, y-r-neck, x+3, y), glass)
        full = a.oval(x, y, r-2) & (a.Y > y-r*.35)
        a.form(full, acid, edge=0)
        a.flat(a.oval(x, y, r-2) & (a.Y == int(y-r*.35)+1), acid[0])
        a.flat(a.box(x-r*.55, y-r*.45, x-r*.55+1, y+r*.1), '#ffffff')
        for dx, dy in ((r*.3, r*.1), (0, r*.45), (-r*.35, r*.4)):
            a.flat(a.box(round(x+dx), round(y+dy), round(x+dx)+1, round(y+dy)+1), acid[0])
        a.form(a.box(x-4, y-r-neck-4, x+4, y-r-neck-1), WOOD)

    # Copper stack with a bent cap, puffing green bubbles.
    a.form(a.box(119, 34, 129, 96), copper)
    a.form(a.box(119, 28, 144, 38), copper)
    for m in (a.box(116, 52, 132, 55), a.box(116, 76, 132, 79), a.box(143, 25, 147, 41)):
        a.form(m, GOLD)
    bubbles((157, 29, 5), (167, 17, 4), (156, 11, 3))

    a.tiles(a.poly((20, 70), (136, 70), (148, 116), (8, 116)), copper)
    a.plaster(a.box(16, 116, 140, f-10))
    a.stones(a.box(14, f-16, 142, f))
    for x in (17, 139):
        a.beam(x, 118, x, f-16, 8)
    a.gable(cx, 42, 52, 118)
    a.eaves(cx, 38, 52, 112, copper)
    a.form(a.oval(cx, 30, 6.4), GOLD)
    a.beam(22, 126, 134, 126, 7)
    # Goggles.
    a.form(a.box(cx-30, 92, cx+30, 97), DOOR, 'h')
    for s in (-1, 1):
        a.form(a.oval(cx+s*14, 95, 13.4), GOLD)
        a.ink(a.oval(cx+s*14, 95, 9.6))
        a.lit(a.oval(cx+s*14, 95, 8.6), (1, 1))
    a.form(a.box(cx-2, 92, cx+2, 97), GOLD, edge=1)
    # Door and a window of green light with bottles in front.
    a.door(48, 27, 42, ramp=copper)
    hole = a.box(84, 146, 126, 176)
    a.form(grow(hole, 4), WOOD)
    a.ink(grow(hole, 1))
    a.lit(hole, (0, 0))
    for x, h, r in ((90, 12, acid), (101, 17, PURPLE), (112, 11, RED), (121, 15, acid)):
        a.form(a.oval(x, 171, 3.5) | a.box(x-1, 175-h, x+1, 171), r, edge=1)
    a.form(a.box(78, 180, 132, 183), WOOD, 'h')
    a.lamp(cx-4, 148)

    # Still: a copper boiler on a brick fire, piped into a big flask.
    x = 164
    a.stones(a.box(x-13, f-15, x+13, f), CLAY, sh=7, sw=11)
    a.form(a.arch(x, f, 12, 10), ['#ffe46a', '#ffb02e', '#ee6b26', '#a02d22'])
    a.form(a.oval(x, f-32, 15, 16) & (a.Y <= f-18), copper)
    a.form(a.box(x-15, f-34, x+15, f-32), GOLD, edge=1)
    a.form(a.box(x-4, f-58, x+4, f-49), copper)
    pipe = a.box(x-4, f-65, x+30, f-59) | a.box(x+25, f-65, x+31, f-38)
    a.form(pipe, copper)
    a.form(a.oval(x-1, f-62, 5.4), GOLD)
    flask(x+28, f, 14, 7)
    return a.save('alchemist')


HOMES = [loen, ethan, lia, sword, mage, bard, rogue, monk, alchemist]

if __name__ == '__main__':
    for build in HOMES:
        print(build.__name__, build().size)
