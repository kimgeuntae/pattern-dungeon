"""Dungeon: 16x16 tileset per biome + 240x170 layered battle backgrounds.
Every 10 floors the dungeon changes biome, so long runs get visual progression."""
import math, random
from PIL import Image, ImageDraw
from pixkit import hx

T = 16
# biome: name, floors, wall ramp (4), floor ramp (4), accent, light colour, fog colour, prop set
BIOMES = [
    ('지하 묘지', '1–10F', ['#1a1420', '#3b2a2a', '#5c4236', '#80604a'], ['#1e1620', '#3a2c2a', '#54402f', '#6e5640'], '#d9572b', (255, 150, 70), (40, 24, 30), 'crypt'),
    ('독거미 굴', '11–20F', ['#10181a', '#1f3330', '#2f4e3e', '#4a6e4c'], ['#10161a', '#1f2c28', '#2d4034', '#40583e'], '#9ccf6a', (150, 255, 120), (18, 40, 30), 'cave'),
    ('서리 회랑', '21–30F', ['#141a30', '#2c3463', '#4a6a94', '#8ab8d8'], ['#141a2a', '#26304e', '#3c4e74', '#6a88a8'], '#6fc3d8', (140, 220, 255), (30, 50, 90), 'ice'),
    ('심연', '31–40F', ['#0e0b16', '#241838', '#3e2a5c', '#62428a'], ['#0e0b16', '#1e1430', '#30204a', '#4a3468'], '#b98ad8', (190, 120, 255), (40, 20, 70), 'abyss'),
    ('불꽃 왕좌', '41–50F', ['#1a0c10', '#3e1a1a', '#6a2a22', '#9a4a2e'], ['#160a0c', '#301418', '#4e2020', '#6e3424'], '#f4a03a', (255, 140, 50), (80, 20, 10), 'lava'),
]


def ramp(b, k): return [hx(c) for c in (b[2] if k == 'wall' else b[3])]


