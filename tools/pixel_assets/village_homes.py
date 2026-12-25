"""Build the nine villager and hero homes from the shops' roofs, walls and doors.

Needs Pillow and numpy; run from anywhere, optionally with names (sword mage ...).
Reads the shop pictures kept in shops/ (some look different in the game now) and writes assets/village/home_*.webp there.
One art pixel is 2x2 image pixels. The printed widths belong in js/ui/village.js.
"""
import sys
from math import cos, pi, sin
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

from homes import (House, grow, shift, rgb, INK, WOOD, DOOR, STONE, PLASTER, GLOW, GOLD, RED, BLUE, NAVY, PURPLE,
                   TEAL, SLATE, GREEN, LILAC, CLAY, CREAM, IRON)

ART = Path(__file__).resolve().parents[2]/'assets/village'
SHOPS = Path(__file__).resolve().parent/'shops'
FULL = dict(gate=276, inn=256, shop=247, forge=268, guild=274, potions=190, chapel=232)
ACID = '#eaffa0 #b4ea4c #6fbf35 #35803a'.split()
COPPER = '#ffc07a #ee8a3c #bf5a2a #7c3026'.split()
cache = {}


def shop(name, width=None):
    """A shop at one art pixel per pixel, in the coordinates of the 100% size."""
    width = width or FULL[name]
    if (name, width) in cache:
        return cache[name, width].copy()
    im = Image.open(SHOPS/f'{name}.webp').convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255*(a > 127)).getbbox())
    w, h = width-2, round(im.height*(width-2)/im.width)
    a = np.array(im).astype(np.float32)
    a[..., :3] *= a[..., 3:]/255
    ch = [np.array(Image.fromarray(a[..., i]).resize((w, h), Image.BOX)) for i in range(4)]
    col = np.stack(ch[:3], -1)/np.maximum(ch[3], 1)[..., None]*255
    col = Image.fromarray(col.clip(0, 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1, 90, 0))
    on = ch[3] > 127
    pal = Image.fromarray(np.array(col)[on][None]).quantize(44, Image.Quantize.MAXCOVERAGE, kmeans=4)
    out = np.zeros((h+2, w+2, 4), np.uint8)
    out[1:-1, 1:-1][on] = np.concatenate([np.array(col.quantize(palette=pal, dither=0).convert('RGB'))[on], np.full((on.sum(), 1), 255)], 1)
    cache[name, width] = out
    return out.copy()


def hsv(p):
    h, s, v = np.moveaxis(np.array(Image.fromarray(p[..., :3]).convert('HSV')).astype(int), -1, 0)
    return h*360//255, s/255, v/255


def recolor(p, ramp, lo, hi, region=None, smin=.3, vmin=.3, gain=1.):
    """Repaint one family of hues, keeping its light and shade. lo > hi wraps through red."""
    h, s, v = hsv(p)
    m = ((h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)) & (s >= smin) & (v >= vmin) & (p[..., 3] > 0)
    if region is not None:
        Y, X = np.mgrid[0:p.shape[0], 0:p.shape[1]]
        m &= region(X, Y)
    if not m.any():
        return p
    lum = p[..., :3] @ np.array([.3, .59, .11])
    a, b = np.percentile(lum[m], [3, 97])
    t = ((lum-a)/max(1, b-a)*gain).clip(0, 1)
    t = np.round(t*7)/7*(len(ramp)-1)
    cols = np.array([rgb(c) for c in ramp[::-1]], float)
    i = np.floor(t).astype(int).clip(0, len(ramp)-2)
    f = (t-i)[..., None]
    mix = cols[i]*(1-f)+cols[i+1]*f
    p[m, :3] = mix[m].astype(np.uint8)
    return p


def cut(p, x0, y0, x1, y1, keep=None):
    q = p[y0:y1, x0:x1].copy()
    if keep is not None:
        Y, X = np.mgrid[y0:y0+q.shape[0], x0:x0+q.shape[1]]
        q[~keep(X, Y)] = 0
    return q


