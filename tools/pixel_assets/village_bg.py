"""Paint the village's parallax background as assets/village/background.webp.

Needs Pillow and numpy; run from anywhere. The atlas is 640 wide and every layer
tiles left to right. The printed table is BG_LAYERS in js/ui/village.js.
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'assets/village/background.webp'
W, H, G, SKY = 640, 384, 286, 420   # G: ground line of every layer but the sky
Y, X = np.mgrid[0:H, 0:W]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
D = np.tile(BAYER, (H//4+1, W//4+1))[:H, :W]


def rgb(h):
    return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))


# ---------- background ----------
class Layer:
    def __init__(self, seed=0, h=None):
        self.px = np.zeros((h or H, W, 4), np.uint8)
        self.rng = np.random.default_rng(seed)

    def put(self, m, col):
        self.px[m] = (*rgb(col), 255)

    def dot(self, x, y, w, h, col):
        for k in range(int(w)):
            self.px[max(0, int(y)):max(0, int(y+h)), int(x+k) % W] = (*rgb(col), 255)

    def image(self): return Image.fromarray(self.px)


def near(cx):
    """Signed distance to cx on a ring, so shapes wrap around the edge."""
    return (X-cx+W/2) % W - W/2


def sky():
    s = Layer(1, SKY)
    y, x = np.mgrid[0:SKY, 0:W]
    d = np.tile(BAYER, (SKY//4, W//4))
    cols = '#0f1332 #12163a #1b1d4a #29265f #3d3277 #57428a #784f93 #9d5c93 #c36d8c #e48284 #f59d80 #ffbd86'.split()
    t = ((y-90)/(SKY-136)).clip(0, 1)**.95*(len(cols)-1)
    idx = np.floor(t+(d-.5)*.7+.5).astype(int).clip(0, len(cols)-1)
    for i, c in enumerate(cols):
        s.put(idx == i, c)
    for k in range(190):
        x, y = s.rng.integers(0, W), int(s.rng.random()**1.4*285)
        s.dot(x, y, 1, 1, ('#fff3c9', '#c9b8ee', '#8f83c6')[k % 3])
        if k % 15 == 0:                               # bright four-point stars
            for dx, dy, c in ((0, 0, '#ffffff'), (1, 0, '#ffe6a8'), (-1, 0, '#ffe6a8'), (0, 1, '#ffe6a8'), (0, -1, '#ffe6a8'),
                              (2, 0, '#8f83c6'), (-2, 0, '#8f83c6'), (0, 2, '#8f83c6'), (0, -2, '#8f83c6')):
                s.dot(x+dx, max(3, y)+dy, 1, 1, c)
    return s.image()


def moon():
    n = 64
    y, x = np.mgrid[0:n, 0:n]-(n-1)/2
    r = np.hypot(x, y)
    a = np.zeros((n, n, 4), np.uint8)
    d = np.tile(BAYER, (16, 16))
    a[(r < 31) & (d < .22)] = (*rgb('#f3b98e'), 255)
    a[(r < 27) & (d < .5)] = (*rgb('#f3b98e'), 255)
    a[r < 23] = (*rgb('#f0b876'), 255)
    a[(r < 23) & (np.hypot(x+2, y+2) < 22)] = (*rgb('#ffdc95'), 255)
    a[(r < 22) & (np.hypot(x+5, y+5) < 18)] = (*rgb('#fff1c4'), 255)
    for cx, cy, cr in ((6, -7, 5), (-9, 5, 4), (7, 9, 6), (-4, -12, 2.4), (-2, 14, 2.6), (15, 1, 2.6)):
        q = np.hypot(x-cx, y-cy)
        a[(q < cr) & (r < 22)] = (*rgb('#f0c080'), 255)
        a[(q < cr) & (np.hypot(x-cx-1, y-cy-1) < cr-1) & (r < 22)] = (*rgb('#f8d28f'), 255)
    return Image.fromarray(a)


def clouds():
    s = Layer(5)
    for cx, cy, size in ((70, 92, 1.), (215, 58, .7), (330, 124, 1.25), (478, 84, .85), (590, 138, 1.1), (150, 158, .8), (420, 166, .7)):
        m = np.zeros((H, W), bool)
        for k in range(9):
            u = (k-4)/4
            r = size*(5+11*(1-u*u)*s.rng.uniform(.6, 1.05))
            m |= np.hypot(near(cx+u*46*size), (Y-cy+r*.25)*1.25) < r
        m &= Y < cy+3*size
        m |= (abs(near(cx+8*size)) < 58*size) & (abs(Y-cy-1) <= 1)
        m |= (abs(near(cx-14*size)) < 40*size) & (Y == int(cy)+4)
        warm = cy > 100
        c = ('#ffd2a0', '#e98f8d', '#b8658f') if warm else ('#c98db0', '#8d62a2', '#644a92')
        up = m & ~np.roll(m, 2, 0)
        s.put(m, c[1])
        s.put(m & (Y > cy-5*size+D*7), c[2])
        s.put(up, c[0])
    return s.image()


def mountains():
    s = Layer(9)
    zig = lambda seed, n, amp: np.repeat(np.random.default_rng(seed).integers(-amp, amp+1, H//n+1), n)[:H]
    def range_(peaks, cols, snow):
        for i, (cx, top, slope) in enumerate(peaks):
            j = zig(i*7+top, 4, 2)
            dx, d = near(cx), Y-top
            m = (abs(dx+j[:, None]) < d*slope+1) & (d >= 0) & (Y < G)
            ridge = np.cumsum(np.random.default_rng(i+top).integers(-1, 2, H))//1
            right = dx > ridge[:, None]*.8+d*.1        # the moon stands on the right
            s.put(m & ~right, cols[2])
            s.put(m & right, cols[1])
            s.put(m & right & ((dx*1.1+Y*1.6+j[:, None]*3).astype(int) % 23 < 4) & (d > 16), cols[2])
            s.put(m & ~right & ((-dx*1.1+Y*1.6+j[:, None]*3).astype(int) % 27 < 5) & (d > 16), cols[3])
            s.put(m & right & (abs(dx+j[:, None]) > d*slope-1.4), cols[0])
            if snow:
                cap = m & (d < 20+4*((X//4+i) % 3)-abs(dx)*.12)
                s.put(cap & right, '#ffdcc0'); s.put(cap & ~right, '#b98cb4')
        haze = (s.px[..., 3] > 0) & (Y > G-72) & (D < (Y-(G-72))/62)
        s.put(haze, cols[0])
    range_([(40, 128, .9), (128, 104, .85), (210, 136, 1.), (300, 112, .9), (392, 92, .8), (470, 126, 1.), (556, 108, .9), (618, 138, 1.)],
           ('#c97b98', '#a0628f', '#7d4f86', '#6b4580'), True)
    return s.image()


def hills():
    """Rolling woods with the kingdom's castle and far-off cottages."""
    s = Layer(13)
    a = X/W*2*np.pi
    top = np.round(192+11*np.sin(a*3+1)+6*np.sin(a*5+2)+3*np.sin(a*11)).astype(int)
    wall, wall2, roof, lamp = '#75507f', '#5f4274', '#43305f', '#ffd36e'
    def tower(x, w, h, spire):
        b = int(top[0, x % W])+8
        s.dot(x, b-h, w, h, wall); s.dot(x, b-h, w//2, h, wall2)
        s.dot(x-1, b-h, w+2, 2, roof)
        for k in range(spire):
            half = (w/2+1)*(k+1)/spire
            s.dot(round(x+w/2-half), b-h-spire+k, max(1, round(half*2)), 1, roof)
        s.dot(x+w//2, b-h+5, 1, 3, lamp)
    for x, w, h, p in ((436, 9, 50, 15), (456, 7, 40, 11), (418, 8, 36, 12), (446, 11, 34, 0), (426, 11, 28, 0), (463, 8, 26, 0), (474, 7, 32, 10)):
        tower(x, w, h, p)
    for lo, (hi, mid, dk) in enumerate((('#7a4d83', '#5c3d75', '#4a3268'), ('#5d3f77', '#46315f', '#392953'))):
        t = top+lo*26+np.round(lo*8*np.sin(a*4+3)).astype(int)
        # Tree crowns: overlapping domes, light on the upper right.
        s.put((Y >= t+3) & (Y < G), dk)
        for row in range(3):
            for x in range(0, W, 8):
                cx = x+row*3+int(s.rng.integers(-2, 3)); r = int(s.rng.integers(5, 8))
                cy = int(t[0, cx % W])+row*9+4
                q = np.hypot(near(cx), Y-cy)
                s.put((q < r) & (Y < G), dk); s.put((np.hypot(near(cx+1), Y-cy+1) < r-1.2) & (Y < G), mid)
                s.put((q < r-.8) & (np.hypot(near(cx-2), Y-cy-2.5) >= r-.4) & (Y < G) & ((X+Y*2) % 5 > 0), hi)
                s.put((np.hypot(near(cx-1), Y-cy-1) < r-3) & ((X*3+Y*5) % 7 < 2) & (Y < G), dk)
        if lo == 0:
            for x in (60, 84, 240, 262, 560):
                b = int(t[0, x])+22
                s.dot(x, b-7, 11, 8, wall); s.dot(x, b-7, 4, 8, wall2)
                for k in range(6):
                    s.dot(x+4-k, b-13+k, 3+k*2, 1, roof)
                s.dot(x+6, b-4, 2, 2, lamp); s.dot(x+9, b-15, 2, 5, roof)
    return s.image()


def forest():
    s = Layer(21)
    def pine(cx, base, h, c):
        tiers = max(4, h//9)
        s.dot(cx-1, base-6, 3, 7, '#24142f')
        for k in range(tiers):
            y0 = base-h+round(k*(h-6)/tiers); th = round((h-6)/tiers)+4; half = 2+(k+1)*h*.23/tiers
            for i in range(th):
                r = max(0, round(half*(i+1)/th))
                y = y0+i
                s.dot(cx-r, y, r*2+1, 1, c[2])
                if r > 1:
                    s.dot(cx-r//2, y, r//2+r, 1, c[1])
                if r > 2 and i < th-2:
                    s.dot(cx+r-r//3-1, y, r//3+1, 1, c[0])
            for x in range(-round(half), round(half)+1, 3):       # ragged needles
                s.dot(cx+x, y0+th, 1, 1, c[2])
    for cols, ys, lo, hi, gap in ((('#4e3a6c', '#3a2b58', '#2f234b'), 268, 34, 58, 13),
                                  (('#3d3560', '#2a2648', '#201c3a'), 286, 42, 76, 17)):
        s.put((Y >= ys-9+np.round(2*np.sin(X/W*2*np.pi*9))) & (Y < G), cols[2])
        for x in range(0, W, gap):
            pine(x+int(s.rng.integers(-3, 4)), min(ys+int(s.rng.integers(-3, 4)), G), int(s.rng.integers(lo, hi)), cols)
    # Undergrowth along the street.
    for x in range(0, W, 5):
        r = int(s.rng.integers(3, 7))
        m = (np.hypot(near(x), Y-G) < r) & (Y < G)
        s.put(m, '#1d2a3c'); s.put(m & ~np.roll(m, 1, 0), '#3d6156')
    s.px[G:] = 0
    return s.image()


def street():
    s = Layer(33)
    s.put(Y >= G, '#3c2443')
    s.dot(0, G, W, 1, '#f0b48e'); s.dot(0, G+1, W, 3, '#b8788a'); s.dot(0, G+4, W, 1, '#6e4664')
    for x in range(0, W, 32):
        s.dot(x, G+1, 1, 4, '#6e4664')
    tone = [('#b57a8a', '#94607c', '#734a6c'), ('#a87188', '#885877', '#6a4467'), ('#c08592', '#9e6983', '#7b5071')]
    y = G+6
    for row, h in enumerate((8, 9, 10, 11, 12, 13, 14, 15)):
        x = row % 2*10
        end = x+W
        while x < end:
            w = int(s.rng.integers(16, 27))
            if end-x-w < 16: w = end-x
            c = tone[int(s.rng.integers(0, 3))]
            hh = min(h-1, H-y)
            s.dot(x, y, w-1, hh, c[1]); s.dot(x+1, y, w-3, 1, c[0]); s.dot(x, y+hh-1, w-1, 1, c[2]); s.dot(x+w-2, y+1, 1, hh-1, c[2])
            for cx, cy in ((x, y), (x+w-2, y), (x, y+hh-1), (x+w-2, y+hh-1)):
                s.dot(cx, cy, 1, 1, '#3c2443')
            if s.rng.random() < .4: s.dot(x+4, y+3, int(s.rng.integers(3, 6)), 1, c[2])
            if s.rng.random() < .16: s.dot(x+w-9, y+hh-3, 4, 2, '#54715d'); s.dot(x+w-8, y+hh-4, 2, 1, '#7d9a69')
            x += w
        y += h
    # Night settles towards the bottom edge.
    m = (Y >= G+6) & (D < (Y-G-20)/110)
    s.px[m, :3] = (s.px[m, :3]*.68+np.array([12, 8, 26])*.32).astype(np.uint8)
    return s.image()


def main():
    rows, y = [('sky', sky(), SKY)], 0
    for paint in (clouds, mountains, hills, forest, street):
        im = paint()
        _, top, _, bottom = im.getbbox()
        rows.append((paint.__name__, im.crop((0, top, W, bottom)), G-top))
    rows.append(('moon', moon(), 0))
    atlas = Image.new('RGBA', (W, sum(im.height for _, im, _ in rows)))
    for name, im, above in rows:
        atlas.paste(im, (0, y))
        print(f"{name}: y={y} h={im.height} above={above}")
        y += im.height
    atlas.save(OUT, lossless=True, method=6)
    print(atlas.size, OUT.stat().st_size)


if __name__ == '__main__':
    main()
