"""village_side.py — v5.3 side-scrolling Ashfall (잿불골).

Outputs (world units = pixels, ember-night palette):
  assets/vside_far.png   1400x560  opaque: sky, moon, stars, mountain ranges (parallax .3)
  assets/vside_mid.png   1800x560  RGBA:   silhouette houses / trees with lit windows (parallax .6)
  assets/vside_main.png  2240x560  RGBA:   street, mine entrance (left end), shops, props (parallax 1)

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
    def px(s, x, y, c, a=255):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h:
            if a >= 255: s.p[x, y] = c[:3] + (255,)
            else:
                o = s.p[x, y]; t = a / 255
                s.p[x, y] = tuple(int(o[i] * (1 - t) + c[i] * t) for i in range(3)) + (max(o[3], a),)
    def rect(s, x, y, w, h, c, a=255):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)): s.px(xx, yy, c, a)
    def poly(s, pts, c):
        d = ImageDraw.Draw(s.im); d.polygon(pts, fill=c[:3] + (255,))
    def ellipse(s, x0, y0, x1, y1, c):
        d = ImageDraw.Draw(s.im); d.ellipse([x0, y0, x1, y1], fill=c[:3] + (255,))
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

# ---------------- building blocks ----------------
def stone_wall(C, x, y, w, h, P=STONE):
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
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            C.px(xx, yy, jit(mix(P[1], P[0], (yy - y) / h * .4), 4))
    # timber frame
    for xx in range(x, x + w, 34): C.rect(xx, y, 4, h, WOOD[1]); C.rect(xx, y, 1, h, WOOD[2])
    C.rect(x + w - 4, y, 4, h, WOOD[1])
    C.rect(x, y, w, 4, WOOD[1]); C.rect(x, y + h // 2, w, 3, WOOD[1]); C.rect(x, y, w, 1, WOOD[2])
    for xx in range(x, x + w - 34, 34):
        C.line(xx + 4, y + h // 2, xx + 33, y + 4, WOOD[1]); C.line(xx + 5, y + h // 2, xx + 34, y + 4, WOOD[0])

def window(C, x, y, w, h, lit=True, arch=False):
    C.rect(x - 2, y - 2, w + 4, h + 4, WOOD[0])
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if arch and yy < y + w // 2 and math.hypot(xx - (x + w / 2 - .5), yy - (y + w / 2)) > w / 2: continue
            t = (yy - y) / h
            C.px(xx, yy, mix(GLOW[3], GLOW[1], t) if lit else mix((40, 44, 70), (24, 22, 40), t))
    C.rect(x + w // 2, y, 1, h, WOOD[0]); C.rect(x, y + h // 2, w, 1, WOOD[0])
    C.rect(x - 3, y + h + 2, w + 6, 2, WOOD[2])  # sill
    if lit: C.glow(x + w / 2, y + h / 2, max(w, h) * 1.6, (255, 150, 60), .28)

def door(C, x, y, w, h, P=WOOD):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if yy < y + w // 2 and math.hypot(xx - (x + w / 2 - .5), yy - (y + w / 2)) > w / 2: continue
            C.px(xx, yy, P[1] if (xx - x) % 6 else P[0])
    C.px(x + w - 5, y + h * .6, GLOW[2]); C.px(x + w - 5, y + h * .6 + 1, GLOW[1])
    C.rect(x - 3, y + h, w + 6, 3, STONE[2])

def roof(C, x0, x1, yb, peak, P=SLATE, over=10):
    """gabled roof seen from the front: a trapezoid band of shingles"""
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
    C.rect(x - 1, base - 58, 3, 58, INK); C.rect(x - 4, base - 3, 9, 3, INK)
    C.rect(x - 5, base - 70, 11, 12, INK); C.rect(x - 3, base - 68, 7, 8, GLOW[2]); C.rect(x - 2, base - 67, 5, 5, GLOW[3])
    C.rect(x - 6, base - 72, 13, 2, INK)

def tree(C, x, base, h=110, P=LEAF):
    C.rect(x - 4, base - h * .45, 9, h * .45, WOOD[0]); C.rect(x - 4, base - h * .45, 3, h * .45, WOOD[1])
    for i in range(70):
        a = R.random() * math.tau; r = R.random() ** .6 * h * .36
        cx, cy = x + math.cos(a) * r * 1.1, base - h * .62 + math.sin(a) * r * .8
        rr = R.randint(6, 11)
        col = P[R.choice([0, 1, 1, 2, 2, 3])] if cy > base - h * .7 else P[R.choice([1, 2, 3, 3])]
        C.ellipse(cx - rr, cy - rr * .8, cx + rr, cy + rr * .8, col)

def sign_board(C, x, y, w, h):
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
    for y in range(BASE - 4, WH):
        for x in range(WW): C.px(x, y, COB[0])
    C.rect(0, BASE - 4, WW, 6, STONE[1]); C.rect(0, BASE - 4, WW, 1, STONE[3]); C.rect(0, BASE + 1, WW, 1, STONE[0])
    for row, y in enumerate(range(BASE + 3, WH, 9)):
        dark = (y - BASE) / (WH - BASE)
        for x in range(-(row % 2) * 8, WW, 16):
            w = R.randint(12, 15); c = jit(mix(COB[2] if R.random() < .6 else COB[1], COB[0], dark * .8), 5)
            C.rect(x + 1, y + 1, w - 1, 7, c); C.rect(x + 2, y + 1, w - 3, 1, mix(c, COB[3], .5))
    # --- left end: mine entrance carved into a cliff
    cliff = []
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
    mx0, mx1, mtop = 120, 226, 286
    for y in range(mtop, BASE):
        for x in range(mx0, mx1):
            cx = (mx0 + mx1) / 2; rx = (mx1 - mx0) / 2
            if y < mtop + rx * .7 and ((x - cx) / rx) ** 2 + ((y - mtop - rx * .7) / (rx * .7)) ** 2 > 1: continue
            depth = 1 - min(1, abs(x - cx) / rx * .6 + (y - mtop) / 200)
            C.px(x, y, mix((22, 14, 24), (4, 2, 8), depth))
    # rails disappearing inside
    for i, y in enumerate(range(BASE - 1, BASE - 26, -3)):
        w = 60 - i * 5; C.rect(173 - w // 2, y, w, 1, WOOD[1])
    C.line(150, BASE, 166, BASE - 26, (120, 110, 130)); C.line(196, BASE, 180, BASE - 26, (120, 110, 130))
    # timber frame
    for px_ in (112, 226): C.rect(px_, mtop + 10, 10, BASE - mtop - 10, WOOD[1]); C.rect(px_, mtop + 10, 3, BASE - mtop - 10, WOOD[2]); C.rect(px_ + 8, mtop + 10, 2, BASE - mtop - 10, WOOD[0])
    C.rect(104, mtop + 2, 132, 11, WOOD[1]); C.rect(104, mtop + 2, 132, 2, WOOD[3]); C.rect(104, mtop + 12, 132, 1, WOOD[0])
    sign_board(C, 140, mtop - 22, 66, 20)
    # torches
    for tx in (98, 246):
        C.rect(tx - 1, mtop + 30, 3, 22, WOOD[0]); C.rect(tx - 3, mtop + 28, 7, 3, INK)
        C.ellipse(tx - 4, mtop + 16, tx + 4, mtop + 28, GLOW[1]); C.ellipse(tx - 2, mtop + 19, tx + 2, mtop + 27, GLOW[3])
    # mine cart + ore
    C.rect(262, BASE - 24, 40, 18, WOOD[1]); C.rect(262, BASE - 24, 40, 2, WOOD[3]); C.rect(262, BASE - 9, 40, 3, INK)
    for i in range(9): C.ellipse(264 + i * 4, BASE - 31 + (i % 2) * 2, 271 + i * 4, BASE - 23, (90, 80, 104) if i % 3 else (150, 110, 200))
    for wx in (270, 294): C.ellipse(wx - 5, BASE - 10, wx + 5, BASE, INK); C.px(wx, BASE - 5, STONE[3])
    # --- forge (Bran) 340..560
    plaster_wall(C, 340, 268, 220, BASE - 268, PLAST)
    roof(C, 340, 560, 268, 212, SLATE)
    chimney(C, 520, 176, 60)
    C.rect(352, 330, 96, BASE - 330, (20, 12, 14))                  # open workshop bay
    for y in range(352, BASE - 6):
        for x in range(372, 420):
            d = math.hypot(x - 396, y - (BASE - 10)) / 40
            if d < 1: C.px(x, y, mix(GLOW[3], GLOW[0], d))
    C.rect(366, BASE - 12, 60, 10, STONE[1]); C.rect(366, BASE - 12, 60, 1, STONE[3])
    C.rect(345, 322, 108, 8, WOOD[1]); C.rect(345, 322, 108, 2, WOOD[3])  # awning beam
    window(C, 486, 300, 22, 26); door(C, 470, 350, 28, BASE - 350)
    C.rect(376, BASE - 20, 22, 6, (52, 52, 66)); C.rect(382, BASE - 14, 10, 12, (40, 40, 52)); C.rect(376, BASE - 20, 22, 1, (150, 150, 170))  # anvil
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
    C.rect(712, 326, 56, 6, WOOD[1])
    C.rect(860, 270, 26, 2, INK); C.line(866, 272, 866, 278, INK); C.line(880, 272, 880, 278, INK)
    sign_board(C, 860, 278, 26, 18); C.ellipse(867, 282, 879, 292, GLOW[2])
    # --- lamp
    lamp_post(C, 896, BASE - 2)
    # --- town hall (Ethan) 920..1200 with clock tower
    stone_wall(C, 920, 260, 280, BASE - 260)
    roof(C, 920, 1200, 260, 214, SLATE)
    stone_wall(C, 1024, 150, 72, 110)
    C.poly([(1016, 150), (1060, 92), (1104, 150)], SLATE[1]); C.line(1016, 150, 1060, 92, SLATE[3]); C.rect(1059, 80, 2, 14, INK)
    C.ellipse(1042, 162, 1078, 198, (236, 222, 190)); C.ellipse(1045, 165, 1075, 195, (250, 240, 214))
    C.line(1060, 180, 1060, 168, INK); C.line(1060, 180, 1069, 184, INK)
    window(C, 1050, 214, 20, 30, arch=True)
    for wx in (944, 984, 1120, 1160): window(C, wx, 288, 20, 34, arch=True)
    door(C, 1040, 320, 40, BASE - 320)
    C.rect(1030, 312, 60, 6, STONE[2])
    for bx in (1004, 1106):  # banners
        C.rect(bx, 280, 14, 40, (110, 30, 40)); C.rect(bx, 280, 14, 2, GLOW[2]); C.poly([(bx, 320), (bx + 7, 326), (bx + 14, 320)], (110, 30, 40))
        C.rect(bx + 5, 294, 4, 4, GLOW[2])
    # notice board (left of hall) + well (right)
    C.rect(944, BASE - 44, 3, 42, WOOD[0]); C.rect(976, BASE - 44, 3, 42, WOOD[0]); sign_board(C, 938, BASE - 54, 46, 26)
    for i, (px_, py_) in enumerate([(942, BASE - 50), (958, BASE - 48), (968, BASE - 51)]): C.rect(px_, py_, 9, 11, (220, 206, 176) if i != 1 else (196, 170, 140))
    stone_wall(C, 1232, BASE - 26, 40, 24); C.rect(1234, BASE - 56, 3, 30, WOOD[1]); C.rect(1267, BASE - 56, 3, 30, WOOD[1])
    C.poly([(1226, BASE - 54), (1252, BASE - 70), (1278, BASE - 54)], TILE[1]); C.rect(1250, BASE - 50, 4, 12, WOOD[0])
    # --- plaza fountain 1360
    fx = 1360
    stone_wall(C, fx - 46, BASE - 22, 92, 20)
    C.rect(fx - 48, BASE - 24, 96, 3, STONE[3])
    for y in range(BASE - 24, BASE - 18):
        for x in range(fx - 42, fx + 42): C.px(x, y, (60, 170, 170) if (x + y) % 5 else (150, 230, 220))
    stone_wall(C, fx - 6, BASE - 60, 12, 38); stone_wall(C, fx - 22, BASE - 50, 44, 6)
    for i in range(14):
        a = i / 13; C.px(fx - 20 + a * 40, BASE - 48 - math.sin(a * math.pi) * 18, (170, 240, 230))
        C.px(fx - 14 + a * 28, BASE - 62 - math.sin(a * math.pi) * 10, (200, 250, 240))
    # --- tree
    tree(C, 1462, BASE - 2, 130)
    # --- rune library (Lia) 1500..1720
    stone_wall(C, 1500, 250, 220, BASE - 250, [(40, 40, 66), (58, 60, 92), (80, 84, 120), (130, 140, 190)])
    roof(C, 1500, 1720, 250, 190, [(26, 30, 56), (38, 46, 84), (56, 68, 116), (110, 140, 200)])
    C.ellipse(1592, 200, 1628, 236, (30, 36, 70)); C.ellipse(1596, 204, 1624, 232, (120, 230, 220))
    for a in range(0, 360, 45): C.line(1610, 218, 1610 + math.cos(math.radians(a)) * 13, 218 + math.sin(math.radians(a)) * 13, (30, 60, 90))
    for wx in (1520, 1560, 1648, 1688):
        window(C, wx, 282, 16, 40, arch=True)
        for y in range(282, 322):
            for x in range(wx, wx + 16): o = C.p[x, y]; C.p[x, y] = (int(o[0] * .45), int(o[1] * .85), min(255, int(o[2] * 1.1 + 40)), 255)
    door(C, 1594, 330, 32, BASE - 330, [(30, 30, 52), (52, 54, 88), (80, 84, 126), (120, 130, 180)])
    # altar / rune stone
    C.poly([(1752, BASE - 2), (1756, BASE - 46), (1768, BASE - 52), (1776, BASE - 2)], ROCK[1])
    C.line(1756, BASE - 46, 1768, BASE - 52, ROCK[3])
    for y in (BASE - 40, BASE - 30, BASE - 20): C.rect(1760, y, 10, 2, (120, 230, 220))
    # --- merchant tent (Mu) 1800..2000
    for x in range(1800, 2000):
        t = (x - 1800) / 200; top = int(286 - math.sin(t * math.pi) * 30)
        for y in range(top, BASE - 4):
            stripe = ((x - 1800) // 20) % 2
            c = (70, 40, 96) if stripe else (40, 26, 60)
            C.px(x, y, mix(c, (18, 12, 28), (y - top) / (BASE - top) * .5))
        C.px(x, top, (150, 110, 200))
    for y in range(330, BASE - 4):
        for x in range(1860, 1940): C.px(x, y, mix((60, 30, 70), (20, 10, 28), (y - 330) / 70))
    C.rect(1856, 326, 88, 6, WOOD[1]); C.rect(1856, 326, 88, 1, WOOD[3])
    for i, bx in enumerate(range(1866, 1934, 14)):  # wares
        C.ellipse(bx, 340, bx + 8, 350, [(200, 80, 80), (90, 200, 160), (220, 180, 80), (160, 120, 230), (240, 140, 60)][i % 5])
    C.rect(1850, BASE - 30, 100, 26, WOOD[1]); C.rect(1850, BASE - 30, 100, 2, WOOD[3])
    for lx in (1820, 1980): C.rect(lx, 282, 1, 22, INK); C.ellipse(lx - 5, 302, lx + 5, 314, (170, 110, 230)); C.ellipse(lx - 2, 305, lx + 2, 311, (230, 200, 255))
    # chest
    C.rect(2020, BASE - 20, 26, 18, WOOD[1]); C.rect(2020, BASE - 24, 26, 6, WOOD[2]); C.rect(2020, BASE - 24, 26, 1, WOOD[3])
    C.rect(2031, BASE - 18, 4, 5, GLOW[2]); C.rect(2020, BASE - 12, 26, 1, WOOD[0])
    # signpost pointing left
    C.rect(2108, BASE - 52, 4, 50, WOOD[0])
    C.poly([(2086, BASE - 52), (2096, BASE - 60), (2128, BASE - 60), (2128, BASE - 44), (2096, BASE - 44)], WOOD[2])
    C.line(2096, BASE - 60, 2128, BASE - 60, WOOD[3])
    # --- right end: fence + dense trees
    tree(C, 2170, BASE - 2, 140); tree(C, 2228, BASE - 2, 160)
    for x in range(2140, WW, 12): C.rect(x, BASE - 26, 4, 24, WOOD[1]); C.rect(x, BASE - 26, 1, 24, WOOD[3])
    C.rect(2140, BASE - 20, WW - 2140, 3, WOOD[1])
    # --- lamps between buildings
    for lx in (322, 1220, 1740, 2070): lamp_post(C, lx, BASE - 2)
    C.im.save(os.path.join(OUT, 'vside_main.png'))

if __name__ == '__main__':
    far(); mid(); main(); print('ok')