class Kit(House):
    def stamp(self, p, x, y):
        h, w = p.shape[:2]
        x0, y0, x1, y1 = max(0, x), max(0, y), min(self.w, x+w), min(self.h, y+h)
        q = p[y0-y:y1-y, x0-x:x1-x]
        on = q[..., 3] > 0
        self.px[y0:y1, x0:x1][on] = q[on]

    def fill(self, m, ramp, lo=None):
        self.ink(grow(m, 1)); self.form(m, ramp, edge=0)

    def crest(self, cx, y, ramp, w=17, h=36):
        s = self.poly((cx-w, y+5), (cx, y), (cx+w, y+5), (cx+w-1, y+h*.62), (cx, y+h), (cx-w+1, y+h*.62))
        self.form(s, GOLD, edge=3)
        self.form(s & shift(s, 3, 0) & shift(s, -3, 0) & shift(s, 0, 3) & shift(s, 0, -3), ramp, edge=1)

    def sign(self, x, y):
        """The inn's iron-bound sign arm; returns the point below its chains."""
        self.stamp(cut(shop('inn'), 200, 106, 256, 137), x, y)
        return x+35, y+31

    def stone_door(self, cx, ramp=None):
        d = cut(shop('inn'), 85, 171, 143, 242)
        if ramp:
            d = recolor(d, ramp, 5, 32, lambda X, Y: (X > 10) & (X < 47) & (Y > 11), .3, .2)
        # The arch only: drop the lamps and walls beside it.
        Y, X = np.mgrid[0:d.shape[0], 0:d.shape[1]]
        d[(Y < 34) & (np.hypot(X-28, Y-31) > 28)] = 0
        d[(Y < 46) & ((X < 5) | (X > 51))] = 0
        self.stamp(d, cx-28, self.floor-69)

    def done(self):
        on = self.px[..., 3] > 0
        body = on & (np.abs(self.px[..., :3].astype(int)-np.array(rgb(INK))).sum(-1) > 60)
        self.ink(grow(body, 2) & ~on)
        im = Image.fromarray(self.px)
        return im.crop(im.getbbox())


def tower(ramp, side='l', door=False):
    """One of the gate's towers without the arch; banner and flag in the owner's colour."""
    g = shop('gate')
    if side == 'r':
        g = g[:, ::-1]
    t = cut(g, 0, 0, 86, 252, lambda X, Y: (X <= 79) & ((Y < 70) | (X <= 74)))
    # The gate's roof and arch lean on the tower: restore its own edge.
    for y in range(76, 250):
        x = 71 if y < 88 else 67 if y < 180 else 70 if y < 226 else 74
        t[y, x+1:] = 0
    t = recolor(t, ramp, 270, 325, None, .35, .3)
    if door:                                              # plain wall where the lamp hung
        t[176:204, 26:64] = t[204:232, 26:64]
        t[176:204, 26:64][t[176:204, 26:64][..., 0] > 200] = (*rgb(STONE[1]), 255)
        warm = (t[..., 0].astype(int) > t[..., 2].astype(int)+12) & (np.arange(252)[:, None] > 176)
        t[warm] = (*rgb(STONE[2]), 255)
    return t


def spears(a, x):
    f = a.floor
    for i, dx in enumerate((0, 10, 20)):
        a.beam(x+dx, f-62+i*3, x+dx, f-3, 4)
        a.form(a.poly((x+dx, f-80+i*3), (x+dx+4, f-68+i*3), (x+dx, f-61+i*3), (x+dx-4, f-68+i*3)), CREAM)
    a.beam(x-8, f-38, x+28, f-38, 7); a.beam(x-8, f-12, x+28, f-12, 7)


