"""village_side.py — v6.1 side-scrolling Ashfall (잿불골) + material maps for real-time lighting.

Outputs (world units = pixels, ember-night palette):
  assets/vside_far.png   1400x560  opaque: sky, moon, stars, mountain ranges (parallax .3)
  assets/vside_mid.png   1800x560  RGBA:   silhouette houses / trees with lit windows (parallax .6)
  assets/vside_main.png  2240x560  RGBA:   street, mine entrance (left end), shops, props (parallax 1)
  assets/vside_nrm.png   normal map (RGB)   assets/vside_mat.png  R roughness, G emissive, B water (255 puddle / y/2 mirror line)
  assets/vside_aoh.png   R ambient occlusion, G height, B metalness

Layout (x of each element) must match js/village.js (NPCS / OBJS).
Run: PYTHONPATH=<pillow> python3 tools/pixel_assets/village_side.py
"""
import math, random, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets')
WW, WH, BASE = 2240, 560, 398
R = random.Random(53)

def mix(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def jit(c, n=6): d = R.randint(-n, n); return tuple(max(0, min(255, v + d)) for v in c[:3])

# ---------------- palette ----------------
INK = (12, 9, 20)
SKY = [(10, 8, 24), (22, 14, 40), (44, 24, 58), (96, 42, 54)]
STONE = [(46, 40, 58), (68, 60, 80), (92, 84, 106), (128, 122, 156)]
PLAST = [(86, 66, 70), (116, 92, 90), (142, 116, 104), (172, 146, 128)]
WOOD = [(40, 24, 18), (66, 40, 24), (104, 64, 34), (150, 98, 50)]
SLATE = [(30, 28, 52), (46, 42, 76), (64, 60, 102), (104, 100, 150)]
TILE = [(64, 26, 34), (96, 38, 42), (132, 58, 52), (176, 92, 70)]
GLOW = [(150, 70, 30), (232, 132, 56), (255, 190, 104), (255, 232, 170)]
COB = [(34, 28, 40), (52, 46, 62), (72, 64, 82), (98, 90, 108)]
LEAF = [(70, 24, 22), (128, 44, 28), (190, 84, 38), (236, 140, 60)]
ROCK = [(30, 24, 36), (48, 40, 56), (70, 60, 78), (100, 90, 110)]

class Canvas:
    def __init__(s, w, h, bg=None):
        s.im = Image.new('RGBA', (w, h), bg + (255,) if bg else (0, 0, 0, 0)); s.p = s.im.load(); s.w, s.h = w, h
        s.mi = Image.new('L', (w, h), 0); s.mp = s.mi.load(); s.cm = 0   # material id per pixel
    def px(s, x, y, c, a=255):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h:
            if a >= 128 and s.cm: s.mp[x, y] = s.cm
            if a >= 255: s.p[x, y] = c[:3] + (255,)
            else:
                o = s.p[x, y]; t = a / 255
                s.p[x, y] = tuple(int(o[i] * (1 - t) + c[i] * t) for i in range(3)) + (max(o[3], a),)
    def rect(s, x, y, w, h, c, a=255):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)): s.px(xx, yy, c, a)
    def poly(s, pts, c):
        d = ImageDraw.Draw(s.im); d.polygon(pts, fill=c[:3] + (255,))
        if s.cm: ImageDraw.Draw(s.mi).polygon(pts, fill=s.cm)
    def ellipse(s, x0, y0, x1, y1, c):
        d = ImageDraw.Draw(s.im); d.ellipse([x0, y0, x1, y1], fill=c[:3] + (255,))
        if s.cm: ImageDraw.Draw(s.mi).ellipse([x0, y0, x1, y1], fill=s.cm)
    def line(s, x0, y0, x1, y1, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1):
            t = i / max(1, n); s.px(round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t), c)
    def glow(s, cx, cy, r, c, k=.5):
        for yy in range(int(cy - r), int(cy + r)):
            for xx in range(int(cx - r), int(cx + r)):
                d = math.hypot(xx - cx, yy - cy) / r
                if d < 1 and 0 <= xx < s.w and 0 <= yy < s.h and s.p[xx, yy][3]:
                    o = s.p[xx, yy]; t = (1 - d) ** 2 * k
                    s.p[xx, yy] = tuple(min(255, int(o[i] + c[i] * t)) for i in range(3)) + (o[3],)

# ---------------- materials ----------------
# id: (roughness, metal, base normal (x,y,z) in image space, y down)
STONE_M, PLAST_M, WOOD_M, ROOF_M, GLASS_M, STREET_M, WALK_M, ROCK_M, METAL_M, LEAF_M, WATER_M, CLOTH_M, FIRE_M, GRASS_M, DIRT_M, DARKGL_M, VOID_M, CRYSTAL_M, FOUNT_M = range(1, 20)
MAT = {
    STONE_M: (.85, 0, (0, 0, 1)), PLAST_M: (.9, 0, (0, 0, 1)), WOOD_M: (.7, 0, (0, 0, 1)), ROOF_M: (.55, 0, (0, -.55, .83)),
    GLASS_M: (.15, 0, (0, 0, 1)), STREET_M: (.3, 0, (0, -.72, .69)), WALK_M: (.6, 0, (0, -.9, .44)), ROCK_M: (.9, 0, (0, 0, 1)),
    METAL_M: (.3, 1, (0, 0, 1)), LEAF_M: (.8, 0, (0, 0, 1)), WATER_M: (.05, 0, (0, -.72, .69)), CLOTH_M: (.95, 0, (0, 0, 1)),
    FIRE_M: (1, 0, (0, 0, 1)), GRASS_M: (.8, 0, (0, -.3, .95)), DIRT_M: (.95, 0, (0, -.72, .69)), DARKGL_M: (.1, 0, (0, 0, 1)),
    VOID_M: (1, 0, (0, 0, 1)), CRYSTAL_M: (.2, 0, (0, 0, 1)), FOUNT_M: (.05, 0, (0, -.6, .8)),
}
EMISSIVE = {GLASS_M: 1.0, FIRE_M: 1.4, CRYSTAL_M: .7}
PUDDLES = [(470, 446, 34, 7), (812, 470, 46, 8), (1130, 438, 28, 6), (1404, 488, 52, 9), (1660, 452, 38, 7), (1985, 476, 44, 8), (262, 462, 30, 6), (2150, 440, 22, 5)]
FOUNT_LINE = 374

