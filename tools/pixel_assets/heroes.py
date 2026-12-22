"""Heroes: 40x46 chibi sprites, facing right. Frames: idle0, idle1, attack, hit."""
from pixkit import Pix

W, H = 40, 46
FRAMES = ['idle0', 'idle1', 'attack', 'hit']


def _face(p, hx, hy, frame, eye='ink', glow=None):
    """Eyes on the right half of the face (facing right)."""
    ex = [hx + 1, hx + 6]
    if frame == 'hit':
        for x in ex:  # >< squint
            c = glow or 'ink'
            p.px(x, hy - 1, c); p.px(x + 1, hy, c); p.px(x, hy + 1, c)
        p.px(hx + 4, hy + 4, 'mouth'); p.px(hx + 5, hy + 4, 'mouth')
        return
    for x in ex:
        col = glow or eye
        for j in range(3): p.px(x, hy - 1 + j, col); p.px(x + 1, hy - 1 + j, col)
        if not glow: p.px(x, hy - 1, 'white')
    if not glow:
        p.px(hx - 1, hy + 2, 'blush'); p.px(hx + 8, hy + 2, 'blush')
        p.px(hx + 4, hy + 3, 'mouth')


def _legs(p, dx, mat='leather', boot='brown', spread=0):
    p.rect(15 + dx // 2 - spread, 35, 5, 7, mat, 1)
    p.rect(21 + dx // 2 + spread, 35, 5, 7, mat, 1)
    p.rect(14 + dx // 2 - spread, 41, 6, 4, boot, 1)
    p.rect(21 + dx // 2 + spread, 41, 7, 4, boot, 1)


def sword(f):
    p = Pix(W, H)
    dx = {'attack': 2, 'hit': -2}.get(f, 0); by = 1 if f == 'idle1' else 0
    # cape (behind)
    p.poly([(12 + dx, 24 - by), (20 + dx, 24 - by), (16, 41), (5 - (1 if f == 'idle1' else 0), 42), (6, 33)], 'red', 'cyl', bias=-.05)
    _legs(p, dx, 'steel', 'black')
    # torso armour
    p.poly([(12 + dx, 24 - by), (28 + dx, 24 - by), (28 + dx, 36), (12 + dx, 36)], 'steel', 'cyl')
    p.rect(12 + dx, 33, 17, 2, 'leather', 1, False); p.px(20 + dx, 33, 'gold', 2); p.px(21 + dx, 33, 'gold', 3)
    p.ellipse(13 + dx, 26 - by, 3.5, 3, 'steel')  # pauldron back
    # front arm + sword
    if f == 'attack':
        p.ellipse(28 + dx, 28, 3, 2.5, 'steel')
        p.line(29 + dx, 27, 39, 22, 'steel', 2, 2, True); p.line(30 + dx, 30, 30 + dx, 24, 'gold', 2, 2)
    elif f == 'hit':
        p.ellipse(26 + dx, 30, 3, 2.5, 'steel')
        p.line(27 + dx, 33, 36, 38, 'steel', 2, 2, True); p.line(26 + dx, 35, 29 + dx, 31, 'gold', 2, 2)
    else:
        p.ellipse(27, 29 - by, 3, 2.5, 'steel')
        p.line(30, 27 - by, 35, 6 - by, 'steel', 2, 2, True); p.line(27, 27 - by, 33, 27 - by, 'gold', 2, 2)
        p.px(30, 29 - by, 'leather', 1); p.px(30, 30 - by, 'gold', 2)
    # head + helmet
    hx, hy = 20 + dx, 15 - by
    p.ellipse(hx + 1, hy + 1, 9, 8.5, 'skin', bias=.22)
    p.ellipse(hx + 1, hy - 3, 10, 7, 'steel')
    p.rect(hx - 8, hy - 1, 6, 6, 'steel', 1)  # cheek guard (back)
    p.poly([(hx - 2, hy - 9), (hx + 3, hy - 11), (hx - 3, hy - 14), (hx - 9, hy - 10), (hx - 11, hy - 4), (hx - 6, hy - 7)], 'red', 'vert')
    p.rect(hx - 1, hy - 4, 12, 2, 'steel', 2, False)  # visor brim
    _face(p, hx + 1, hy + 1, f)
    p.contours(); return p


def mage(f):
    p = Pix(W, H)
    dx = {'attack': 2, 'hit': -2}.get(f, 0); by = 1 if f == 'idle1' else 0
    hx, hy = 20 + dx, 17 - by
    p.ellipse(hx - 3, hy + 6, 8, 10, 'hairP')  # long hair behind
    # staff (behind body when idle)
    if f != 'attack':
        sx = 32 if f != 'hit' else 30
        p.line(sx, 14 - by, sx - (0 if f != 'hit' else 3), 44, 'wood', 1, 2, True)
        p.ellipse(sx, 11 - by, 3.2, 3.2, 'ice'); p.px(sx - 1, 10 - by, 'white')
    # robe
    p.poly([(13 + dx, 26 - by), (27 + dx, 26 - by), (31, 44), (9, 44)], 'purple', 'cyl')
    p.poly([(9, 42), (31, 42), (31, 44), (9, 44)], 'gold', 'flat', 1)
    p.rect(19 + dx, 27 - by, 2, 14, 'gold', 1, False)
    p.rect(12, 44, 6, 2, 'black', 1); p.rect(22, 44, 7, 2, 'black', 1)
    if f == 'attack':
        p.ellipse(28 + dx, 30, 3, 2.5, 'purple')
        p.line(29 + dx, 31, 39, 20, 'wood', 1, 2, True)
        p.ellipse(37, 18, 4, 4, 'ice'); p.ellipse(37, 18, 2, 2, 'white', flat=0);
        for (a, b) in ((33, 13), (39, 12), (36, 25)): p.px(a, b, 'eyeC')
    else:
        p.ellipse(28 + dx, 30 - by, 3, 2.5, 'purple')
        p.ellipse(31 + (0 if f != 'hit' else -2), 30 - by, 1.8, 1.8, 'skin')
    # head
    p.ellipse(hx + 1, hy + 1, 8.5, 8, 'skin', bias=.22)
    p.poly([(hx - 7, hy - 3), (hx + 9, hy - 3), (hx + 9, hy), (hx + 4, hy - 1), (hx + 1, hy + 1), (hx - 7, hy + 4)], 'hairP', 'flat', 1)
    # witch hat
    p.ellipse(hx + 1, hy - 4, 13, 2.6, 'purple', bias=.1)
    p.poly([(hx - 6, hy - 5), (hx + 8, hy - 5), (hx + 3, hy - 12), (hx - 4, hy - 16), (hx - 9, hy - 15), (hx - 3, hy - 12)], 'purple', 'cyl')
    p.poly([(hx - 6, hy - 7), (hx + 8, hy - 7), (hx + 7, hy - 5), (hx - 6, hy - 5)], 'gold', 'flat', 2)
    _face(p, hx + 1, hy + 2, f)
    p.contours(); return p


def bard(f):
    p = Pix(W, H)
    dx = {'attack': 2, 'hit': -2}.get(f, 0); by = 1 if f == 'idle1' else 0
    hx, hy = 20 + dx, 16 - by
    _legs(p, dx, 'brown', 'leather')
    p.poly([(13 + dx, 25 - by), (27 + dx, 25 - by), (29 + dx, 38), (11 + dx, 38)], 'green', 'cyl')
    p.rect(11 + dx, 33, 19, 2, 'leather', 1, False); p.px(20 + dx, 33, 'gold', 3)
    p.poly([(17 + dx, 25 - by), (23 + dx, 25 - by), (20 + dx, 29 - by)], 'cream', 'flat', 2)  # collar
    # lute
    lx, ly = (26 + dx, 32) if f != 'hit' else (24 + dx, 34)
    p.ellipse(lx, ly, 5, 4.5, 'wood'); p.ellipse(lx, ly, 1.5, 1.5, 'black', flat=0)
    p.line(lx + 3, ly - 3, lx + 10, ly - 9, 'wood', 1, 2, True); p.rect(lx + 9, ly - 11, 3, 3, 'brown', 1)
    p.ellipse(lx - 3 + (2 if f == 'attack' else 0), ly - 1, 2, 1.8, 'skin')
    if f == 'attack':
        for (a, b) in ((34, 20), (37, 26), (31, 15)):
            p.rect(a, b, 2, 2, 'gold', 2, False); p.line(a + 1, b, a + 1, b - 3, 'gold', 2)
    # head
    p.ellipse(hx + 1, hy + 1, 8.5, 8, 'skin', bias=.22)
    p.poly([(hx - 8, hy - 3), (hx + 9, hy - 3), (hx + 9, hy - 1), (hx + 3, hy), (hx - 2, hy + 2), (hx - 8, hy + 6)], 'hairB', 'flat', 1)
    p.ellipse(hx, hy - 4, 10, 5, 'green')
    p.poly([(hx - 10, hy - 4), (hx + 10, hy - 4), (hx + 12, hy - 2), (hx - 10, hy - 2)], 'green', 'flat', 0)
    p.line(hx - 3, hy - 7, hx - 12, hy - 14, 'cream', 2, 2, True); p.line(hx - 4, hy - 6, hx - 10, hy - 9, 'red', 2, 1)
    _face(p, hx + 1, hy + 2, f)
    p.contours(); return p


def rogue(f):
    p = Pix(W, H)
    dx = {'attack': 3, 'hit': -2}.get(f, 0); by = 1 if f == 'idle1' else 0
    hx, hy = 20 + dx, 16 - by
    p.poly([(12 + dx, 24 - by), (22 + dx, 24 - by), (14, 40), (4, 41), (7, 32)], 'black', 'cyl', bias=.05)  # cloak
    _legs(p, dx, 'black', 'leather', 1 if f == 'attack' else 0)
    p.poly([(12 + dx, 25 - by), (27 + dx, 25 - by), (28 + dx, 37), (12 + dx, 37)], 'black', 'cyl', bias=.12)
    p.rect(12 + dx, 32, 17, 2, 'leather', 1, False)
    p.line(13 + dx, 26 - by, 26 + dx, 33, 'leather', 1, 1)
    # scarf
    p.poly([(13 + dx, 23 - by), (28 + dx, 23 - by), (27 + dx, 27 - by), (13 + dx, 27 - by)], 'red', 'cyl')
    p.poly([(14 + dx, 25 - by), (10 + dx, 25 - by), (3, 30 + by), (6, 31 + by)], 'red', 'flat', 1)
    # daggers
    if f == 'attack':
        p.line(27 + dx, 29, 39, 27, 'steel', 2, 1, True); p.line(25 + dx, 32, 37, 35, 'steel', 2, 1, True)
        p.ellipse(27 + dx, 29, 2, 2, 'black', .2); p.ellipse(25 + dx, 32, 2, 2, 'black', .2)
    else:
        a = -2 if f == 'hit' else 0
        p.line(28 + dx, 31 - by, 32 + dx, 23 - by + a, 'steel', 2, 1, True); p.line(28 + dx, 32 - by, 29 + dx, 34 - by, 'leather', 1)
        p.ellipse(27 + dx, 31 - by, 2.5, 2.2, 'black', .2)
    # hood
    p.ellipse(hx + 1, hy, 10, 9.5, 'black', bias=.12)
    p.poly([(hx - 8, hy + 2), (hx - 12, hy + 9), (hx - 4, hy + 6)], 'black', 'flat', 1)
    p.ellipse(hx + 3, hy + 2, 6.5, 5.5, 'black', flat=0)  # shadowed face opening
    _face(p, hx + 1, hy + 2, f, glow='eyeY')
    p.contours(); return p


HEROES = {'sword': sword, 'mage': mage, 'bard': bard, 'rogue': rogue}
