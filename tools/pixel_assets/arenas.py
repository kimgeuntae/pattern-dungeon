"""Paint the five battle backdrops, one per chapter, as assets/arenas.webp.

Needs Pillow and numpy. The battle canvas is 240x170, and one art pixel here is one
canvas pixel. Each scene is 264x162: a 12 pixel margin covers screen shake, and the
ground line sits at y=140 (128 on the canvas). Scenes are stacked top to bottom.
"""
from pathlib import Path

import numpy as np
from PIL import Image

from homes import House, grow, rgb, shift

OUT = Path(__file__).resolve().parents[2] / 'assets/arenas.webp'
W, H, G = 264, 162, 140
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
LAMP = '#fff3b0 #ffc94f #ee8c2f #a04a24'.split()


class Arena(House):
    def __init__(self, seed):
        super().__init__(W, H, seed)
        self.floor = G - 1
        self.all = np.ones((H, W), bool)

    def fade(self, m, cols, v):
        """Fill with colour bands; v runs 0..1 through them and the seams are dithered."""
        n = len(cols) - 1
        t = np.clip(v, 0, 1) * n
        d = np.tile(BAYER, (H//4+1, W//4+1))[:H, :W]
        idx = np.floor(t + (d-.5)*.5 + .5).astype(int).clip(0, n)
        self.put(m, cols, idx)

    def glow(self, x, y, r, col, a=.34, m=None, squash=1.):
        """Light in three steps with dithered seams, on whatever is already painted."""
        d = np.hypot(self.X-x, (self.Y-y)/squash) / r
        d = d + (np.tile(BAYER, (H//4+1, W//4+1))[:H, :W]-.5) * .26
        c = np.array(rgb(col))
        for k in (1, .68, .4):
            on = (d < k) & (self.all if m is None else m)
            self.px[on, :3] = (self.px[on, :3]*(1-a/3) + c*a/3).astype(np.uint8)

    def rocks(self, m, ramp, size=13, edge=0, flat=1.):
        """Rounded boulders packed together, lit from the top left."""
        if edge:
            self.ink(grow(m, edge) & ~m)
        n = int(W*H/size/size*1.3)
        px, py = self.rng.uniform(-9, W+9, n), self.rng.uniform(-9, H+9, n)
        d = np.stack([np.hypot(self.X-x, (self.Y-y)*flat) for x, y in zip(px, py)])
        o = np.argsort(d, 0)[:2]
        d1, d2 = np.take_along_axis(d, o, 0)
        lean = (self.X-px[o[0]])*.6 + (self.Y-py[o[0]])
        idx = np.ones(m.shape, int)
        idx[lean < -size*.27] = 0
        idx[lean > size*.2] = 2
        idx[d2-d1 < 1.7] = 3
        self.put(m, ramp, idx)

    def ridge(self, base, amp, step, seed):
        """A mask below a jagged, stepped skyline."""
        r = np.random.default_rng(seed)
        xs = np.arange(-step, W+step*2, step)
        ys = base + r.uniform(-amp, amp, len(xs))
        line = np.round(np.interp(np.arange(W), xs, ys)/2)*2
        return self.Y >= line[None, :]

    def spikes(self, y0, lo, hi, step, seed, up=False):
        """Stalactites from y0 down, or stalagmites from y0 up."""
        r = np.random.default_rng(seed)
        m = np.zeros((H, W), bool)
        x = -4
        while x < W+4:
            w, h = r.integers(step//2, step+3), r.integers(lo, hi)
            s = -1 if up else 1
            m |= self.poly((x-w/2, y0), (x+w/2, y0), (x+r.integers(-1, 2), y0+s*h))
            x += r.integers(step//2+1, step+4)
        return m

    def rim(self, m, col, dx=0, dy=1):
        self.flat(m & ~shift(m, dx, dy), col)

    def ground(self, ramp, seam, lip, size=26):
        """Slabs in side view: a bright lip, then rows that grow taller towards the viewer."""
        self.flat(self.Y >= G, ramp[1])
        y, row = G, 0
        for h in (6, 8, 10):
            x = -int(self.rng.integers(0, size))
            while x < W:
                w = int(self.rng.integers(size-8, size+9))
                b = self.box(x, y, x+w-2, y+h-2)
                k = 1 if self.rng.random() < .6 else 2
                self.flat(b, ramp[min(3, k + (row > 1))])
                self.flat(b & (self.Y == y), ramp[max(0, k-1)])
                for _ in range(2):
                    cx, cy = self.rng.integers(x, x+w), self.rng.integers(y+1, y+h)
                    self.flat(b & self.box(cx, cy, cx+self.rng.integers(2, 6), cy), ramp[min(3, k+1)])
                self.flat(self.box(x+w-1, y, x+w-1, y+h-1), seam)
                x += w
            self.flat(self.box(0, y+h-1, W, y+h-1), seam)
            y += h
            row += 1
        self.flat(self.Y == G, lip)
        self.flat(self.Y == G-1, seam)

    def lantern(self, x, y0, y, r=30):
        for yy in range(y0, y-6, 3):
            self.flat(self.box(x, yy, x, yy+1), '#2a2030')
        self.glow(x, y, r, '#ffb050', .5)
        iron = '#8d7a78 #5d4d58 #3b2f40 #1f1828'.split()
        self.form(self.poly((x-2, y-6), (x+2, y-6), (x+4, y-3), (x-4, y-3)), iron, edge=1)
        self.form(self.box(x-3, y-2, x+3, y+4), LAMP, edge=1, lit=1)
        self.flat(self.box(x-1, y-1, x+1, y+3), LAMP[0])
        self.form(self.box(x-3, y+6, x+3, y+6), iron, edge=1)

    def crystal(self, x, y, h, w, lean, ramp):
        """A faceted shard: light left face, dark right face."""
        tx, ty = x+lean, y-h
        m = self.poly((x-w, y), (tx-w*.8, ty+w*1.6), (tx, ty), (tx+w*.8, ty+w*1.6), (x+w, y))
        self.ink(grow(m, 1))
        mid = x + lean*(y-self.Y)/h
        idx = np.where(self.X < mid-w*.35, 0, np.where(self.X < mid+w*.3, 1, 2))
        self.put(m, ramp, idx)
        self.flat(m & (np.abs(self.X-np.round(mid-w*.35)) < .5) & (self.Y > ty+w*1.6), '#ffffff')

    def cluster(self, x, y, s, ramp, r=26):
        self.glow(x, y-s*.5, r, ramp[1], .4)
        for dx, h, w, l in ((-7, .55, 2.6, -5), (7, .6, 2.6, 5), (-3, .85, 3.2, -3), (3, 1, 3.6, 2)):
            self.crystal(x+dx*s/22, y, h*s, max(1.6, w*s/22), l*s/22, ramp)

    def pillar(self, x, w, ramp, top=0, base=G-1, flutes=True):
        self.form(self.box(x-w, top, x+w, base), ramp, edge=1)
        if flutes:
            for k in range(-w+3, w-1, 4):
                self.flat(self.box(x+k, top, x+k, base), ramp[2])
                self.flat(self.box(x+k+1, top, x+k+1, base), ramp[0 if k < 0 else 1])
            self.flat(self.box(x+w-2, top, x+w, base), ramp[3])
        for y, h in ((top, 7), (base-8, 8)):
            self.form(self.box(x-w-3, y, x+w+3, y+h), ramp, edge=1)
            self.flat(self.box(x-w-3, y+h//2, x+w+3, y+h//2), ramp[3])


# ---------- scenes ----------
def ashen_mine():
    a = Arena(21)
    rock = '#5a4c57 #463a48 #352c3b #241d2c'.split()
    wood = '#a8714a #82512f #613a29 #3f2523'.split()
    far = '#6b4a34 #51362c #3b2829 #281c24'.split()
    a.rocks(a.all, rock, 17)
    # The tunnel, a warm haze at its end.
    hole = a.poly((82, G), (86, 62), (104, 42), (160, 42), (178, 62), (182, G))
    a.ink(grow(hole, 2))
    a.fade(hole, '#d98d4a #a8613a #764335 #4c2d31 #2f2029 #201722'.split(), np.hypot((a.X-132)/58, (a.Y-104)/64))
    a.fade(hole & (a.Y > 118), '#8e5a3c #654031 #45302e #2f2229'.split(), np.abs(a.X-132)/50)
    for s, t, ramp in ((.36, 2, far), (.6, 4, far), (.86, 6, wood)):
        x0, x1, y0, y1 = 132-46*s, 132+46*s, 106-54*s, 114+26*s
        for x in (x0, x1):
            a.form(a.box(x-t/2, y0, x+t/2, min(G-1, y1)), ramp, 'v', edge=1, lit=1)
        a.form(a.box(x0-t, y0-t/2, x1+t, y0+t/2), ramp, 'h', edge=1, lit=1)
        a.glow(132, 104, 40*s+12, '#ffa04a', .16, hole)
    # Rails run up to the light.
    for k in range(9):
        t = (k/9)**1.6
        y, w = 114+t*26, 6+t*30
        a.flat(a.box(132-w, y, 132+w, y+t*2), far[1 if k < 6 else 0])
    for s in (-1, 1):
        a.flat(a.bar(132+s*3, 113, 132+s*27, G, 2) & (a.Y < G), '#b9a7a4')
        a.flat(a.bar(132+s*4, 113, 132+s*29, G, 1) & (a.Y < G), '#5e5563')
    # Heaps of ash at the walls.
    for x, r, h in ((52, 34, 20), (214, 38, 24), (0, 30, 34), (264, 30, 34)):
        a.rocks(a.oval(x, G, r, h) & (a.Y < G), '#7a6a70 #5c4e59 #443947 #2c2433'.split(), 9, edge=1)
    # Timber frame in front.
    a.form(a.box(0, 14, W, 25), wood, 'h', edge=1)
    for x, s in ((36, 1), (228, -1)):
        a.form(a.bar(x, 58, x+s*30, 27, 6), wood, edge=1)
        a.form(a.box(x-6, 24, x+6, G-1), wood, 'v', edge=1)
        for y in (30, 120):
            a.form(a.box(x-7, y, x+7, y+4), '#8d8793 #625c6d #45404f #2a2634'.split(), edge=1)
            for d in (-4, 4):
                a.flat(a.box(x+d, y+2, x+d, y+2), '#d5cfd6')
    # A cart full of ore.
    x = 86
    a.rocks(a.oval(x, 117, 15, 9), '#8a7b84 #64576a #473d50 #2b2435'.split(), 7, edge=1)
    a.form(a.poly((x-19, 117), (x+19, 117), (x+14, 133), (x-14, 133)), '#8c6a5c #674a47 #4a343a #2f2029'.split(), 'h', edge=1)
    a.form(a.box(x-20, 115, x+20, 118), '#a59ca3 #756d7b #524b5b #332e3e'.split(), edge=1)
    for d in (-8, 8):
        a.form(a.oval(x+d, 135, 4.4), '#a59ca3 #756d7b #524b5b #332e3e'.split(), edge=1)
        a.ink(a.oval(x+d, 135, 1.4))
    a.lantern(62, 26, 52, 34)
    a.lantern(202, 26, 46, 34)
    a.ground('#7b6462 #5c4a50 #453842 #302733'.split(), '#1c1622', '#b58a68')
    a.glow(132, G+2, 70, '#ff9c4a', .2, a.Y >= G, .3)
    return a


def lost_vein():
    a = Arena(22)
    rock = '#2f5a66 #234653 #1a3543 #112431'.split()
    teal = '#d6fff2 #63e6cf #2aa7a4 #17626f'.split()
    violet = '#f6dcff #c38bf0 #8250c0 #4a2c80'.split()
    a.fade(a.all, '#4fb5a8 #35878a #27636e #1d4757 #163344'.split(), np.hypot((a.X-140)/120, (a.Y-86)/76))
    # Distant cave walls.
    for base, amp, step, col, edge, sd in ((92, 12, 16, '#2b7079', '#4a9d99', 5), (108, 10, 12, '#215563', '#38808a', 6)):
        m = a.ridge(base, amp, step, sd) | a.spikes(0, 16, 60, 18, sd+9)
        a.flat(m, col)
        a.rim(m, edge)
    for x, h in ((112, 14), (124, 22), (160, 18), (172, 11)):
        a.crystal(x, 112, h, 3, 2, '#8ff0dc #4cbcb2 #2f8790 #1d5866'.split())
    # Rock arch around the opening.
    cave = a.oval(138, 104, 82, 74) & (a.Y < G)
    wall = ~cave
    a.ink(grow(wall, 1) & ~wall)
    a.rocks(wall, rock, 16)
    a.rim(wall, '#4f8d92', 0, -1)
    drip = a.spikes(24, 14, 38, 16, 31) & (a.Y > 20)
    a.ink(grow(drip, 1))
    a.rocks(drip | (a.Y < 26), rock, 12)
    # Veins of gold left in the wall.
    for pts in (((0, 74), (14, 66), (24, 76), (38, 64), (48, 70)), ((8, 112), (22, 104), (32, 110)),
                ((226, 60), (238, 72), (250, 64), (264, 74)), ((232, 104), (246, 96), (264, 102))):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            v = a.bar(x0, y0, x1, y1, 3) & wall
            a.flat(grow(v, 1) & wall, '#3a2a2c')
            a.flat(v, '#d99a35')
            a.rim(v, '#ffe07a')
    a.cluster(30, G, 44, teal, 40)
    a.cluster(236, G, 50, violet, 42)
    a.cluster(66, G, 20, violet, 20)
    a.cluster(206, G, 22, teal, 22)
    # Crystals hanging from the roof.
    for x, h, r in ((84, 24, violet), (92, 15, violet), (196, 20, teal)):
        m = a.poly((x-4, 26), (x+4, 26), (x+1, 26+h), (x-1, 26+h))
        a.glow(x, 34, 20, r[1], .3)
        a.ink(grow(m, 1))
        a.flat(m, r[1])
        a.flat(m & (a.X < x-1), r[0])
        a.flat(m & (a.X > x+1), r[2])
    # A broken prop, a pickaxe and a rail that ends in the air.
    wood = '#9a7a5c #735641 #523c36 #34272c'.split()
    a.form(a.poly((92, G), (90, 104), (95, 109), (98, 101), (100, G)), wood, 'v', edge=1)
    a.form(a.bar(103, G-3, 122, 106, 3), wood, edge=1)
    a.form(a.poly((111, 109), (119, 102), (127, 104), (134, 112), (126, 108), (119, 107)), '#d9e6e6 #92a9b0 #5e7480 #394954'.split(), edge=1)
    a.ground('#4a7a80 #35606a #274a56 #1a3541'.split(), '#0f202b', '#7fc9c0')
    a.glow(30, G+4, 40, teal[1], .3, a.Y >= G, .4)
    a.glow(236, G+4, 44, violet[1], .35, a.Y >= G, .4)
    return a


def frozen_gallery():
    a = Arena(23)
    stone = '#8fb0d8 #6886b8 #4b6494 #33456f'.split()
    back = '#5f7fb4 #4b679c #3b5283 #2c3d68'.split()
    ice = '#ffffff #c9f1ff #86cdf0 #4f93c8'.split()
    a.stones(a.all, back, sh=11, sw=22, edge=0)
    # Three tall windows onto the northern lights.
    for cx, w, h in ((132, 54, 104), (62, 36, 84), (202, 36, 84)):
        win = a.arch(cx, 124, w, h)
        a.form(grow(grow(win, 2), 2), stone, edge=1)
        a.ink(grow(win, 1))
        a.fade(win, '#141c48 #1e2f66 #2c4c88 #4676ac #7fb0d4'.split(), (a.Y-22)/100)
        for k, col in ((0, '#3fb8a8'), (1, '#5fe0b4'), (2, '#8c7ae0')):
            wave = 52 + k*11 + 7*np.sin(a.X/15+k*1.3)
            on = win & (a.Y > wave) & (a.Y < wave+9) & ((a.X + a.Y) % 2 == 0)
            a.flat(on, col)
            a.flat(win & (np.abs(a.Y-np.round(wave+9)) < 1), col)
        for _ in range(w//4):
            x, y = a.rng.integers(cx-w//2, cx+w//2), a.rng.integers(124-h, 70)
            a.flat(win & a.box(x, y, x, y), '#eaf6ff')
        hills = win & a.ridge(108, 8, 9, 40+cx)
        a.flat(hills, '#a9cfe8')
        a.rim(hills, '#f2fbff')
        a.flat(hills & a.ridge(116, 4, 7, 41+cx), '#7ba8d0')
        for x in ((cx-9, cx+9) if w > 40 else (cx,)):
            a.flat(win & a.box(x-1, 0, x+1, G), back[3])
            a.flat(win & a.box(x-1, 0, x-1, G), stone[1])
        for y in (70, 98):
            a.flat(win & a.box(0, y, W, y+1), back[3])
        a.form(a.box(cx-w/2-7, 126, cx+w/2+7, 130), stone, edge=1)
        a.form(a.box(cx-w/2-6, 124, cx+w/2+6, 126), ice, edge=0, lit=1)
    for x in (24, 97, 167, 240):
        a.pillar(x, 8 if x in (97, 167) else 11, stone, 14)
    # Frozen into the outer pillars.
    for x, h in ((12, 44), (24, 60), (35, 34), (230, 38), (242, 56), (254, 42)):
        a.crystal(x, G, h, 6, 0, ice[1:]+[ice[3]])
    a.form(a.box(0, 0, W, 15), stone, 'h', edge=1)
    a.flat(a.box(0, 9, W, 9), stone[3])
    hang = a.spikes(17, 5, 24, 8, 77)
    a.ink(grow(hang, 1) & (a.Y > 16))
    a.flat(hang, ice[2])
    a.flat(hang & shift(hang, 1, 0) & ~shift(hang, 2, 0), ice[0])
    a.flat(hang & ~shift(hang, -1, 0), ice[3])
    # Snow drifts.
    for x, r, h in ((60, 32, 9), (206, 36, 11), (132, 22, 5), (0, 30, 15), (264, 28, 14)):
        m = a.oval(x, G, r, h) & (a.Y < G)
        a.ink(grow(m, 1) & ~m & (a.Y < G))
        a.form(m, '#ffffff #dcedfa #b4d0ec #86a8d2'.split(), edge=0)
    a.ground('#b5d4ee #8bb0d8 #688cbb #4a6a9a'.split(), '#2f4674', '#ffffff')
    for x in (72, 126, 196):
        a.flat(a.bar(x, 158, x+16, 144, 2) & (a.Y > G), '#d8efff')
    # Dusk over everything, so the fighters stand out.
    a.px[..., :3] = (a.px[..., :3]*.74 + np.array(rgb('#1a2050'))*.26).astype(np.uint8)
    return a


def lava_deep():
    a = Arena(24)
    basalt = '#5b4150 #453241 #322534 #201826'.split()
    lava = '#fff0a0 #ffc23e #f77f22 #c93a1c'.split()
    a.fade(a.all, '#2b1838 #46203f #6e2b40 #9c3d38 #cf5c30'.split(), (a.Y-8)/108)
    # Volcano.
    m = a.poly((118, 48), (146, 48), (210, 124), (54, 124))
    a.fade(a.oval(132, 28, 34, 14) | a.oval(154, 18, 30, 11) | a.oval(108, 17, 24, 9), '#7a3444 #5a2a42 #40203a'.split(), (40-a.Y)/34)
    a.glow(132, 46, 46, '#ff8a30', .5)
    a.ink(grow(m, 1))
    a.rocks(m, '#6e3c48 #54303f #402534 #2d1a2a'.split(), 14)
    a.flat(a.oval(132, 48, 13, 3), lava[1])
    a.flat(a.oval(132, 48, 9, 1.4), lava[0])
    for pts in (((130, 49), (126, 66), (134, 80), (122, 98), (126, 124)), ((138, 49), (146, 64), (142, 78), (156, 96)),
                ((134, 80), (144, 92), (142, 108))):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            a.flat(a.bar(x0, y0, x1, y1, 5), lava[3])
            a.flat(a.bar(x0, y0, x1, y1, 3), lava[2])
            a.flat(a.bar(x0, y0, x1, y1, 1), lava[1])
    far = a.ridge(112, 9, 12, 8) & ((a.X < 104) | (a.X > 164))
    a.flat(far, '#4a2740')
    a.rim(far, '#a34a3c')
    # Lava lake with crusts of cooling rock.
    lake = (a.Y >= 120) & (a.Y < G)
    a.fade(lake, [lava[2], lava[1], lava[2], lava[3]], (a.Y-119)/22)
    for _ in range(46):
        x, y = int(a.rng.integers(0, W)), int(a.rng.integers(121, G-1))
        w = int(a.rng.integers(3, 6+(y-118)//2))
        a.flat(a.box(x, y, x+w, y) & lake, lava[0] if a.rng.random() < .55 else lava[3])
    for x, y, r in ((92, 131, 13), (150, 127, 10), (176, 135, 14), (122, 136, 9)):
        a.form(a.oval(x, y, r, 3), basalt, edge=1, lit=1)
    # Columns of basalt with lava between them.
    for x0, x1, tops in ((0, 62, (34, 20, 52, 78, 96)), (202, 264, (92, 72, 44, 26, 38))):
        for k, top in enumerate(tops):
            x = x0 + k*13
            c = a.poly((x, G), (x, top+3), (x+4, top), (x+10, top), (x+13, top+4), (x+13, G)) & (a.Y < G)
            a.ink(grow(c, 1) & (a.Y < G))
            a.form(c, basalt, 'v', edge=0)
            a.flat(c & (a.X >= x+9), basalt[2])
            for y in range(top+14, G, 22):
                a.flat(c & a.box(x, y + (k % 2)*7, x+13, y + (k % 2)*7), basalt[3])
    for x, top in ((26, 54), (237, 46)):
        fall = a.box(x-3, top, x+3, G-1)
        a.glow(x, 100, 40, '#ff7a28', .34)
        a.ink(grow(fall, 1) & (a.Y < G))
        a.flat(fall, lava[2])
        a.flat(a.box(x-2, top, x, G-1), lava[1])
        for y in range(top, G, 9):
            a.flat(a.box(x-1, y, x-1, y+4), lava[0])
            a.flat(a.box(x+2, y+3, x+2, y+8), lava[3])
    roof = a.spikes(10, 8, 30, 20, 91) | (a.Y < 13)
    a.ink(grow(roof, 1))
    a.rocks(roof, basalt, 11)
    a.ground('#7a5058 #573a48 #402b3a #2b1d2b'.split(), '#170f1c', '#ff9a3c')
    for pts in (((40, G), (48, 147), (44, 153), (56, 161)), ((128, G), (122, 146), (134, 152), (130, 161)),
                ((212, G), (218, 148), (208, 154), (214, 161))):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            a.flat(a.bar(x0, y0, x1, y1, 3), lava[3])
            a.flat(a.bar(x0, y0, x1, y1, 1), lava[1])
    # Sparks.
    for _ in range(26):
        x, y = int(a.rng.integers(66, 200)), int(a.rng.integers(34, 118))
        a.flat(a.box(x, y, x, y), lava[int(a.rng.integers(1, 3))])
    return a


def endless_abyss():
    a = Arena(25)
    stone = '#8d7fc0 #655a9a #473f76 #2d2852'.split()
    a.fade(a.all, '#8a4fc4 #633aa4 #452b84 #2e2064 #1d1648 #120e30'.split(), np.hypot((a.X-132)/150, (a.Y-58)/104))
    for k in range(5):
        y = 26 + k*22
        band = np.abs(a.Y - (y + 7*np.sin(a.X/27+k*1.9) + 3*np.sin(a.X/9+k))) < 3.4-k*.3
        a.flat(band & ((a.X+a.Y) % 2 == 0), ['#a565d8', '#7a48bc', '#8f55c8', '#5c3a9c', '#6c42ac'][k])
    for _ in range(90):
        x, y = int(a.rng.integers(0, W)), int(a.rng.integers(0, 128))
        a.flat(a.box(x, y, x, y), ['#ffffff', '#d9c2ff', '#9f8ae0'][int(a.rng.integers(3))])
    for x, y in ((40, 30), (88, 22), (188, 18), (226, 44), (70, 74), (196, 82)):
        a.flat(a.box(x-2, y, x+2, y) | a.box(x, y-2, x, y+2), '#f4e6ff')
    # Eclipse.
    a.glow(132, 54, 62, '#d77cff', .5)
    for r, col in ((31, '#a24fe0'), (29, '#e29aff'), (27, '#fff0ff'), (25.4, '#0c0820')):
        a.flat(a.oval(132, 54, r), col)
    a.flat(a.oval(132, 54, 25.4) & ~a.oval(134, 56, 25.4), '#3a2468')

    def isle(x, y, w, d, ramp=stone):
        body = a.poly((x-w, y), (x+w, y), (x+w*.6, y+d*.45), (x+w*.2, y+d*.6), (x, y+d), (x-w*.35, y+d*.55), (x-w*.7, y+d*.35))
        a.rocks(body, ramp, 9, edge=1)
        a.form(a.box(x-w-1, y-2, x+w+1, y+1), ramp, edge=1, lit=1)

    dim = '#5d4d9c #473a80 #352b64 #251d4a'.split()
    isle(92, 100, 15, 22, dim)
    for dx in (-8, 6):
        a.form(a.box(92+dx, 80+(dx > 0)*7, 95+dx, 97), dim, edge=1)
    isle(178, 92, 18, 26, dim)
    arch = a.arch(178, 89, 24, 26) & ~a.arch(178, 89, 15, 20)
    a.form(arch, dim, edge=1)
    isle(134, 116, 10, 14, dim)
    # Stairs that lead nowhere.
    for k in range(5):
        a.form(a.box(104+k*7, 126-k*5, 111+k*7, 129-k*5), dim, edge=1, lit=1)
    # Broken colonnade on both sides.
    for x, w, top, broken in ((20, 12, 10, 0), (52, 8, 62, 1), (244, 12, 10, 0), (212, 8, 48, 1)):
        sky = a.px.copy()
        a.pillar(x, w, stone, top)
        if broken:
            # Put the sky back over the snapped end.
            cut = a.poly((x-w-6, top-4), (x+w+6, top-4), (x+w+6, top+3), (x+3, top+13), (x-2, top+6), (x-w-6, top+15))
            a.px[cut] = sky[cut]
            a.ink(grow(cut, 1) & ~cut & a.box(x-w-1, top, x+w+1, top+18))
    a.form(a.box(0, 0, 40, 12), stone, 'h', edge=1)
    a.form(a.box(224, 0, W, 12), stone, 'h', edge=1)
    # Runes glowing on the whole pillars.
    for x in (20, 244):
        for y, bits in ((42, '101010101'), (62, '010111010'), (82, '110010011')):
            a.glow(x, y+3, 12, '#c86cff', .35)
            for i, b in enumerate(bits):
                if b == '1':
                    a.flat(a.box(x-4+i % 3*3, y+i//3*3, x-3+i % 3*3, y+1+i//3*3), '#f3b8ff')
    a.ground('#8a78bc #63559a #483d78 #302857'.split(), '#18122f', '#d6a4ff')
    a.glow(132, G+4, 58, '#c77cff', .45, a.Y >= G, .35)
    return a


SCENES = [ashen_mine, lost_vein, frozen_gallery, lava_deep, endless_abyss]

if __name__ == '__main__':
    sheet = Image.fromarray(np.vstack([s().px for s in SCENES])).convert('RGB')
    sheet.save(OUT, lossless=True, method=6)
    print(sheet.size, OUT.stat().st_size)