def loen():
    a = Kit(150, 262, 11); f = a.floor
    a.stamp(tower(BLUE, door=True), 6, f-249)
    a.stone_door(41)
    spears(a, 98)
    a.form(a.oval(112, f-24, 13), BLUE, edge=3); a.form(a.oval(112, f-24, 13) & ~a.oval(112, f-24, 10), IRON, edge=0)
    a.form(a.oval(112, f-24, 4), GOLD, edge=1)
    return a.done()


def roof_red(ramp, y1=106):
    p = cut(shop('inn'), 0, 0, 228, y1)
    slope = lambda X, Y: (Y < 34+abs(X-124)*.93) | (abs(X-124) > 70)
    return recolor(p, ramp, 335, 24, slope, .45, .25)


def ground_inn():
    return cut(shop('inn'), 18, 165, 207, 244)


def sword():
    a = Kit(290, 200, 14); f = a.floor
    a.stamp(ground_inn(), 24, f-77)
    a.stamp(roof_red(RED), 6, f-77-101)
    cx = 130
    a.crest(cx, f-134, RED, 19, 42)
    a.beam(cx, f-124, cx, f-108, 5, CREAM); a.form(a.box(cx-7, f-108, cx+7, f-106), GOLD, edge=1); a.beam(cx, f-104, cx, f-101, 3, WOOD)
    x = 248                                              # straw dummy with a helmet
    a.beam(x, f-46, x, f-2, 7); a.beam(x-22, f-50, x+22, f-50, 7)
    a.form(a.oval(x, f-39, 13, 18), GOLD, 'v'); a.form(a.box(x-13, f-39, x+13, f-36), DOOR, edge=1)
    a.form(a.oval(x, f-29, 5), RED, edge=1)
    a.form(a.oval(x, f-68, 11), GOLD, 'v')
    a.form(a.oval(x, f-73, 12, 10) & (a.Y < f-68), IRON); a.form(a.box(x-13, f-69, x+13, f-67), IRON, edge=1); a.beam(x, f-84, x, f-88, 3, RED)
    return a.done()


def ethan():
    a = Kit(270, 262, 12); f = a.floor
    s = recolor(shop('shop'), NAVY, 165, 215, None, .2, .2)
    top = cut(s, 62, 0, 247, 124, lambda X, Y: (X >= 74) | (Y > 84))
    a.stamp(ground_inn(), 62, f-77)
    a.stamp(top, 66, f-77-120)
    # Observatory: the gate tower's walls under a dome.
    t = tower(NAVY)
    a.stamp(cut(t, 0, 76, 86, 150), 0, f-172); a.stamp(cut(t, 0, 150, 86, 250), 0, f-99)
    cx, y = 40, f-172
    dome = a.oval(cx, y+3, 36, 40) & (a.Y <= y)
    a.tiles(dome, NAVY, 15, 10, cx, lambda v: np.sqrt(np.clip(1-((y+3-v)/41)**2, .03, 1)), edge=3)
    slot = a.poly((cx+2, y-1), (cx+18, y-1), (cx+20, y-30), (cx+6, y-36))
    a.form(slot, IRON, edge=2); a.flat(slot & shift(slot, 3, 0) & shift(slot, -3, 0), '#2a1a48')
    a.beam(cx+4, y-10, cx+34, y-42, 12, GOLD); a.beam(cx+29, y-36, cx+38, y-46, 17, GOLD); a.beam(cx+13, y-20, cx+16, y-23, 14, COPPER)
    a.form(a.oval(cx-6, y-39, 4), GOLD)
    for i, r in enumerate((RED, GREEN, BLUE, PURPLE)):   # books to return
        x = 252-(i % 2)*3
        a.form(a.box(x-13, f-7-i*9, x+11, f-1-i*9), r); a.flat(a.box(x-10, f-4-i*9, x+11, f-3-i*9), CREAM[1])
    return a.done()


