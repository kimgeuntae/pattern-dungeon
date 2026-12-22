"""Monsters: designed on a 48x48 grid facing LEFT (toward the hero); bosses reuse them at 64px+.
Frames: idle0, idle1 (squash / bob), attack (lunge left), hit (white flash)."""
from pixkit import Pix

FRAMES = ['idle0', 'idle1', 'attack', 'hit']


class Q:
    """Scaled drawing on a 48-unit design grid."""
    def __init__(self, size=48, ox=0, oy=0):
        self.k = size / 48; self.p = Pix(size, size); self.ox, self.oy = ox, oy

    def _x(self, v): return (v + self.ox) * self.k
    def _y(self, v): return (v + self.oy) * self.k
    def e(self, cx, cy, rx, ry, m, **a): return self.p.ellipse(self._x(cx), self._y(cy), rx * self.k, ry * self.k, m, **a)
    def r(self, x, y, w, h, m, base=1, bevel=True):
        return self.p.rect(round(self._x(x)), round(self._y(y)), max(1, round(w * self.k)), max(1, round(h * self.k)), m, base, bevel)
    def poly(self, pts, m, shade='cyl', base=1, bias=0.0): return self.p.poly([(self._x(a), self._y(b)) for a, b in pts], m, shade, base, bias)
    def ln(self, x0, y0, x1, y1, m, t=1, w=1, sh=False): return self.p.line(self._x(x0), self._y(y0), self._x(x1), self._y(y1), m, t, max(1, round(w * self.k)), sh)
    def dot(self, x, y, m, t=1, s=1):
        n = max(1, round(s * self.k))
        for j in range(n):
            for i in range(n): self.p.px(round(self._x(x)) + i, round(self._y(y)) + j, m, t)
    def eyes(self, pts, m='ink', hi=True, s=2):
        for x, y in pts:
            self.dot(x, y, m, 1, s)
            if hi and m == 'ink': self.dot(x, y, 'white', 1, 1)


def _pose(f):
    return {'b': 1 if f == 'idle1' else 0, 'ax': -3 if f == 'attack' else 0}