class Canvas:
    def __init__(s, w, h, bg=(0, 0, 0, 0)):
        s.im = Image.new('RGBA', (w, h), bg); s.P = s.im.load(); s.w, s.h = w, h

    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.P[int(x), int(y)] = (c + (255,)) if len(c) == 3 else c

    def rect(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.px(x + i, y + j, c)

    def blend(s, x, y, c, a):
        if 0 <= x < s.w and 0 <= y < s.h:
            o = s.P[int(x), int(y)]
            s.P[int(x), int(y)] = tuple(int(o[i] * (1 - a) + c[i] * a) for i in range(3)) + (o[3] if o[3] else 255,)


# ---------------- tiles ----------------

def wall_tile(b, seed):
    r = random.Random(seed); R = ramp(b, 'wall'); c = Canvas(T, T, R[1] + (255,))
    rows = [(0, 5), (5, 5), (10, 6)]
    for k, (y, h) in enumerate(rows):
        off = (k % 2) * 5 + r.randint(0, 2)
        xs = [off - 10, off, off + 8, off + 16]
        for i in range(len(xs) - 1):
            x0, x1 = xs[i], xs[i + 1] - 1
            tone = r.choice([1, 1, 2])
            for yy in range(y, y + h - 1):
                for xx in range(x0, x1): c.px(xx, yy, R[tone])
            for xx in range(x0, x1): c.px(xx, y, R[min(3, tone + 1)])  # lit top edge
            for yy in range(y, y + h - 1): c.px(x1 - 1, yy, R[0])  # shadow right
            for xx in range(x0, x1): c.px(xx, y + h - 2, R[0])
            if r.random() < .35 and min(15, x1 - 2) > max(0, x0): c.px(r.randint(max(0, x0), min(15, x1 - 2)), r.randint(y + 1, y + h - 3), R[0])
        for xx in range(T): c.px(xx, y + h - 1, R[0])  # mortar
    if seed % 3 == 2:  # crack
        x, y = r.randint(3, 11), 2
        for _ in range(8): c.px(x, y, R[0]); x += r.choice([-1, 0, 1]); y += 1
    return c.im


def floor_tile(b, seed):
    r = random.Random(seed * 7 + 1); R = ramp(b, 'floor'); c = Canvas(T, T, R[1] + (255,))
    for y in range(0, T, 8):
        for x in range(0, T, 8):
            ox = 4 if (y // 8) % 2 else 0
            tone = r.choice([1, 2, 1])
            for j in range(7):
                for i in range(7): c.px((x + i + ox) % T, y + j, R[tone])
            for i in range(7): c.px((x + i + ox) % T, y, R[min(3, tone + 1)])
            for i in range(8): c.px((x + i + ox) % T, y + 7, R[0])
            for j in range(8): c.px((x + 7 + ox) % T, y + j, R[0])
    for _ in range(3): c.px(r.randint(0, 15), r.randint(0, 15), R[0])
    return c.im


def wall_top(b):
    R = ramp(b, 'wall'); c = Canvas(T, T)
    c.rect(0, 0, T, 11, R[2])
    for x in range(0, T, 4): c.rect(x, 0, 3, 3, R[3])
    c.rect(0, 11, T, 2, R[3]); c.rect(0, 13, T, 3, R[0])
    return c.im


def pillar(b):
    R = ramp(b, 'wall'); c = Canvas(T, T * 3)
    c.rect(1, 0, 14, 4, R[3]); c.rect(1, 3, 14, 1, R[0])
    for y in range(4, 42):
        for x in range(3, 13): c.px(x, y, R[3] if x < 5 else R[2] if x < 9 else R[1] if x < 12 else R[0])
    for y in (12, 24, 36): c.rect(3, y, 10, 1, R[0])
    c.rect(1, 42, 14, 6, R[2]); c.rect(1, 42, 14, 1, R[3]); c.rect(1, 47, 14, 1, R[0])
    return c.im


def torch(b, fr):
    c = Canvas(T, T * 2); A = hx(b[4]); L = b[5]
    c.rect(6, 16, 4, 12, (60, 36, 22)); c.rect(6, 16, 1, 12, (110, 70, 40)); c.rect(4, 15, 8, 2, (40, 30, 30))
    h = [7, 9, 8][fr]; sway = [0, 1, -1][fr]
    for y in range(h):
        w = max(1, int(3 * math.sin((y + 1) / h * math.pi) + 1))
        cx = 8 + (sway if y < h // 2 else 0)
        for x in range(-w, w):
            d = abs(x + .5) / w
            col = (255, 245, 190) if d < .35 and y > 2 else L if d < .7 else A
            c.px(cx + x, 15 - y, col)
    return c.im


def banner(b):
    c = Canvas(T, T * 2); A = hx(b[4])
    c.rect(1, 0, 14, 2, (90, 60, 30)); dk = tuple(int(v * .55) for v in A)
    for y in range(2, 28):
        for x in range(3, 13):
            if y > 22 and abs(x - 8) < y - 22: continue
            c.px(x, y, A if x < 6 else dk if x > 10 else tuple(int(v * .8) for v in A))
    for x in range(6, 10): c.px(x, 10, (244, 197, 66)); c.px(x, 13, (244, 197, 66))
    for y in range(9, 15): c.px(7, y, (244, 197, 66))
    return c.im


def prop(b, kind):
    c = Canvas(T, T); R = ramp(b, 'wall')
    if kind == 'bones':
        for x in range(3, 12): c.px(x, 12, (216, 200, 160)); c.px(x, 13, (168, 152, 120))
        for p in ((2, 11), (2, 14), (12, 11), (12, 14)): c.px(*p, (246, 236, 208))
        for y in range(6, 11):
            for x in range(5, 11):
                if (x - 8) ** 2 + (y - 8) ** 2 < 8: c.px(x, y, (216, 200, 160))
        c.px(6, 8, (14, 11, 22)); c.px(9, 8, (14, 11, 22))
    elif kind == 'web':
        for a in range(0, 360, 45):
            for t in range(9): c.px(int(15 - t * math.cos(math.radians(a / 4)) * 1.6), int(t * math.sin(math.radians(a / 4 + 10)) * 1.6), (200, 210, 220, 160))
        for rr in (4, 8, 12):
            for a in range(0, 91, 6): c.px(int(15 - rr * math.cos(math.radians(a))), int(rr * math.sin(math.radians(a))), (200, 210, 220, 130))
    elif kind == 'crystal':
        A = hx(b[4])
        for i, (x, hgt) in enumerate(((4, 8), (8, 12), (12, 6))):
            for y in range(hgt):
                w = max(1, 2 - y // 5)
                for xx in range(-w, w): c.px(x + xx, 15 - y, (255, 255, 255) if xx == -w and y > 1 else A if xx < 0 else tuple(int(v * .6) for v in A))
    elif kind == 'chains':
        for y in range(0, 16, 3):
            c.px(7, y, (110, 110, 130)); c.px(8, y + 1, (150, 150, 170)); c.px(7, y + 2, (70, 70, 90))
    elif kind == 'lava':
        for y in range(10, 16):
            for x in range(T):
                v = math.sin(x * .8 + y) * .5 + .5
                c.px(x, y, (255, 230, 120) if v > .85 else (244, 160, 58) if v > .4 else (217, 87, 43))
        for x in range(T): c.px(x, 10, (120, 40, 30))
    elif kind == 'moss':
        r = random.Random(3)
        for _ in range(40): x = r.randint(0, 15); y = r.randint(0, 6) + (x % 3); c.px(x, y, r.choice([(91, 160, 74), (47, 90, 58), (156, 207, 106)]))
    return c.im


PROPS = {'crypt': ['bones', 'chains'], 'cave': ['web', 'moss'], 'ice': ['crystal', 'chains'], 'abyss': ['crystal', 'chains'], 'lava': ['lava', 'bones']}


def tileset(b):
    """Row 0: wall x3, floor x3, wall-top, 2 biome props. Rows 1-3: torch x3 (2 tall), banner (2 tall), pillar (3 tall)."""
    tiles = [wall_tile(b, i) for i in range(3)] + [floor_tile(b, i) for i in range(3)] + [wall_top(b)]
    tiles += [prop(b, k) for k in PROPS[b[7]]]
    out = Image.new('RGBA', (T * 9, T * 4), (0, 0, 0, 0))
    for i, t in enumerate(tiles): out.alpha_composite(t, (i * T, 0))
    for f in range(3): out.alpha_composite(torch(b, f), (f * T, T))
    out.alpha_composite(banner(b), (3 * T, T))
    out.alpha_composite(pillar(b), (4 * T, T))
    return out


# ---------------- battle background (240x170) ----------------

def battle_bg(b, tm=0, flame=0):
    W, H, G = 240, 170, 118
    c = Canvas(W, H, (0, 0, 0, 255)); RW, RF = ramp(b, 'wall'), ramp(b, 'floor')
    fog = b[6]; L = b[5]
    # 1) far layer: dark arches silhouettes
    for y in range(G):
        for x in range(W): c.px(x, y, tuple(int(fog[i] * .5 + RW[0][i] * .5) for i in range(3)))
    for k, ax in enumerate((-20, 60, 140, 220)):
        for y in range(10, G):
            for x in range(ax, ax + 60):
                dx = x - ax - 30; top = 30 - int(math.sqrt(max(0, 900 - dx * dx)) * .9) + 40
                if y > top and abs(dx) < 22: c.px(x, y, tuple(int(v * .6) for v in fog))
    # 2) mid wall from tiles
    walls = [wall_tile(b, i) for i in range(3)]
    for ty in range(0, 6):
        for tx in range(0, W // T + 1):
            t = walls[(tx * 7 + ty * 3) % 3]
            if ty == 0: continue
            c.im.alpha_composite(t, (tx * T, 10 + ty * T - 4))
    c.im.alpha_composite(Image.new('RGBA', (W, 26), RW[0] + (255,)), (0, 0))
    top = wall_top(b)
    for tx in range(0, W // T + 1): c.im.alpha_composite(top, (tx * T, 10))
    # pillars + props
    pl = pillar(b)
    for x in (0, W - T): c.im.alpha_composite(pl, (x, G - 48))
    bn = banner(b); c.im.alpha_composite(bn, (104, 30)); c.im.alpha_composite(bn, (120, 30))
    for i, x in enumerate((44, 180)):
        c.im.alpha_composite(torch(b, (flame + i) % 3), (x, 34))
    pr = [prop(b, k) for k in PROPS[b[7]]]
    if b[7] in ('cave',): c.im.alpha_composite(pr[0], (W - 32, 26)); c.im.alpha_composite(pr[0].transpose(Image.FLIP_LEFT_RIGHT), (16, 26))
    if b[7] in ('crypt', 'ice', 'abyss'): c.im.alpha_composite(pr[1], (70, 26)); c.im.alpha_composite(pr[1], (156, 26))
    if b[7] == 'abyss' or b[7] == 'ice': c.im.alpha_composite(pr[0], (30, G - 16)); c.im.alpha_composite(pr[0], (196, G - 16))
    if b[7] == 'cave':
        moss = pr[1]
        for x in range(0, W, 16): c.im.alpha_composite(moss, (x, 26))
    # 3) floor with perspective rows
    fl = [floor_tile(b, i) for i in range(3)]
    for ty in range(4):
        for tx in range(-1, W // T + 2):
            c.im.alpha_composite(fl[(tx + ty) % 3], (tx * T + (8 if ty % 2 else 0), G + ty * T))
    for x in range(W): c.px(x, G, RW[3]); c.px(x, G + 1, RF[0])
    if b[7] == 'lava':
        lv = pr[0]
        for x in range(0, W, 16): c.im.alpha_composite(lv, (x, H - 16))
        for x in range(W):
            for y in range(G + 20, H - 6): c.blend(x, y, (255, 120, 40), .10 * (y - G - 20) / (H - G - 26))
    if b[7] == 'crypt': c.im.alpha_composite(pr[0], (150, G + 22)); c.im.alpha_composite(pr[0].transpose(Image.FLIP_LEFT_RIGHT), (20, G + 30))
    # 4) lighting: torch pools (dithered steps) + vignette
    for (lx, ly) in ((52, 46), (188, 46)):
        for y in range(H):
            for x in range(W):
                d = math.hypot((x - lx) * .8, y - ly)
                for rad, a in ((60, .10), (40, .10), (24, .12)):
                    if d < rad and (rad > 30 or (x + y) % 2 == 0 or rad < 30): c.blend(x, y, L, a) if d < rad else None
    for y in range(H):
        for x in range(W):
            d = math.hypot((x - W / 2) / W, (y - H * .55) / H) * 2
            if d > .85:
                a = min(.65, (d - .85) * 1.4)
                if a > .25 or (x + y) % 2 == 0: c.blend(x, y, (8, 6, 14), a)
    # 5) ground shadow ellipses for hero / enemy slots
    for (sx, sy, rx) in ((62, 138, 18), (172, 138, 24)):
        for y in range(sy - 4, sy + 5):
            for x in range(sx - rx, sx + rx + 1):
                if ((x - sx) / rx) ** 2 + ((y - sy) / 4) ** 2 <= 1: c.blend(x, y, (8, 6, 14), .45)
    return c.im