def books(a, x0, y0, x1, y1):
    hole = a.box(x0, y0, x1, y1)
    a.ink(hole)
    x = x0+1
    while x < x1-2:
        w, h = int(a.rng.integers(4, 7)), int(a.rng.integers(y1-y0-5, y1-y0))
        w = min(w, x1-x)
        r = [RED, BLUE, GREEN, PURPLE, GOLD, TEAL][int(a.rng.integers(6))]
        m = a.box(x, y1-h, x+w-1, y1)
        a.form(m, r, edge=0, lit=1); a.flat(a.box(x, y1-h+3, x+w-1, y1-h+3), GOLD[1])
        x += w+1


def lia():
    a = Kit(210, 252, 13); f = a.floor
    p = recolor(shop('potions'), LILAC, 262, 310, lambda X, Y: Y < 122, .25, .25)
    p = cut(p, 0, 0, 163, 230, lambda X, Y: (Y > 26) & ((X < 150) | (Y < 124)))
    oy = f-228
    a.stamp(p, 4, oy)
    for y0, y1 in ((174, 191), (197, 213)):
        books(a, 4+34, oy+y0, 4+77, oy+y1)
    cx, y = 4+85, oy+17                                   # star finial
    pt = lambda r, k: (cx+r*sin(k*pi/5), y-r*cos(k*pi/5))
    a.form(a.poly(*[pt(14 if k % 2 == 0 else 6, k) for k in range(10)]), GOLD, edge=3)
    a.flat(a.oval(cx-2, y-2, 2.4), GOLD[0])
    for i in range(7):                                    # seven lanterns, the last one dark
        x = 4+24+i*20
        yy = oy+127+[0, 4, 7, 8, 7, 4, 0][i]
        a.ink(a.box(x, yy-6, x, yy)); a.form(a.box(x-3, yy, x+3, yy+7), GLOW if i < 6 else IRON, edge=2)
        a.form(a.box(x-2, yy-2, x+2, yy-1), IRON, edge=0)
    sx, sy = a.sign(148, oy+126)
    for s, r in ((-1, BLUE), (1, BLUE)):
        a.form(a.poly((sx, sy+5), (sx+s*19, sy), (sx+s*19, sy+24), (sx, sy+29)), r, edge=3)
    for s in (-1, 1):
        q = a.poly((sx+s, sy+3), (sx+s*16, sy-2), (sx+s*16, sy+19), (sx+s, sy+24))
        a.form(q, CREAM, edge=1)
        for k in range(3):
            a.flat(a.box(min(sx+s*4, sx+s*12), sy+6+k*5, max(sx+s*4, sx+s*12), sy+6+k*5) & q, CREAM[3])
    return a.done()


def mage():
    a = Kit(180, 312, 15); f = a.floor; cx = 74
    t = tower(PURPLE, 'r', True)
    a.stamp(cut(t, 0, 76, 86, 250), cx-37, f-173)
    a.stone_door(cx, PURPLE)
    top = shop('potions', 138)                            # smaller, still one pixel per pixel
    k = 138/190
    top = cut(top, 0, round(24*k), round(166*k), round(160*k), lambda X, Y: (Y < 122*k) | ((X > 10*k) & (X < 152*k)))
    a.stamp(top, cx-round(85*k), f-175-round(120*k))
    # The hat's bent tip with a flame hanging from it.
    y = f-175-round(120*k)+8
    tip = a.poly((cx-9, y+4), (cx-6, y-14), (cx+4, y-27), (cx+22, y-32), (cx+38, y-24), (cx+42, y-12), (cx+30, y-17), (cx+18, y-16), (cx+12, y-6), (cx+11, y+4))
    a.tiles(tip, ['#e58af0', '#a84cc4', '#7a2f9f', '#451560'], 12, 10, cx+4, edge=3)
    a.form(a.poly((cx-12, y+1), (cx+14, y+1), (cx+16, y+7), (cx-14, y+7)), GOLD)
    tx, ty = cx+41, y+3
    a.ink(a.box(tx-1, y-10, tx, ty-8))
    a.form(a.oval(tx, ty+6, 10, 11) | a.poly((tx-8, ty+3), (tx+2, ty-12), (tx+8, ty+3)), ['#ffd84e', '#f98d2b', '#dd5526', '#a02d22'], edge=3)
    a.flat(a.oval(tx, ty+9, 5, 6), GLOW[1]); a.flat(a.oval(tx, ty+11, 3, 3), GLOW[0])
    for x, h, r in ((126, 34, LILAC), (156, 26, LILAC), (141, 50, PURPLE)):
        c = a.poly((x-8, f), (x-9, f-h+11), (x, f-h), (x+9, f-h+11), (x+8, f))
        a.form(c, r, edge=3); a.flat(c & (a.X > x+2), r[2]); a.flat(c & (a.X < x-3) & (a.Y > f-h+10), r[0]); a.flat(c & (a.X == x+2), r[3])
    return a.done()