def slime(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    sq = 1 if f == 'idle1' else 0
    q.e(24 + ax, 38 + sq, 17 + sq, 10 - sq, 'lime', bias=.05)
    q.e(24 + ax, 33 + sq, 12, 9 - sq, 'lime', bias=.12)
    q.e(28 + ax, 37, 4, 3, 'green', flat=1)  # inner core
    q.e(16 + ax, 30 + sq, 3, 2, 'white', flat=0)
    q.eyes([(17 + ax, 34 + sq), (24 + ax, 34 + sq)], s=3)
    q.ln(19 + ax, 40, 23 + ax, 40, 'mouth', 1, 1)
    q.e(36 + ax, 46, 3, 1.5, 'lime', flat=1)
    if boss: q.poly([(16 + ax, 24 + sq), (32 + ax, 24 + sq), (34 + ax, 16), (29 + ax, 21), (24 + ax, 14), (19 + ax, 21), (14 + ax, 16)], 'gold', 'cyl')


def goblin(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.r(18 + ax // 2, 38, 5, 9, 'leather'); q.r(26 + ax // 2, 38, 5, 9, 'leather')
    q.poly([(15 + ax, 27 - b), (33 + ax, 27 - b), (34, 40), (14, 40)], 'brown', 'cyl')
    q.r(14, 36, 21, 2, 'leather', 0, False)
    # club arm
    if f == 'attack': q.ln(14 + ax, 30, 3, 22, 'wood', 1, 4, True); q.e(4, 21, 4, 4, 'wood')
    else: q.ln(13, 32 - b, 9, 14 - b, 'wood', 1, 4, True); q.e(9, 13 - b, 4, 4.5, 'wood')
    q.e(13 + ax, 32 - b, 3, 3, 'lime')
    # head with big ears
    q.poly([(16 + ax, 15 - b), (3 + ax, 9 - b), (15 + ax, 20 - b)], 'lime', 'flat', 1)
    q.poly([(32 + ax, 15 - b), (44 + ax, 8 - b), (33 + ax, 20 - b)], 'lime', 'flat', 1)
    q.e(24 + ax, 18 - b, 10, 9, 'lime', bias=.1)
    q.eyes([(18 + ax, 16 - b), (24 + ax, 16 - b)], 'eyeY', False, 3)
    q.dot(18 + ax, 17 - b, 'ink', 1, 1); q.dot(24 + ax, 17 - b, 'ink', 1, 1)
    q.ln(17 + ax, 23 - b, 26 + ax, 23 - b, 'mouth', 1, 1); q.dot(18 + ax, 22 - b, 'white'); q.dot(24 + ax, 22 - b, 'white')
    if boss: q.poly([(17 + ax, 10 - b), (31 + ax, 10 - b), (32 + ax, 3), (27 + ax, 7), (24 + ax, 1), (21 + ax, 7), (16 + ax, 3)], 'gold', 'cyl')


def skel(q, f, boss=False, pal=('bone', 'steel', 'red')):
    bone, arm, acc = pal
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.ln(21 + ax // 2, 36, 20, 46, bone, 2, 2); q.ln(28 + ax // 2, 36, 29, 46, bone, 2, 2)
    q.r(17, 44, 6, 3, arm); q.r(26, 44, 6, 3, arm)
    q.poly([(16 + ax, 22 - b), (33 + ax, 22 - b), (31 + ax, 37), (18 + ax, 37)], arm, 'cyl')
    for y in (26, 29, 32): q.ln(19 + ax, y - b, 30 + ax, y - b, 'black', 0, 1)
    q.r(18 + ax, 35, 13, 3, 'leather', 1, False)
    # sword
    if f == 'attack': q.ln(15 + ax, 28, 1, 24, 'steel', 2, 2, True)
    else: q.ln(37, 33 - b, 41, 10 - b, 'steel', 2, 2, True); q.ln(34, 31 - b, 40, 31 - b, 'gold', 2, 2)
    # shield (front, toward hero)
    q.e(14 + ax, 31 - b, 7, 8, arm, bias=.05); q.e(14 + ax, 31 - b, 3, 3.5, acc)
    # skull
    q.e(25 + ax, 13 - b, 9, 9, bone, bias=.2)
    q.r(19 + ax, 18 - b, 11, 5, bone, 1)
    q.e(21 + ax, 13 - b, 2.6, 3, 'black', flat=0); q.e(28 + ax, 13 - b, 2.6, 3, 'black', flat=0)
    q.dot(21 + ax, 13 - b, 'eyeR'); q.dot(28 + ax, 13 - b, 'eyeR')
    for x in (21, 23, 25, 27): q.dot(x + ax, 20 - b, 'black', 0)
    q.poly([(18 + ax, 6 - b), (32 + ax, 6 - b), (31 + ax, 9 - b), (19 + ax, 9 - b)], arm, 'cyl')  # helm band
    q.poly([(28 + ax, 6 - b), (36 + ax, 1 - b), (41 + ax, 4 - b), (33 + ax, 8 - b)], acc, 'vert')  # plume
    if boss: q.poly([(18 + ax, 5 - b), (31 + ax, 5 - b), (32 + ax, -2 - b), (28 + ax, 2 - b), (25 + ax, -4 - b), (22 + ax, 2 - b), (17 + ax, -2 - b)], 'gold', 'cyl')


def spider(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    for i, (x0, x1, yk) in enumerate(((16, 4, 30), (19, 7, 36), (29, 41, 30), (32, 45, 36))):
        q.ln(x0 + ax, 32 - b, x1 + ax, yk - 6 - b, 'black', 2, 2); q.ln(x1 + ax, yk - 6 - b, x1 + ax - (2 if x1 < 24 else -2), 46, 'black', 1, 2)
    q.e(31 + ax, 30 - b, 12, 10, 'purple', bias=.05)
    q.poly([(28 + ax, 25 - b), (34 + ax, 25 - b), (31 + ax, 33 - b)], 'lime', 'flat', 2)  # poison mark
    q.e(17 + ax, 33 - b, 8, 7, 'black', bias=.15)
    q.eyes([(12 + ax, 31 - b), (15 + ax, 30 - b), (18 + ax, 31 - b), (14 + ax, 33 - b)], 'eyeR', False, 2)
    q.ln(11 + ax, 38 - b, 10 + ax, 41 - b, 'bone', 2, 1); q.ln(15 + ax, 38 - b, 15 + ax, 41 - b, 'bone', 2, 1)
    if boss: q.e(31 + ax, 22 - b, 6, 2, 'ice', flat=2)


def mimic(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    op = 6 if f == 'attack' else (2 if f == 'idle1' else 0)
    q.r(8 + ax, 28, 32, 18, 'wood', 1)
    for x in (8, 22, 36): q.r(x + ax, 28, 4, 18, 'gold', 1)
    q.e(24 + ax, 30 - op / 2, 15, 4 + op / 2, 'mouth', flat=0)
    q.poly([(8 + ax, 26 - op), (40 + ax, 26 - op), (38 + ax, 15 - op), (10 + ax, 15 - op)], 'wood', 'vert')
    for x in (8, 22, 36): q.r(x + ax, 16 - op, 4, 11, 'gold', 1)
    for i in range(6):
        q.poly([(11 + i * 5 + ax, 26 - op), (15 + i * 5 + ax, 26 - op), (13 + i * 5 + ax, 30 - op)], 'bone', 'flat', 2)
        q.poly([(11 + i * 5 + ax, 32), (15 + i * 5 + ax, 32), (13 + i * 5 + ax, 28)], 'bone', 'flat', 2)
    q.poly([(16 + ax, 31), (8 + ax, 38 + op), (14 + ax, 36)], 'red', 'flat', 2)
    q.e(24 + ax, 21 - op, 3, 3, 'eyeY', flat=0); q.dot(23 + ax, 21 - op, 'ink', 1, 2)
    if boss: q.e(24 + ax, 12 - op, 6, 2, 'gold', flat=2)


def ghost(q, f, boss=False):
    b, ax = (2 if f == 'idle1' else 0), _pose(f)['ax']
    q.poly([(12 + ax, 22 - b), (36 + ax, 22 - b), (40 + ax, 40 - b), (35 + ax, 44 - b), (31 + ax, 40 - b), (26 + ax, 45 - b), (21 + ax, 40 - b), (16 + ax, 44 - b), (11 + ax, 38 - b)], 'ice', 'cyl', bias=.15)
    q.e(24 + ax, 20 - b, 12, 12, 'ice', bias=.2)
    q.e(19 + ax, 19 - b, 3, 4, 'blue', flat=0); q.e(27 + ax, 19 - b, 3, 4, 'blue', flat=0)
    q.dot(19 + ax, 19 - b, 'white'); q.dot(27 + ax, 19 - b, 'white')
    q.e(23 + ax, 27 - b, 2, 3, 'blue', flat=0)
    q.poly([(12 + ax, 28 - b), (5 + ax, 32 - b), (12 + ax, 33 - b)], 'ice', 'flat', 2)
    if boss: q.e(24 + ax, 6 - b, 8, 2, 'ice', flat=3)


def dmage(q, f, boss=False, robe='purple', orb='eyeC'):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.ln(38, 46, 38, 12 - b, 'wood', 1, 2, True); q.e(38, 9 - b, 4, 4, robe); q.e(38, 9 - b, 2, 2, orb, flat=0)
    q.poly([(16 + ax, 22 - b), (32 + ax, 22 - b), (37, 47), (11, 47)], robe, 'cyl')
    q.r(14, 44, 22, 3, 'gold', 1, False); q.r(23 + ax, 23 - b, 2, 21, 'gold', 1, False)
    q.e(24 + ax, 15 - b, 10, 10, robe, bias=.05)  # hood
    q.poly([(24 + ax, 6 - b), (30 + ax, -2 - b), (32 + ax, 8 - b)], robe, 'flat', 1)
    q.e(21 + ax, 17 - b, 6, 5.5, 'black', flat=0)
    q.eyes([(18 + ax, 17 - b), (22 + ax, 17 - b)], orb if orb != 'eyeC' else 'eyeR', False, 2)
    if f == 'attack':
        q.e(8, 26, 5, 5, robe, flat=2); q.e(8, 26, 3, 3, orb, flat=0)
        for x, y in ((3, 20), (12, 19), (2, 31)): q.dot(x, y, orb)
    q.e(13 + ax, 29 - b, 3, 3, 'pale')
    if boss: q.poly([(17 + ax, 6 - b), (29 + ax, 6 - b), (30 + ax, 0 - b), (26 + ax, 3 - b), (23 + ax, -2 - b), (20 + ax, 3 - b), (16 + ax, 0 - b)], 'gold', 'cyl')


def vamp(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.poly([(12 + ax, 20 - b), (36 + ax, 20 - b), (44, 46), (4, 46)], 'red', 'cyl', bias=-.1)  # cape inner
    q.poly([(30 + ax, 20 - b), (38 + ax, 18 - b), (46, 47), (36, 47)], 'black', 'cyl')
    q.poly([(17 + ax, 22 - b), (31 + ax, 22 - b), (33, 47), (15, 47)], 'black', 'cyl', bias=.1)
    q.poly([(21 + ax, 22 - b), (27 + ax, 22 - b), (24 + ax, 30 - b)], 'white', 'flat', 0)
    q.dot(24 + ax, 24 - b, 'red', 2)
    q.poly([(12 + ax, 18 - b), (16 + ax, 13 - b), (16 + ax, 22 - b)], 'black', 'flat', 2)  # collar
    q.poly([(36 + ax, 18 - b), (32 + ax, 13 - b), (32 + ax, 22 - b)], 'black', 'flat', 2)
    q.e(24 + ax, 13 - b, 8, 8.5, 'pale', bias=.15)
    q.poly([(16 + ax, 10 - b), (32 + ax, 10 - b), (32 + ax, 6 - b), (24 + ax, 3 - b), (16 + ax, 6 - b), (24 + ax, 13 - b)], 'hairK', 'flat', 2)
    q.eyes([(19 + ax, 13 - b), (25 + ax, 13 - b)], 'eyeR', False, 2)
    q.dot(20 + ax, 18 - b, 'white'); q.dot(24 + ax, 18 - b, 'white')
    if boss: q.poly([(17 + ax, 4 - b), (31 + ax, 4 - b), (32 + ax, -3 - b), (28 + ax, 1 - b), (24 + ax, -5 - b), (20 + ax, 1 - b), (16 + ax, -3 - b)], 'gold', 'cyl')


def golem(q, f, boss=False, rock='stone', core='eyeC'):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.r(12 + ax // 2, 36, 9, 11, rock); q.r(28 + ax // 2, 36, 9, 11, rock)
    q.r(8 + ax, 16 - b, 32, 22, rock)
    q.r(4 + ax + (ax), 18 - b, 8, 18, rock); q.r(37 + ax, 18 - b, 8, 16, rock)
    q.e(4 + ax * 2, 37 - b, 5, 4, rock)
    q.e(24 + ax, 27 - b, 4, 4, core, flat=0); q.e(24 + ax, 27 - b, 2, 2, 'white', flat=0)
    for x0, y0, x1, y1 in ((10, 22, 16, 25), (30, 30, 36, 33), (20, 34, 26, 36)): q.ln(x0 + ax, y0 - b, x1 + ax, y1 - b, rock, 0, 1)
    q.r(14 + ax, 6 - b, 20, 12, rock, 2)
    q.r(17 + ax, 10 - b, 4, 2, core, 1, False); q.r(25 + ax, 10 - b, 4, 2, core, 1, False)
    for x in (10, 13, 35, 38): q.dot(x + ax, 16 - b, 'lime', 2)
    if boss: q.r(12 + ax, 3 - b, 24, 3, 'gold', 1)


def mino(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.r(15 + ax // 2, 36, 7, 11, 'brown'); q.r(27 + ax // 2, 36, 7, 11, 'brown'); q.r(14, 44, 8, 3, 'black'); q.r(27, 44, 8, 3, 'black')
    q.poly([(11 + ax, 18 - b), (37 + ax, 18 - b), (35 + ax, 38), (13 + ax, 38)], 'brown', 'cyl')
    q.r(12 + ax, 33, 24, 4, 'leather', 1)
    # axe
    if f == 'attack': q.ln(12 + ax, 26, 0, 14, 'wood', 1, 3, True); q.poly([(0, 6), (7, 10), (3, 21), (-3, 17)], 'steel', 'cyl')
    else: q.ln(40, 44, 42, 8 - b, 'wood', 1, 3, True); q.poly([(42, 6 - b), (48, 9 - b), (48, 22 - b), (42, 18 - b)], 'steel', 'cyl')
    q.e(37 + ax, 24 - b, 4, 6, 'brown')
    # head
    q.e(22 + ax, 13 - b, 9, 8, 'brown', bias=.1)
    q.e(16 + ax, 17 - b, 5, 4, 'bone', bias=.1)
    q.e(14 + ax, 20 - b, 2.5, 2.5, 'gold', flat=2); q.e(14 + ax, 20 - b, 1.2, 1.2, 'brown', flat=0)
    q.poly([(14 + ax, 8 - b), (6 + ax, 6 - b), (3 + ax, -1 - b), (9 + ax, 3 - b), (16 + ax, 5 - b)], 'bone', 'vert')
    q.poly([(28 + ax, 8 - b), (36 + ax, 5 - b), (39 + ax, -2 - b), (33 + ax, 3 - b), (26 + ax, 5 - b)], 'bone', 'vert')
    q.eyes([(17 + ax, 11 - b), (23 + ax, 11 - b)], 'eyeR', False, 2)
    if boss: q.r(19 + ax, 2 - b, 8, 2, 'gold', 2)


def assn(q, f, boss=False):
    b, ax = _pose(f)['b'], (-5 if f == 'attack' else 0)
    q.ln(21 + ax, 36, 17 + ax, 46, 'black', 2, 3); q.ln(28 + ax, 36, 32 + ax, 46, 'black', 2, 3)
    q.poly([(16 + ax, 20 - b), (32 + ax, 20 - b), (31 + ax, 37), (17 + ax, 37)], 'black', 'cyl', bias=.12)
    q.r(17 + ax, 31, 15, 2, 'red', 1, False)
    q.poly([(30 + ax, 19 - b), (44 + ax, 24 + b), (42 + ax, 27 + b), (30 + ax, 23 - b)], 'red', 'flat', 1)  # scarf tail
    if f == 'attack':
        q.ln(16 + ax, 26, 2, 22, 'steel', 2, 2, True); q.ln(18 + ax, 30, 4, 34, 'steel', 2, 2, True)
    else:
        q.ln(14, 28 - b, 7, 20 - b, 'steel', 2, 2, True); q.ln(34, 29 - b, 41, 22 - b, 'steel', 2, 2, True)
    q.e(24 + ax, 12 - b, 8, 8.5, 'black', bias=.15)
    q.r(16 + ax, 10 - b, 14, 4, 'pale', 1, False)
    q.eyes([(18 + ax, 11 - b), (23 + ax, 11 - b)], 'ink', True, 2)
    q.r(16 + ax, 4 - b, 16, 2, 'red', 1, False)
    if boss: q.dot(22 + ax, 0 - b, 'gold', 2, 3)


def lich(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    q.poly([(14 + ax, 20 - b), (34 + ax, 20 - b), (39, 47), (9, 47)], 'purple', 'cyl', bias=-.05)
    q.poly([(9, 47), (39, 47), (37, 42), (11, 42)], 'teal', 'flat', 1)
    q.r(22 + ax, 21 - b, 4, 21, 'gold', 1, False)
    q.e(24 + ax, 21 - b, 11, 4, 'black', flat=1)
    q.e(24 + ax, 13 - b, 8, 8, 'bone', bias=.2); q.r(19 + ax, 17 - b, 10, 4, 'bone', 1)
    q.e(21 + ax, 12 - b, 2.5, 2.5, 'black', flat=0); q.e(27 + ax, 12 - b, 2.5, 2.5, 'black', flat=0)
    q.dot(21 + ax, 12 - b, 'eyeG'); q.dot(27 + ax, 12 - b, 'eyeG')
    q.poly([(15 + ax, 7 - b), (33 + ax, 7 - b), (34 + ax, -1 - b), (29 + ax, 3 - b), (24 + ax, -3 - b), (19 + ax, 3 - b), (14 + ax, -1 - b)], 'gold', 'cyl')
    q.dot(24 + ax, 2 - b, 'eyeG', 1, 2)
    ox, oy = (7, 24) if f != 'attack' else (2, 22)
    q.e(ox, oy - b, 5, 5, 'teal', bias=.2); q.e(ox, oy - b, 2.5, 2.5, 'eyeG', flat=0)
    q.e(12 + ax, 29 - b, 3, 3, 'bone')
    if boss: q.e(24 + ax, 33, 6, 2, 'teal', flat=3)


def reaper(q, f, boss=False):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    if f == 'attack': q.ln(16 + ax, 24, 4, 46, 'wood', 1, 2, True); q.poly([(4, 46), (-4, 30), (6, 38)], 'steel', 'cyl')
    else:
        q.ln(39, 47, 39, 3 - b, 'wood', 1, 2, True)
        q.poly([(39, 2 - b), (20, 0 - b), (8, 9 - b), (22, 4 - b), (39, 6 - b)], 'steel', 'vert')
    q.poly([(14 + ax, 16 - b), (34 + ax, 16 - b), (40, 47), (36, 44), (32, 47), (26, 44), (20, 47), (14, 44), (8, 47)], 'black', 'cyl', bias=.12)
    q.e(24 + ax, 13 - b, 10, 10, 'black', bias=.15)
    q.e(22 + ax, 15 - b, 6, 6.5, 'black', flat=0)
    q.e(22 + ax, 16 - b, 4.5, 5, 'bone', bias=.2)
    q.dot(20 + ax, 15 - b, 'eyeR'); q.dot(24 + ax, 15 - b, 'eyeR')
    q.e(15 + ax, 30 - b, 2.5, 2.5, 'bone')
    if boss: q.e(24 + ax, 2 - b, 9, 2, 'eyeR', flat=0)


def dragon(q, f, boss=True):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    w = 3 if f == 'idle1' else 0
    q.poly([(30, 22 - b), (46, 2 + w), (47, 14 + w), (43, 20), (47, 26), (38, 26)], 'red', 'vert', bias=-.1)  # far wing
    q.ln(30, 40, 46, 46, 'red', 1, 4, True); q.poly([(44, 42), (48, 40), (48, 47)], 'gold', 'flat', 2)  # tail
    q.e(30, 34 - b, 13, 10, 'red', bias=.05)
    q.e(27, 38 - b, 8, 5, 'gold', bias=.1)  # belly
    q.r(22, 40, 6, 7, 'red'); q.r(33, 40, 6, 7, 'red')
    q.poly([(22 + ax, 30 - b), (15 + ax, 15 - b), (21 + ax, 13 - b), (27 + ax, 27 - b)], 'red', 'cyl')  # neck
    q.e(13 + ax, 13 - b, 8, 6, 'red', bias=.1)
    q.e(6 + ax, 16 - b, 6, 4, 'red', bias=.1)
    q.poly([(16 + ax, 8 - b), (22 + ax, 1 - b), (19 + ax, 9 - b)], 'bone', 'flat', 2)
    q.poly([(11 + ax, 8 - b), (14 + ax, 0 - b), (14 + ax, 8 - b)], 'bone', 'flat', 2)
    q.e(11 + ax, 12 - b, 2, 1.6, 'eyeY', flat=0); q.dot(10 + ax, 12 - b, 'ink')
    q.dot(2 + ax, 15 - b, 'ink'); q.ln(1 + ax, 18 - b, 9 + ax, 19 - b, 'mouth', 1, 1)
    q.poly([(32, 26 - b), (20, 0 + w), (16, 12 + w), (22, 18), (18, 24), (28, 30)], 'red', 'vert')  # near wing
    for x in (22, 26): q.ln(x, 6 + w, 28, 26 - b, 'red', 0, 1)
    if f == 'attack':
        q.poly([(1 + ax, 17), (-6, 10), (-6, 28)], 'fire', 'cyl'); q.e(-2, 18, 3, 3, 'fire', flat=3)


def eye(q, f, boss=True):
    b = 2 if f == 'idle1' else 0; ax = _pose(f)['ax']
    for i, (x1, y1) in enumerate(((6, 44), (16, 47), (32, 47), (42, 44), (46, 34))):
        q.ln(24 + ax, 30 - b, x1, y1 - (b if i % 2 else 0), 'purple', 1, 3, True)
    q.e(24 + ax, 22 - b, 17, 17, 'pale', bias=.15)
    q.e(21 + ax, 22 - b, 9, 9, 'purple', bias=.1)
    q.e(19 + ax, 22 - b, 4, 6, 'ink', flat=0); q.dot(16 + ax, 18 - b, 'white', 1, 2)
    for x0, y0, x1, y1 in ((32, 12, 38, 16), (33, 30, 38, 28), (10, 10, 14, 14)): q.ln(x0 + ax, y0 - b, x1 + ax, y1 - b, 'red', 2, 1)
    if f == 'attack': q.ln(10, 22 - b, -8, 22 - b, 'eyeR', 1, 3)


def overlord(q, f, boss=True):
    b, ax = _pose(f)['b'], _pose(f)['ax']
    w = 2 if f == 'idle1' else 0
    for sx in (1, -1):  # bat wings behind
        cx = 24 + sx * 6
        q.poly([(cx, 20 - b), (24 + sx * 23, 4 - w), (24 + sx * 22, 14), (24 + sx * 17, 12), (24 + sx * 18, 22), (24 + sx * 12, 20), (cx, 30)], 'black', 'vert', bias=.1)
    q.poly([(14 + ax, 20 - b), (34 + ax, 20 - b), (40, 47), (8, 47)], 'red', 'cyl', bias=-.08)
    q.poly([(17 + ax, 20 - b), (31 + ax, 20 - b), (30 + ax, 38), (18 + ax, 38)], 'black', 'cyl', bias=.15)
    q.e(24 + ax, 27 - b, 3, 3, 'eyeR', flat=0)
    for x in (16, 32): q.e(x + ax, 21 - b, 5, 3.5, 'gold')
    q.e(24 + ax, 13 - b, 8, 8.5, 'black', bias=.2)
    q.poly([(17 + ax, 9 - b), (9 + ax, 4 - b), (6 + ax, -4 - b), (13 + ax, 1 - b), (19 + ax, 5 - b)], 'bone', 'vert')
    q.poly([(31 + ax, 9 - b), (39 + ax, 4 - b), (42 + ax, -4 - b), (35 + ax, 1 - b), (29 + ax, 5 - b)], 'bone', 'vert')
    q.poly([(18 + ax, 6 - b), (30 + ax, 6 - b), (31 + ax, 1 - b), (27 + ax, 3 - b), (24 + ax, -2 - b), (21 + ax, 3 - b), (17 + ax, 1 - b)], 'gold', 'cyl')
    q.eyes([(19 + ax, 13 - b), (26 + ax, 13 - b)], 'eyeR', False, 2)
    q.ln(20 + ax, 18 - b, 27 + ax, 18 - b, 'eyeR', 1, 1)
    if f == 'attack':
        q.e(6, 30, 6, 6, 'fire', bias=.1); q.e(6, 30, 3, 3, 'fire', flat=3)
    else:
        q.ln(38, 47, 38, 10 - b, 'gold', 1, 2, True); q.e(38, 8 - b, 3, 3, 'eyeR', flat=0)


MONSTERS = {'slime': slime, 'goblin': goblin, 'skel': skel, 'spider': spider, 'mimic': mimic, 'ghost': ghost,
            'dmage': dmage, 'vamp': vamp, 'golem': golem, 'mino': mino, 'assn': assn, 'lich': lich, 'reaper': reaper}
KR = {'slime': '슬라임', 'goblin': '고블린', 'skel': '해골 기사', 'spider': '독거미', 'mimic': '미믹', 'ghost': '유령', 'dmage': '흑마법사',
      'vamp': '흡혈귀', 'golem': '골렘', 'mino': '미노타우로스', 'assn': '암살자', 'lich': '리치', 'reaper': '사신'}

# 10 bosses (every 5F) — reuse designs at larger size with boss accents / palette swaps
BOSSES = [
    ('해골 군주', lambda q, f: skel(q, f, True, ('bone', 'gold', 'red'))),
    ('거대 독거미', lambda q, f: spider(q, f, True)),
    ('심연의 마법사', lambda q, f: dmage(q, f, True, 'blue', 'eyeC')),
    ('미노타우로스', lambda q, f: mino(q, f, True)),
    ('고대 드래곤', lambda q, f: dragon(q, f)),
    ('리치 킹', lambda q, f: lich(q, f, True)),
    ('죽음의 사신', lambda q, f: reaper(q, f, True)),
    ('심연의 기사', lambda q, f: skel(q, f, True, ('ice', 'purple', 'ice'))),
    ('혼돈의 눈', lambda q, f: eye(q, f)),
    ('던전의 지배자', lambda q, f: overlord(q, f)),
]


def render(fn, f, size=48, pad=6):
    q = Q(size, ox=pad * 48 / size if size > 48 else 0)
    q = Q(size)
    fn(q, f)
    q.p.contours()
    return q.p.image(flash=(f == 'hit'))