# ---------------- building blocks ----------------
def stone_wall(C, x, y, w, h, P=STONE):
    C.cm = STONE_M
    C.rect(x, y, w, h, P[1])
    row = 0
    for yy in range(y, y + h, 7):
        off = (row % 2) * 6; row += 1
        for xx in range(x - off, x + w, 12):
            bw = R.randint(9, 12)
            col = jit(P[1] if R.random() < .7 else P[2], 5)
            C.rect(max(x, xx + 1), yy + 1, min(bw - 1, x + w - max(x, xx + 1)), min(6, y + h - yy - 1), col)
            C.rect(max(x, xx + 1), yy + 1, min(bw - 1, x + w - max(x, xx + 1)), 1, mix(col, P[3], .35))
    for xx in range(x, x + w): C.px(xx, y + h - 1, P[0])
    C.rect(x, y, 2, h, mix(P[2], P[3], .5), 140)   # moon rim on the left edge
    C.rect(x + w - 3, y, 3, h, P[0], 160)

def plaster_wall(C, x, y, w, h, P=PLAST):
    C.cm = PLAST_M
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            C.px(xx, yy, jit(mix(P[1], P[0], (yy - y) / h * .4), 4))
    # timber frame
    C.cm = WOOD_M
    for xx in range(x, x + w, 34): C.rect(xx, y, 4, h, WOOD[1]); C.rect(xx, y, 1, h, WOOD[2])
    C.rect(x + w - 4, y, 4, h, WOOD[1])
    C.rect(x, y, w, 4, WOOD[1]); C.rect(x, y + h // 2, w, 3, WOOD[1]); C.rect(x, y, w, 1, WOOD[2])
    for xx in range(x, x + w - 34, 34):
        C.line(xx + 4, y + h // 2, xx + 33, y + 4, WOOD[1]); C.line(xx + 5, y + h // 2, xx + 34, y + 4, WOOD[0])

def window(C, x, y, w, h, lit=True, arch=False):
    C.cm = WOOD_M
    C.rect(x - 2, y - 2, w + 4, h + 4, WOOD[0])
    C.cm = GLASS_M if lit else DARKGL_M
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if arch and yy < y + w // 2 and math.hypot(xx - (x + w / 2 - .5), yy - (y + w / 2)) > w / 2: continue
            t = (yy - y) / h
            C.px(xx, yy, mix(GLOW[3], GLOW[1], t) if lit else mix((40, 44, 70), (24, 22, 40), t))
    C.cm = WOOD_M
    C.rect(x + w // 2, y, 1, h, WOOD[0]); C.rect(x, y + h // 2, w, 1, WOOD[0])
    C.rect(x - 3, y + h + 2, w + 6, 2, WOOD[2])  # sill
    if lit: C.glow(x + w / 2, y + h / 2, max(w, h) * 1.4, (255, 150, 60), .1)

def door(C, x, y, w, h, P=WOOD):
    C.cm = WOOD_M
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if yy < y + w // 2 and math.hypot(xx - (x + w / 2 - .5), yy - (y + w / 2)) > w / 2: continue
            C.px(xx, yy, P[1] if (xx - x) % 6 else P[0])
    C.cm = METAL_M; C.px(x + w - 5, y + h * .6, GLOW[2]); C.px(x + w - 5, y + h * .6 + 1, GLOW[1])
    C.cm = STONE_M; C.rect(x - 3, y + h, w + 6, 3, STONE[2])

def roof(C, x0, x1, yb, peak, P=SLATE, over=10):
    """gabled roof seen from the front: a trapezoid band of shingles"""
    C.cm = ROOF_M
    xl, xr = x0 - over, x1 + over
    for yy in range(peak, yb):
        t = (yy - peak) / max(1, yb - peak)
        a = int(xl + (1 - t) * 26); b = int(xr - (1 - t) * 26)
        row = (yy - peak) // 5
        for xx in range(a, b):
            sh = ((xx + (row % 2) * 5) % 10 == 0) or (yy - peak) % 5 == 0
            c = P[0] if sh else jit(P[1] if (xx // 10 + row) % 3 else P[2], 4)
            C.px(xx, yy, c)
    C.rect(int(xl + 26), peak, int(xr - xl - 52), 2, P[3])       # ridge highlight
    for yy in range(peak, yb): C.px(int(xl + (1 - (yy - peak) / (yb - peak)) * 26), yy, P[3])
    C.rect(int(xl), yb, int(xr - xl), 3, P[0])

def chimney(C, x, y, h):
    stone_wall(C, x, y, 14, h); C.rect(x - 2, y - 3, 18, 3, STONE[0])

def lamp_post(C, x, base):
    C.cm = METAL_M
    C.rect(x - 1, base - 58, 3, 58, (34, 30, 44)); C.rect(x - 4, base - 3, 9, 3, (34, 30, 44)); C.rect(x - 1, base - 58, 1, 58, (90, 86, 110))
    C.rect(x - 5, base - 70, 11, 12, (34, 30, 44))
    C.cm = FIRE_M; C.rect(x - 3, base - 68, 7, 8, GLOW[2]); C.rect(x - 2, base - 67, 5, 5, GLOW[3])
    C.cm = METAL_M; C.rect(x - 6, base - 72, 13, 2, (34, 30, 44))

def tree(C, x, base, h=110, P=LEAF):
    C.cm = WOOD_M
    C.rect(x - 4, base - h * .45, 9, h * .45, WOOD[0]); C.rect(x - 4, base - h * .45, 3, h * .45, WOOD[1])
    C.cm = LEAF_M
    for i in range(70):
        a = R.random() * math.tau; r = R.random() ** .6 * h * .36
        cx, cy = x + math.cos(a) * r * 1.1, base - h * .62 + math.sin(a) * r * .8
        rr = R.randint(6, 11)
        col = P[R.choice([0, 1, 1, 2, 2, 3])] if cy > base - h * .7 else P[R.choice([1, 2, 3, 3])]
        C.ellipse(cx - rr, cy - rr * .8, cx + rr, cy + rr * .8, col)

def sign_board(C, x, y, w, h):
    C.cm = WOOD_M
    C.rect(x, y, w, h, WOOD[1]); C.rect(x, y, w, 1, WOOD[3]); C.rect(x, y + h - 1, w, 1, WOOD[0])
    for xx in range(x + 3, x + w - 3, 5): C.rect(xx, y + 3, 1, h - 6, WOOD[0])

# ---------------- far layer ----------------
def far():
    C = Canvas(1400, WH, SKY[0])
    for y in range(WH):
        t = y / WH
        c = mix(SKY[0], SKY[1], min(1, t / .35)) if t < .35 else mix(SKY[1], SKY[2], min(1, (t - .35) / .3)) if t < .65 else mix(SKY[2], SKY[3], (t - .65) / .35)
        for x in range(1400): C.p[x, y] = c + (255,)
    for i in range(260):
        x, y = R.randrange(1400), R.randrange(300); b = R.choice([90, 130, 180, 240])
        C.px(x, y, (b, b, min(255, b + 30)))
        if b > 200: C.px(x + 1, y, (b // 2,) * 3); C.px(x - 1, y, (b // 2,) * 3)
    # moon
    mx, my = 980, 88
    for yy in range(my - 70, my + 70):
        for xx in range(mx - 70, mx + 70):
            d = math.hypot(xx - mx, yy - my)
            if d < 70: C.px(xx, yy, (255, 220, 170), int(40 * (1 - d / 70) ** 2))
    for yy in range(my - 22, my + 23):
        for xx in range(mx - 22, mx + 23):
            d = math.hypot(xx - mx, yy - my)
            if d < 22:
                cr = math.hypot(xx - mx - 8, yy - my + 5) < 6 or math.hypot(xx - mx + 6, yy - my - 8) < 4
                C.px(xx, yy, (226, 214, 196) if cr else (250, 238, 214))
    # mountain ranges
    def ridge(ybase, amp, col, seed, rough):
        rr = random.Random(seed); hs = []
        ph = [rr.random() * 9 for _ in range(4)]
        for x in range(1400):
            h = sum(math.sin(x / f + ph[i]) * amp / (i + 1) for i, f in enumerate([170, 77, 31, 13]))
            hs.append(int(ybase - h - rr.random() * rough))
        for x in range(1400):
            for y in range(hs[x], WH): C.p[x, y] = col + (255,)
            C.px(x, hs[x], mix(col, (150, 110, 140), .35))
    ridge(300, 60, (40, 28, 56), 1, 1)
    ridge(345, 40, (30, 22, 44), 2, 1)
    # ember haze at horizon
    for y in range(320, WH):
        for x in range(1400):
            o = C.p[x, y]; t = (y - 320) / 240 * .25
            C.p[x, y] = tuple(min(255, int(o[i] + (120, 46, 30)[i] * t)) for i in range(3)) + (255,)
    C.im.save(os.path.join(OUT, 'vside_far.png'))

# ---------------- mid layer (silhouettes) ----------------
def mid():
    C = Canvas(1800, WH); S = (24, 17, 34); S2 = (30, 22, 42)
    x = 0
    while x < 1800:
        kind = R.random()
        if kind < .3:
            h = R.randint(70, 120)
            for i in range(40):
                a = R.random() * math.tau; r = R.random() ** .6 * h * .4
                rr = R.randint(8, 14); cx, cy = x + 30 + math.cos(a) * r, 380 - h * .6 + math.sin(a) * r * .8
                C.ellipse(cx - rr, cy - rr, cx + rr, cy + rr, S2)
            C.rect(x + 27, 380 - h * .3, 6, h * .3 + 40, S2); x += 60
        else:
            w = R.randint(70, 120); h = R.randint(60, 110); top = 385 - h
            C.rect(x, top, w, h + 60, S)
            C.poly([(x - 8, top), (x + w // 2, top - R.randint(30, 50)), (x + w + 8, top)], S)
            if R.random() < .5: C.rect(x + w - 24, top - 40, 10, 30, S)
            for wy in range(top + 14, 380, 24):
                for wx in range(x + 10, x + w - 14, 22):
                    if R.random() < .35:
                        C.rect(wx, wy, 6, 8, (230, 140, 62)); C.rect(wx + 1, wy + 1, 4, 3, (255, 196, 110))
            x += w + R.randint(6, 30)
    for xx in range(1800):
        for yy in range(380, WH): C.px(xx, yy, S)
    C.im.save(os.path.join(OUT, 'vside_mid.png'))

# ---------------- main layer ----------------
def main():
    C = Canvas(WW, WH)
    # --- street: sidewalk + cobbles
    C.cm = STREET_M
    for y in range(BASE - 4, WH):
        for x in range(WW): C.px(x, y, COB[0])
    C.cm = WALK_M
    C.rect(0, BASE - 4, WW, 6, STONE[1]); C.rect(0, BASE - 4, WW, 1, STONE[3]); C.rect(0, BASE + 1, WW, 1, STONE[0])
    C.cm = STREET_M
    for row, y in enumerate(range(BASE + 3, WH, 9)):
        dark = (y - BASE) / (WH - BASE)
        for x in range(-(row % 2) * 8, WW, 16):
            w = R.randint(12, 15); c = jit(mix(COB[2] if R.random() < .6 else COB[1], COB[0], dark * .8), 5)
            C.rect(x + 1, y + 1, w - 1, 7, c); C.rect(x + 2, y + 1, w - 3, 1, mix(c, COB[3], .5))
    # --- left end: mine entrance carved into a cliff
    cliff = []
    C.cm = ROCK_M
    for x in range(0, 330):
        top = int(110 + (x / 330) ** 2.2 * 250 + math.sin(x / 13) * 8 + R.random() * 4)
        cliff.append(top)
        for y in range(top, BASE):
            t = (y - top) / max(1, BASE - top); n = (x * 7 + y * 13) % 23
            c = ROCK[2] if n < 3 else ROCK[1] if n < 15 else ROCK[0]
            C.px(x, y, mix(c, ROCK[0], t * .4))
        C.px(x, top, ROCK[3]); C.px(x, top + 1, ROCK[2])
    for i in range(40):  # rock strata cracks
        x = R.randrange(0, 300); y = R.randrange(cliff[min(299, x)] + 6, BASE - 6)
        C.line(x, y, x + R.randint(8, 22), y + R.randint(-3, 3), ROCK[0])
    # cave mouth
    C.cm = VOID_M
    mx0, mx1, mtop = 120, 226, 286
    for y in range(mtop, BASE):
        for x in range(mx0, mx1):
            cx = (mx0 + mx1) / 2; rx = (mx1 - mx0) / 2
            if y < mtop + rx * .7 and ((x - cx) / rx) ** 2 + ((y - mtop - rx * .7) / (rx * .7)) ** 2 > 1: continue
            depth = 1 - min(1, abs(x - cx) / rx * .6 + (y - mtop) / 200)
            C.px(x, y, mix((22, 14, 24), (4, 2, 8), depth))
    # rails disappearing inside
    C.cm = METAL_M
    for i, y in enumerate(range(BASE - 1, BASE - 26, -3)):
        w = 60 - i * 5; C.rect(173 - w // 2, y, w, 1, WOOD[1])
    C.line(150, BASE, 166, BASE - 26, (120, 110, 130)); C.line(196, BASE, 180, BASE - 26, (120, 110, 130))
    # timber frame
    C.cm = WOOD_M
    for px_ in (112, 226): C.rect(px_, mtop + 10, 10, BASE - mtop - 10, WOOD[1]); C.rect(px_, mtop + 10, 3, BASE - mtop - 10, WOOD[2]); C.rect(px_ + 8, mtop + 10, 2, BASE - mtop - 10, WOOD[0])
    C.rect(104, mtop + 2, 132, 11, WOOD[1]); C.rect(104, mtop + 2, 132, 2, WOOD[3]); C.rect(104, mtop + 12, 132, 1, WOOD[0])
    sign_board(C, 140, mtop - 22, 66, 20)
    # torches
    for tx in (98, 246):
        C.cm = WOOD_M; C.rect(tx - 1, mtop + 30, 3, 22, WOOD[0]); C.rect(tx - 3, mtop + 28, 7, 3, INK)
        C.cm = FIRE_M; C.ellipse(tx - 4, mtop + 16, tx + 4, mtop + 28, GLOW[1]); C.ellipse(tx - 2, mtop + 19, tx + 2, mtop + 27, GLOW[3])
    # mine cart + ore
    C.cm = WOOD_M
    C.rect(262, BASE - 24, 40, 18, WOOD[1]); C.rect(262, BASE - 24, 40, 2, WOOD[3]); C.rect(262, BASE - 9, 40, 3, INK)
    C.cm = CRYSTAL_M
    for i in range(9): C.ellipse(264 + i * 4, BASE - 31 + (i % 2) * 2, 271 + i * 4, BASE - 23, (90, 80, 104) if i % 3 else (150, 110, 200))
    C.cm = METAL_M
    for wx in (270, 294): C.ellipse(wx - 5, BASE - 10, wx + 5, BASE, INK); C.px(wx, BASE - 5, STONE[3])
    # --- forge (Bran) 340..560
    plaster_wall(C, 340, 268, 220, BASE - 268, PLAST)
    roof(C, 340, 560, 268, 212, SLATE)
    chimney(C, 520, 176, 60)
    C.cm = VOID_M; C.rect(352, 330, 96, BASE - 330, (20, 12, 14))                  # open workshop bay
    C.cm = FIRE_M
    for y in range(352, BASE - 6):
        for x in range(372, 420):
            d = math.hypot(x - 396, y - (BASE - 10)) / 40
            if d < 1: C.px(x, y, mix(GLOW[3], GLOW[0], d))
    C.cm = STONE_M; C.rect(366, BASE - 12, 60, 10, STONE[1]); C.rect(366, BASE - 12, 60, 1, STONE[3])
    C.cm = WOOD_M; C.rect(345, 322, 108, 8, WOOD[1]); C.rect(345, 322, 108, 2, WOOD[3])  # awning beam
    window(C, 486, 300, 22, 26); door(C, 470, 350, 28, BASE - 350)
    C.cm = METAL_M; C.rect(376, BASE - 20, 22, 6, (52, 52, 66)); C.rect(382, BASE - 14, 10, 12, (40, 40, 52)); C.rect(376, BASE - 20, 22, 1, (150, 150, 170))  # anvil
    sign_board(C, 412, 240, 70, 18)
    # --- tree
    tree(C, 592, BASE - 2, 120)
    # --- inn (Mira) 620..860
    stone_wall(C, 620, 320, 240, BASE - 320)
    plaster_wall(C, 614, 240, 252, 80)
    roof(C, 614, 866, 240, 178, TILE)
    chimney(C, 640, 150, 50)
    for wx in (640, 690, 790, 830): window(C, wx, 258, 18, 26)
    for wx in (640, 800): window(C, wx, 334, 26, 32)
    door(C, 724, 336, 32, BASE - 336)
    C.cm = WOOD_M; C.rect(712, 326, 56, 6, WOOD[1])
    C.cm = METAL_M; C.rect(860, 270, 26, 2, INK); C.line(866, 272, 866, 278, INK); C.line(880, 272, 880, 278, INK)
    sign_board(C, 860, 278, 26, 18); C.cm = FIRE_M; C.ellipse(867, 282, 879, 292, GLOW[2])
    # --- lamp
    lamp_post(C, 896, BASE - 2)
    # --- town hall (Ethan) 920..1200 with clock tower
    stone_wall(C, 920, 260, 280, BASE - 260)
    roof(C, 920, 1200, 260, 214, SLATE)
    stone_wall(C, 1024, 150, 72, 110)
    C.cm = ROOF_M; C.poly([(1016, 150), (1060, 92), (1104, 150)], SLATE[1]); C.line(1016, 150, 1060, 92, SLATE[3]); C.rect(1059, 80, 2, 14, INK)
    C.cm = GLASS_M; C.ellipse(1042, 162, 1078, 198, (236, 222, 190)); C.ellipse(1045, 165, 1075, 195, (250, 240, 214))
    C.line(1060, 180, 1060, 168, INK); C.line(1060, 180, 1069, 184, INK)
    window(C, 1050, 214, 20, 30, arch=True)
    for wx in (944, 984, 1120, 1160): window(C, wx, 288, 20, 34, arch=True)
    door(C, 1040, 320, 40, BASE - 320)
    C.cm = STONE_M; C.rect(1030, 312, 60, 6, STONE[2])
    C.cm = CLOTH_M
    for bx in (1004, 1106):  # banners
        C.rect(bx, 280, 14, 40, (110, 30, 40)); C.rect(bx, 280, 14, 2, GLOW[2]); C.poly([(bx, 320), (bx + 7, 326), (bx + 14, 320)], (110, 30, 40))
        C.rect(bx + 5, 294, 4, 4, GLOW[2])
    # notice board (left of hall) + well (right)
    C.cm = WOOD_M; C.rect(944, BASE - 44, 3, 42, WOOD[0]); C.rect(976, BASE - 44, 3, 42, WOOD[0]); sign_board(C, 938, BASE - 54, 46, 26)
    C.cm = PLAST_M
    for i, (px_, py_) in enumerate([(942, BASE - 50), (958, BASE - 48), (968, BASE - 51)]): C.rect(px_, py_, 9, 11, (220, 206, 176) if i != 1 else (196, 170, 140))
    stone_wall(C, 1232, BASE - 26, 40, 24); C.cm = WOOD_M; C.rect(1234, BASE - 56, 3, 30, WOOD[1]); C.rect(1267, BASE - 56, 3, 30, WOOD[1])
    C.cm = ROOF_M; C.poly([(1226, BASE - 54), (1252, BASE - 70), (1278, BASE - 54)], TILE[1]); C.cm = WOOD_M; C.rect(1250, BASE - 50, 4, 12, WOOD[0])
    # --- plaza fountain 1360
    fx = 1360
    stone_wall(C, fx - 46, BASE - 22, 92, 20)
    C.rect(fx - 48, BASE - 24, 96, 3, STONE[3])
    C.cm = FOUNT_M
    for y in range(BASE - 24, BASE - 18):
        for x in range(fx - 42, fx + 42): C.px(x, y, (60, 170, 170) if (x + y) % 5 else (150, 230, 220))
    stone_wall(C, fx - 6, BASE - 60, 12, 38); stone_wall(C, fx - 22, BASE - 50, 44, 6)
    C.cm = FOUNT_M
    for i in range(14):
        a = i / 13; C.px(fx - 20 + a * 40, BASE - 48 - math.sin(a * math.pi) * 18, (170, 240, 230))
        C.px(fx - 14 + a * 28, BASE - 62 - math.sin(a * math.pi) * 10, (200, 250, 240))
    # --- tree
    tree(C, 1462, BASE - 2, 130)
    # --- rune library (Lia) 1500..1720
    stone_wall(C, 1500, 250, 220, BASE - 250, [(40, 40, 66), (58, 60, 92), (80, 84, 120), (130, 140, 190)])
    roof(C, 1500, 1720, 250, 190, [(26, 30, 56), (38, 46, 84), (56, 68, 116), (110, 140, 200)])
    C.cm = STONE_M; C.ellipse(1592, 200, 1628, 236, (30, 36, 70)); C.cm = GLASS_M; C.ellipse(1596, 204, 1624, 232, (120, 230, 220))
    for a in range(0, 360, 45): C.line(1610, 218, 1610 + math.cos(math.radians(a)) * 13, 218 + math.sin(math.radians(a)) * 13, (30, 60, 90))
    for wx in (1520, 1560, 1648, 1688):
        window(C, wx, 282, 16, 40, arch=True)
        for y in range(282, 322):
            for x in range(wx, wx + 16): o = C.p[x, y]; C.p[x, y] = (int(o[0] * .45), int(o[1] * .85), min(255, int(o[2] * 1.1 + 40)), 255)
    door(C, 1594, 330, 32, BASE - 330, [(30, 30, 52), (52, 54, 88), (80, 84, 126), (120, 130, 180)])
    # altar / rune stone
    C.cm = ROCK_M; C.poly([(1752, BASE - 2), (1756, BASE - 46), (1768, BASE - 52), (1776, BASE - 2)], ROCK[1])
    C.line(1756, BASE - 46, 1768, BASE - 52, ROCK[3])
    C.cm = CRYSTAL_M
    for y in (BASE - 40, BASE - 30, BASE - 20): C.rect(1760, y, 10, 2, (120, 230, 220))
    # --- merchant tent (Mu) 1800..2000
    C.cm = CLOTH_M
    for x in range(1800, 2000):
        t = (x - 1800) / 200; top = int(286 - math.sin(t * math.pi) * 30)
        for y in range(top, BASE - 4):
            stripe = ((x - 1800) // 20) % 2
            c = (70, 40, 96) if stripe else (40, 26, 60)
            C.px(x, y, mix(c, (18, 12, 28), (y - top) / (BASE - top) * .5))
        C.px(x, top, (150, 110, 200))
    C.cm = VOID_M
    for y in range(330, BASE - 4):
        for x in range(1860, 1940): C.px(x, y, mix((60, 30, 70), (20, 10, 28), (y - 330) / 70))
    C.cm = WOOD_M; C.rect(1856, 326, 88, 6, WOOD[1]); C.rect(1856, 326, 88, 1, WOOD[3])
    C.cm = CRYSTAL_M
    for i, bx in enumerate(range(1866, 1934, 14)):  # wares
        C.ellipse(bx, 340, bx + 8, 350, [(200, 80, 80), (90, 200, 160), (220, 180, 80), (160, 120, 230), (240, 140, 60)][i % 5])
    C.cm = WOOD_M; C.rect(1850, BASE - 30, 100, 26, WOOD[1]); C.rect(1850, BASE - 30, 100, 2, WOOD[3])
    for lx in (1820, 1980): C.cm = METAL_M; C.rect(lx, 282, 1, 22, INK); C.cm = FIRE_M; C.ellipse(lx - 5, 302, lx + 5, 314, (170, 110, 230)); C.ellipse(lx - 2, 305, lx + 2, 311, (230, 200, 255))
    # chest
    C.cm = WOOD_M
    C.rect(2020, BASE - 20, 26, 18, WOOD[1]); C.rect(2020, BASE - 24, 26, 6, WOOD[2]); C.rect(2020, BASE - 24, 26, 1, WOOD[3])
    C.rect(2031, BASE - 18, 4, 5, GLOW[2]); C.rect(2020, BASE - 12, 26, 1, WOOD[0])
    # signpost pointing left
    C.cm = WOOD_M
    C.rect(2108, BASE - 52, 4, 50, WOOD[0])
    C.poly([(2086, BASE - 52), (2096, BASE - 60), (2128, BASE - 60), (2128, BASE - 44), (2096, BASE - 44)], WOOD[2])
    C.line(2096, BASE - 60, 2128, BASE - 60, WOOD[3])
    # --- right end: fence + dense trees
    tree(C, 2170, BASE - 2, 140); tree(C, 2228, BASE - 2, 160)
    C.cm = WOOD_M
    for x in range(2140, WW, 12): C.rect(x, BASE - 26, 4, 24, WOOD[1]); C.rect(x, BASE - 26, 1, 24, WOOD[3])
    C.rect(2140, BASE - 20, WW - 2140, 3, WOOD[1])
    # --- lamps between buildings
    for lx in (322, 1220, 1740, 2070): lamp_post(C, lx, BASE - 2)
    decorate(C)
    C.im.save(os.path.join(OUT, 'vside_main.png'))
    maps(C)

# ---------------- decoration pass: ground blending, grass, props, puddles ----------------
GRASS = [(26, 52, 34), (38, 76, 42), (60, 108, 52), (96, 140, 64)]
DIRT = [(44, 32, 28), (62, 46, 36), (84, 64, 48)]
def tuft(C, x, base, h=6, dense=5):
    C.cm = GRASS_M
    for i in range(dense):
        bx = x + R.randint(-3, 3); bh = R.randint(max(2, h - 3), h); lean = R.choice([-1, 0, 0, 1])
        for k in range(bh):
            t = k / max(1, bh - 1)
            C.px(bx + round(lean * t * 1.5), base - k, GRASS[min(3, 1 + int(t * 2.5))] if k else GRASS[0])
    if R.random() < .35:
        C.cm = LEAF_M; C.px(x + R.randint(-2, 2), base - h - R.randint(0, 1), R.choice([(236, 200, 90), (220, 120, 150), (230, 230, 240), (160, 150, 240)]))

def barrel(C, x, base):
    C.cm = WOOD_M
    for y in range(base - 22, base):
        bulge = int(2 * math.sin((y - base + 22) / 22 * math.pi))
        for xx in range(x - 8 - bulge, x + 9 + bulge):
            t = (xx - (x - 8 - bulge)) / (17 + 2 * bulge)
            C.px(xx, y, WOOD[3] if t < .25 else WOOD[2] if t < .6 else WOOD[1])
    C.cm = METAL_M
    for y in (base - 19, base - 6): C.rect(x - 9, y, 19, 2, (60, 58, 72)); C.rect(x - 9, y, 19, 1, (120, 118, 140))
    C.cm = WOOD_M; C.ellipse(x - 8, base - 25, x + 8, base - 20, WOOD[1])

def crate(C, x, base, w=20, h=18):
    C.cm = WOOD_M
    C.rect(x, base - h, w, h, WOOD[2]); C.rect(x, base - h, w, 2, WOOD[3]); C.rect(x, base - 2, w, 2, WOOD[0])
    C.rect(x, base - h, 2, h, WOOD[1]); C.rect(x + w - 2, base - h, 2, h, WOOD[0])
    C.line(x + 2, base - 3, x + w - 3, base - h + 2, WOOD[1])

def pot_plant(C, x, base):
    C.cm = DIRT_M; C.poly([(x - 6, base - 10), (x + 6, base - 10), (x + 4, base), (x - 4, base)], (140, 70, 48)); C.rect(x - 7, base - 12, 14, 3, (170, 92, 60))
    C.cm = LEAF_M
    for i in range(10):
        ex, ey = x - 7 + R.randint(0, 9), base - 24 + R.randint(0, 8); C.ellipse(ex, ey, ex + R.randint(3, 6), ey + R.randint(3, 5), R.choice(GRASS[1:]))
    for i in range(3): C.px(x + R.randint(-5, 5), base - 22 + R.randint(0, 6), (240, 120, 140))

def flower_box(C, x, y, w):
    C.cm = WOOD_M; C.rect(x, y, w, 6, WOOD[1]); C.rect(x, y, w, 1, WOOD[3])
    C.cm = LEAF_M
    for xx in range(x + 1, x + w - 1, 2):
        C.px(xx, y - 1, GRASS[2]); C.px(xx, y - 2, GRASS[1 + (xx % 3 == 0)])
        if R.random() < .4: C.px(xx, y - 3, R.choice([(240, 120, 140), (250, 220, 110), (240, 240, 250)]))

def bench(C, x, base):
    C.cm = WOOD_M; C.rect(x, base - 12, 44, 4, WOOD[2]); C.rect(x, base - 12, 44, 1, WOOD[3]); C.rect(x + 1, base - 22, 42, 3, WOOD[2])
    C.cm = METAL_M
    for lx in (x + 3, x + 38): C.rect(lx, base - 22, 3, 22, (40, 38, 50))

def hay(C, x, base):
    C.cm = CLOTH_M
    for i in range(160):
        a = R.random() * math.pi; r = R.random() ** .5 * 18
        C.px(x + math.cos(a) * r * 1.4, base - math.sin(a) * r, R.choice([(196, 160, 70), (170, 134, 56), (220, 190, 96)]))

def firewood(C, x, base):
    C.cm = WOOD_M
    for row in range(3):
        for i in range(4 - row):
            cx = x + i * 9 + row * 4 + 4; cy = base - 4 - row * 8
            C.ellipse(cx - 4, cy - 4, cx + 4, cy + 4, WOOD[1]); C.ellipse(cx - 2, cy - 2, cx + 2, cy + 2, (170, 120, 70))

def vines(C, x0, x1, ytop, ybot):
    C.cm = LEAF_M
    for vx in range(x0, x1, 7):
        y = ybot; x = vx
        while y > ytop + R.randint(0, 40):
            C.px(x, y, GRASS[1]); x += R.choice([-1, 0, 0, 1]); y -= 1
            if R.random() < .25: C.px(x + R.choice([-1, 1]), y, GRASS[2])

def decorate(C):
    # 1) ground blending: wall-base soil strip with dithered edges + moss creeping onto the sidewalk
    for x in range(330, 2140):
        m = C.mp[x, BASE - 6]
        if m in (STONE_M, PLAST_M, WOOD_M, CLOTH_M):
            for y in range(BASE - 6, BASE - 1):
                if R.random() < .55 - (y - (BASE - 6)) * .08: C.cm = DIRT_M; C.px(x, y, jit(DIRT[1], 6))
    for x in range(0, WW):
        if R.random() < .3: C.cm = GRASS_M; C.px(x, BASE - 4, jit(GRASS[1], 6))      # moss on curb
        if R.random() < .12: C.cm = GRASS_M; C.px(x, BASE + 2, jit(GRASS[0], 6))
    # gutter shadow line between sidewalk and street
    for x in range(WW):
        for y in (BASE + 2, BASE + 3):
            o = C.p[x, y]; C.p[x, y] = (int(o[0] * .7), int(o[1] * .7), int(o[2] * .75), 255)
    # dithered dirt / mud patches blended into the cobbles
    for cx, cy, rx, ry in [(150, 430, 70, 18), (600, 500, 60, 14), (1000, 520, 80, 16), (1520, 420, 50, 10), (1860, 520, 70, 14), (2100, 500, 60, 14)]:
        for y in range(cy - ry, cy + ry):
            for x in range(cx - rx, cx + rx):
                d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
                if d < 1 and R.random() < (1 - d) * 1.2 and C.mp[x, y] == STREET_M:
                    C.cm = DIRT_M; o = C.p[x, y]; C.px(x, y, mix(o, DIRT[R.randint(0, 2)], .65))
    # weeds between cobbles + fallen autumn leaves
    for i in range(900):
        x, y = R.randrange(WW), R.randrange(BASE + 6, WH)
        if C.mp[x, y] == STREET_M and sum(C.p[x, y][:3]) < 150:
            C.cm = GRASS_M; C.px(x, y, jit(GRASS[1], 8)); C.px(x, y - 1, jit(GRASS[2], 8))
    for i in range(420):
        x, y = R.randrange(WW), R.randrange(BASE - 2, WH)
        if C.mp[x, y] in (STREET_M, WALK_M, DIRT_M):
            C.cm = LEAF_M; c = R.choice(LEAF[1:]); C.px(x, y, c); C.px(x + 1, y, mix(c, (0, 0, 0), .3))
    # 2) grass tufts along wall bases, between buildings, around trees and the cliff foot
    for x in range(4, WW - 4, 3):
        m = C.mp[x, BASE - 8]
        p_ = .5 if m in (ROCK_M, LEAF_M, 0, GRASS_M) else .22 if m in (STONE_M, PLAST_M, WOOD_M) else .08
        if m == VOID_M: p_ = 0
        if R.random() < p_: tuft(C, x, BASE - 4, R.randint(4, 9))
    # 3) props & dressing
    barrel(C, 600, BASE - 3); barrel(C, 616, BASE - 3); firewood(C, 870, BASE - 3)
    crate(C, 288, BASE - 3)
    crate(C, 1780, BASE - 3); crate(C, 1790, BASE - 21, 16, 14)
    hay(C, 440 + 90, BASE - 2); pot_plant(C, 712, BASE - 3); pot_plant(C, 770, BASE - 3)
    pot_plant(C, 1030, BASE - 3); pot_plant(C, 1090, BASE - 3); pot_plant(C, 1586, BASE - 3); pot_plant(C, 1634, BASE - 3)
    flower_box(C, 637, 369, 32); flower_box(C, 797, 369, 32); flower_box(C, 941, 325, 26); flower_box(C, 1157, 325, 26)
    bench(C, 1296, BASE - 2); vines(C, 622, 700, 250, BASE - 6); vines(C, 1700, 1718, 260, BASE - 6)
    # foreground tall grass (gets tilt-shift blur at the bottom of the frame)
    for x in range(0, WW, 2):
        if R.random() < .55: tuft(C, x, WH - 1, R.randint(8, 22), 3)
    # 4) puddles: darker, wetter cobbles; the shader adds the mirror image
    for cx, cy, rx, ry in PUDDLES:
        for y in range(cy - ry, cy + ry + 1):
            for x in range(cx - rx, cx + rx + 1):
                d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + math.sin(x * .3 + y) * .08
                if d < 1:
                    o = C.p[x, y]; C.p[x, y] = (int(o[0] * .55), int(o[1] * .58), int(o[2] * .7), 255); C.mp[x, y] = WATER_M

# ---------------- maps: normal / material / AO+height ----------------
def boxblur(src, w, h, r):
    out = [0.0] * (w * h); tmp = [0.0] * (w * h)
    for y in range(h):
        row = y * w; acc = 0.0; n = 2 * r + 1
        for x in range(-r, r + 1): acc += src[row + min(w - 1, max(0, x))]
        for x in range(w):
            tmp[row + x] = acc / n
            acc += src[row + min(w - 1, x + r + 1)] - src[row + max(0, x - r)]
    for x in range(w):
        acc = 0.0; n = 2 * r + 1
        for y in range(-r, r + 1): acc += tmp[min(h - 1, max(0, y)) * w + x]
        for y in range(h):
            out[y * w + x] = acc / n
            acc += tmp[min(h - 1, y + r + 1) * w + x] - tmp[max(0, y - r) * w + x]
    return out

def maps(C):
    w, h = C.w, C.h; P = C.p; M = C.mp
    lum = [0.0] * (w * h); mat = [0] * (w * h)
    for y in range(h):
        for x in range(w):
            r, g, b, a = P[x, y]; i = y * w + x
            m = M[x, y] if a else 0; mat[i] = m
            lum[i] = (0.3 * r + 0.55 * g + 0.15 * b) / 255 if a else 0
    sm = boxblur(lum, w, h, 1)
    height = [0.0] * (w * h)
    for i in range(w * h):
        m = mat[i]
        height[i] = 0 if not m else min(1, sm[i] * .8 + (.35 if m in (ROOF_M, WOOD_M) else .2 if m in (STONE_M, PLAST_M, ROCK_M) else .5 if m in (METAL_M, LEAF_M, CLOTH_M, GRASS_M) else .05))
    hb = boxblur(height, w, h, 4)
    nrm = Image.new('RGB', (w, h)); NP = nrm.load()
    matI = Image.new('RGB', (w, h)); MP = matI.load()
    aoh = Image.new('RGB', (w, h)); AP = aoh.load()
    K = 2.4
    for y in range(h):
        eave = 99
        for x in range(w):
            i = y * w + x; m = mat[i]
            if not m: NP[x, y] = (128, 128, 255); MP[x, y] = (255, 0, 0); AP[x, y] = (255, 0, 0); continue
            rough, metal, bn = MAT.get(m, (.8, 0, (0, 0, 1)))
            hl = height[i - 1] if x > 0 else height[i]; hr = height[i + 1] if x < w - 1 else height[i]
            hu = height[i - w] if y > 0 else height[i]; hd = height[i + w] if y < h - 1 else height[i]
            flat = m in (WATER_M, FOUNT_M, GLASS_M, FIRE_M, VOID_M)
            nx = 0 if flat else -(hr - hl) * K; ny = 0 if flat else -(hd - hu) * K
            vx, vy, vz = bn[0] + nx, bn[1] + ny, bn[2]
            l = math.sqrt(vx * vx + vy * vy + vz * vz) or 1
            NP[x, y] = (int((vx / l * .5 + .5) * 255), int((vy / l * .5 + .5) * 255), int((vz / l * .5 + .5) * 255))
            em = 0
            if m in EMISSIVE:
                r, g, b, _ = P[x, y]; em = int(min(255, EMISSIVE[m] * max(r, g, b) * .9))
            water = 255 if m == WATER_M else (FOUNT_LINE // 2 if m == FOUNT_M else 0)
            MP[x, y] = (int(rough * 255), em, water)
            ao = 1 - max(0, min(.55, (hb[i] - height[i]) * 2.2))
            AP[x, y] = (int(ao * 255), int(height[i] * 255), int(metal * 255))
    # structural AO: under eaves / awnings, at wall bases and around props on the ground
    for x in range(w):
        since_roof = 99
        for y in range(h):
            m = mat[y * w + x]
            if m == ROOF_M or (m == WOOD_M and since_roof > 30 and y in range(320, 334)): since_roof = 0; continue
            since_roof += 1
            if m in (STONE_M, PLAST_M, WOOD_M, GLASS_M, DARKGL_M) and since_roof < 12:
                a = AP[x, y]; AP[x, y] = (int(a[0] * (.45 + .55 * since_roof / 12)), a[1], a[2])
        building = mat[(BASE - 10) * w + x] in (STONE_M, PLAST_M, WOOD_M, CLOTH_M, ROCK_M, METAL_M)
        for y in range(BASE - 6, min(h, BASE + 14)):
            d = abs(y - (BASE - 1)); f = .5 + .5 * min(1, d / (12 if building else 5))
            a = AP[x, y]; AP[x, y] = (int(a[0] * f), a[1], a[2])
    nrm.save(os.path.join(OUT, 'vside_nrm.png')); matI.save(os.path.join(OUT, 'vside_mat.png')); aoh.save(os.path.join(OUT, 'vside_aoh.png'))


if __name__ == '__main__':
    far(); mid(); main(); print('ok')