def bard():
    a = Kit(300, 236, 16); f = a.floor
    low = recolor(cut(shop('shop'), 10, 121, 236, 225), ['#fff3b0', '#fbd866', '#eeb23e', '#cf8a2c'], 10, 50, lambda X, Y: Y < 36, .08, .5)
    low = recolor(low, GREEN, 335, 12, lambda X, Y: Y < 36, .5, .3)
    a.stamp(low, 6, f-102)
    a.stamp(roof_red(GREEN, 104), 0, f-102-98)
    ox, oy = 6-10, f-102-121
    # A little stage in the left window.
    x0, y0, x1, y1 = ox+36, oy+157, ox+76, oy+193
    hole = a.box(x0, y0, x1, y1); a.ink(grow(hole, 1)); a.lit(hole, (0, 0))
    for s in (0, 1):
        for i in range(3):
            xa = x0+i*4 if s == 0 else x1-i*4-3
            a.form(a.box(xa, y0, xa+3, y1-i*10), RED, edge=0, lit=1); a.flat(a.box(xa+3, y0, xa+3, y1-i*10), RED[3])
    a.form(a.box(x0, y0, x1, y0+5), RED, edge=1)
    a.beam((x0+x1)/2, y0+17, (x0+x1)/2, y1, 3, IRON); a.form(a.oval((x0+x1)/2, y0+14, 4), IRON, edge=1)
    dx = ox+186                                           # drum in place of the bread
    a.form(a.box(dx-13, f-31, dx+13, f-3), RED, 'v', edge=3); a.form(a.oval(dx, f-31, 14, 5), CREAM); a.form(a.box(dx-14, f-7, dx+14, f-3), GOLD)
    a.form(a.box(dx-14, f-26, dx+14, f-23), GOLD)
    for i in range(4):
        a.flat(a.bar(dx-11+i*7, f-9, dx-8+i*7, f-21, 1) & a.box(dx-12, f-22, dx+12, f-8), CREAM[1])
    # Golden notes over the ridge.
    cx, y = 124, f-196
    note = a.box(cx-13, y-27, cx-10, y-3) | a.box(cx+9, y-31, cx+12, y-7) | a.poly((cx-13, y-28), (cx+12, y-34), (cx+12, y-26), (cx-13, y-20)) | a.oval(cx-16, y-2, 7, 5.5) | a.oval(cx+6, y-6, 7, 5.5)
    a.form(note, GOLD, edge=3)
    sx, sy = a.sign(ox+219, oy+126)                       # lute
    a.beam(sx+4, sy+12, sx+21, sy-9, 6, DOOR); a.beam(sx+18, sy-11, sx+24, sy-5, 5, DOOR)
    a.form(a.oval(sx-4, sy+20, 14, 13) | a.oval(sx+3, sy+11, 9), GOLD, edge=3)
    a.form(a.oval(sx-1, sy+15, 4), DOOR, edge=1); a.beam(sx-12, sy+23, sx-7, sy+28, 3, DOOR)
    for d in (-1, 1): a.flat(a.bar(sx-9+d, sy+25+d, sx+17+d, sy-6+d, 1), CREAM[0])
    return a.done()


def rogue():
    a = Kit(220, 280, 17); f = a.floor
    g = shop('forge')
    left = cut(g, 0, 0, 78, 112)
    dark = lambda p: recolor(p, '#b5795a #8c5138 #6b382c #43212a'.split(), 8, 38, None, .42, .25)
    top = dark(np.concatenate([left, left[:, ::-1][:, 1:]], 1))
    low = cut(g, 12, 112, 116, 216)
    mid = cut(shop('inn'), 22, 101, 114, 156)
    mid = recolor(mid, '#a8c08c #7f9468 #56694b #303f38'.split(), 60, 120, None, .3, .2)
    mid = dark(mid)
    ox = 8
    a.stamp(dark(low), ox+22, f-102)
    a.px[f-102:f-32, :ox+35] = 0
    a.form(a.box(ox+35, f-100, ox+44, f-30), '#b5795a #8c5138 #6b382c #43212a'.split(), 'v')
    a.stamp(mid, ox+29, f-102-46)
    # A sturdy right edge for the middle floor.
    a.form(a.box(ox+118, f-146, ox+124, f-102), '#b5795a #8c5138 #6b382c #43212a'.split(), 'v')
    a.form(a.box(ox+22, f-105, ox+129, f-97), '#b5795a #8c5138 #6b382c #43212a'.split(), 'h', edge=3)
    a.stamp(top, ox, f-102-46-104)
    cx, y = ox+77, f-102-46-104                           # eyes behind the attic window
    hole = a.box(cx-11, y+64, cx+11, y+88)
    a.flat(hole, '#2a1236')
    for d in (-6, 3):
        a.flat(a.box(cx+d, y+75, cx+d+3, y+77), GLOW[1]); a.flat(a.box(cx+d+1, y+76, cx+d+2, y+77), GLOW[0])
    sx, sy = a.sign(ox+122, f-146)                        # dagger
    a.form(a.box(sx-3, sy-6, sx+3, sy+3), RED, 'h'); a.form(a.box(sx-10, sy+4, sx+10, sy+8), GOLD, edge=3)
    b = a.poly((sx-4, sy+11), (sx+4, sy+11), (sx+4, sy+29), (sx, sy+38), (sx-4, sy+29))
    a.form(b, CREAM, edge=3); a.flat(b & (a.X > sx), '#b9aebf')
    c = cut(shop('shop'), 29, 195, 63, 225)               # crates
    a.stamp(dark(c.copy()), ox+131, f-28); a.stamp(dark(c.copy()), ox+162, f-28); a.stamp(dark(c.copy()), ox+146, f-57)
    return a.done()


def monk():
    a = Kit(290, 262, 18); f, cx = a.floor, 114
    red = '#f07a50 #cc4a34 #97302e #5c1a2a'.split(); jade = '#8fe0cf #45aaa2 #2c7c82 #174354'.split()
    lamp = cut(shop('chapel'), 67, 171, 84, 198)
    h, sat, v = hsv(lamp)
    lamp[(sat < .3) & (v > .75)] = 0

    def curl(top, y, inner, half, lift, th):
        edge = lambda t: (inner+(half-inner)*t, top+(y-top)*(1-(1-t)**1.9)-lift*max(0, t-.72)*3.6)
        r = [edge(k/14) for k in range(15)]
        m = a.poly((cx-inner, top), *[(cx+u, v) for u, v in r], (cx+half-5, y+5), (cx+half*.62, y+11), (cx-half*.62, y+11), (cx-half+5, y+5), *[(cx-u, v) for u, v in r[::-1]])
        a.tiles(m, jade, 17, th, cx, lambda v: np.clip(.45+(v-top)/(y-top)*.55, .4, 1.1), edge=3)
        rim = m & ~shift(m, 0, 2)
        a.flat(rim, jade[0])
        for s in (-1, 1):                                  # hip ridges and golden tips
            for k in range(14):
                (u, v), (u2, v2) = r[k], r[k+1]
                a.form(a.bar(cx+s*u, v+1, cx+s*u2, v2+1, 5), jade, edge=1)
            a.form(a.oval(cx+s*half, y-lift-2, 5), GOLD)
        a.form(a.box(cx-inner-6, top-7, cx+inner+6, top), GOLD, 'h', edge=3)

    a.stones(a.box(12, f-19, 216, f), sh=10, sw=24, edge=3)
    a.plaster(a.box(30, 148, 198, f-21))
    for x in (33, 69, 159, 195):
        a.beam(x, 148, x, f-21, 11, red)
        a.stones(a.box(x-8, f-30, x+8, f-19), sh=12, sw=30)
    a.beam(26, 162, 202, 162, 10, red)
    a.plaster(a.box(62, 80, 166, 106))
    for x in (64, 97, 131, 164):
        a.beam(x, 78, x, 106, 8, red)
    for x in (80.5, 114, 147.5):
        a.form(a.box(x-11, 84, x+11, 102), WOOD); a.ink(a.box(x-9, 86, x+9, 100)); a.lit(a.box(x-8, 87, x+8, 99), (3, 1))
    curl(106, 140, 56, 108, 13, 11)
    a.beam(60, 101, 168, 101, 7, red)
    curl(30, 68, 24, 80, 13, 12)
    a.form(a.oval(cx, 17, 8, 8), GOLD, edge=3); a.form(a.oval(cx, 7, 4, 5), GOLD, edge=3); a.flat(a.oval(cx-3, 14, 2), GOLD[0])
    b = f-19                                              # moon gate
    gate = a.oval(cx, b-32, 34) & (a.Y <= b)
    ring = grow(grow(grow(gate, 2), 2), 1) & (a.Y <= b)
    a.form(ring, WOOD, 'h', edge=3); a.ink(grow(gate, 1) & (a.Y <= b)); a.lit(gate, (7, 4))
    a.form(gate & (np.abs(a.X-cx) <= 3), WOOD, edge=1)
    for s in (-1, 1):
        a.form(a.oval(cx+s*9, b-30, 3), GOLD, edge=1)
        a.ink(a.box(cx+s*63-10, 173, cx+s*63+10, 211) & (a.X > 0)); a.lit(a.box(cx+s*63-8, 175, cx+s*63+8, 209), (1, 3))
        a.form((a.box(cx+s*63-11, 172, cx+s*63+11, 212)) & ~a.box(cx+s*63-9, 174, cx+s*63+9, 210), WOOD, edge=1)
        a.stamp(lamp, cx+s*100-8, 150)
    a.stones(a.box(cx-34, f-19, cx+34, f-10), sh=10, sw=18, edge=3); a.stones(a.box(cx-42, f-9, cx+42, f), sh=10, sw=20, edge=3)
    x = 254                                               # gong
    for s in (-1, 1):
        a.beam(x+s*24, f-76, x+s*24, f-3, 8, red); a.stones(a.box(x+s*24-7, f-8, x+s*24+7, f), sh=9, sw=30)
    a.beam(x-31, f-76, x+31, f-76, 9, red); a.beam(x-23, f-14, x+23, f-14, 5, red)
    for d in (-9, 9): a.ink(a.box(x+d-1, f-71, x+d+1, f-58))
    a.form(a.oval(x, f-43, 19), GOLD, edge=3); a.ink(a.oval(x, f-43, 15)); a.form(a.oval(x, f-43, 14), ['#ffe27a', '#efb23c', '#c97f28', '#8a4a1e'], edge=0); a.form(a.oval(x, f-43, 6), GOLD, edge=1)
    return a.done()


def flask(a, x, base, r, neck, ramp=ACID):
    y = base-r; glass = '#f4fff0 #cfe8d8 #93b8b4 #5a7a88'.split()
    a.form(a.oval(x, y, r+.4) | a.box(x-4, y-r-neck, x+4, y), glass, edge=3)
    a.form(a.oval(x, y, r-2) & (a.Y > y-r*.35), ramp, edge=0)
    a.flat(a.box(round(x-r*.55), round(y-r*.5), round(x-r*.55)+1, y), '#ffffff')
    for dx, dy in ((r*.3, r*.1), (0, r*.45), (-r*.35, r*.45)):
        a.flat(a.box(round(x+dx), round(y+dy), round(x+dx)+1, round(y+dy)+1), ramp[0])
    a.form(a.box(x-5, y-r-neck-5, x+5, y-r-neck-1), WOOD)


def alchemist():
    a = Kit(280, 262, 19); f = a.floor
    p = shop('forge')
    stack = lambda X, Y: ~((X > 193) & (X < 241) & (Y < 92))
    p = recolor(p, COPPER, 225, 300, lambda X, Y: (Y < 108) & stack(X, Y), .04, .22)
    fire = lambda X, Y: (X > 188) & (X < 232) & (Y > 150) & (Y < 184)
    p = recolor(p, ACID, 340, 60, fire, .5, .3)
    ox, oy = 2, f-214
    a.stamp(p, ox, oy)
    shelf = cut(shop('potions'), 32, 172, 80, 216)        # bottles where the tools hung
    a.form(a.box(ox+118, oy+130, ox+172, oy+176), WOOD, edge=2)
    a.stamp(shelf, ox+121, oy+131)
    # Goggles over the attic window.
    gx, gy = ox+77, oy+76
    a.form(a.box(gx-31, gy-3, gx+31, gy+3), DOOR, 'h')
    for s in (-1, 1):
        c = a.oval(gx+s*15, gy, 15)
        a.form(c, GOLD, edge=3); a.ink(a.oval(gx+s*15, gy, 11)); a.lit(a.oval(gx+s*15, gy, 10), (1, 1))
        a.flat(a.oval(gx+s*15-4, gy-4, 2), '#ffffff')
    a.form(a.box(gx-3, gy-3, gx+3, gy+3), GOLD, edge=1)
    x = ox+143                                            # the still replaces the anvil
    a.ink(a.box(ox+114, oy+177, ox+164, f-2))
    a.stones(a.box(x-20, f-16, x+8, f-1), CLAY, sh=8, sw=13)
    a.form(a.arch(x-6, f-1, 13, 11), ['#ffe46a', '#ffb02e', '#ee6b26', '#a02d22'], edge=1)
    a.form(a.oval(x-6, f-26, 14, 13) & (a.Y < f-17), COPPER); a.form(a.box(x-20, f-29, x+8, f-27), GOLD, edge=1)
    a.form(a.box(x-9, f-43, x+17, f-39) | a.box(x+13, f-43, x+17, f-24), COPPER)
    flask(a, x+15, f-1, 9, 4)
    for bx, by, r in ((ox+219, oy-7, 7), (ox+233, oy-22, 5), (ox+215, oy-29, 4), (ox+229, oy-38, 3)):   # green fumes
        a.form(a.oval(bx, by, r+.4), ACID, edge=2); a.flat(a.oval(bx-r*.35, by-r*.35, max(1, r*.3)), '#fbffe0')
    return a.done()


HOMES = [loen, ethan, lia, sword, mage, bard, rogue, monk, alchemist]

if __name__ == '__main__':
    pick = sys.argv[1:]
    for build in HOMES:
        if not pick or build.__name__ in pick:
            im = build()
            im.resize((im.width*2, im.height*2), 0).save(ART/f'home_{build.__name__}.webp', lossless=True, method=6)
            print(build.__name__, im.size, 'width', round(im.width/.95))
