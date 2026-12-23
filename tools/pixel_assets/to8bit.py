"""to8bit.py — v6.0 8-bit pass over every raster asset.

Each image is reduced by an integer factor (chunky pixels), snapped to the
NES 2C02 palette (optionally with 4x4 Bayer ordered dithering), alpha is made
binary, then scaled back up with nearest-neighbour to the ORIGINAL size so all
atlas coordinates in the game stay valid.

Originals are kept in tools/pixel_assets/src/orig8/ (copied on first run), so
the pass is repeatable: it always starts from the originals.
Run: PYTHONPATH=<pillow> python3 tools/pixel_assets/to8bit.py
"""
import os, shutil, glob
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
ORIG = os.path.join(HERE, 'src', 'orig8')

NES = """7c7c7c 0000fc 0000bc 4428bc 940084 a80020 a81000 881400 503000 007800 006800 005800 004058 000000
bcbcbc 0078f8 0058f8 6844fc d800cc e40058 f83800 e45c10 ac7c00 00b800 00a800 00a844 008888
f8f8f8 3cbcfc 6888fc 9878f8 f878f8 f85898 f87858 fca044 f8b800 b8f818 58d854 58f898 00e8d8 787878
fcfcfc a4e4fc b8b8f8 d8b8f8 f8b8f8 f8a4c0 f0d0b0 fce0a8 f8d878 d8f878 b8f8b8 b8f8d8 00fcfc f8d8f8
1c1428 2c1c3c 3c2448 582c3c 2a2a4a""".split()
# the last row adds a few deep night tones (still 8-bit-flat) so dark scenes do not collapse to pure black
PAL = [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in NES]
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

_cache = {}
def nearest(r, g, b):
    k = (r >> 2, g >> 2, b >> 2)
    v = _cache.get(k)
    if v is None:
        best, bd = None, 1e18
        for p in PAL:
            rm = (r + p[0]) / 2
            d = (2 + rm / 256) * (r - p[0]) ** 2 + 4 * (g - p[1]) ** 2 + (2 + (255 - rm) / 256) * (b - p[2]) ** 2
            if d < bd: bd, best = d, p
        v = _cache[k] = best
    return v

def convert(src, dst, factor, dither):
    im = Image.open(src).convert('RGBA')
    W, H = im.size
    sm = im.resize((max(1, W // factor), max(1, H // factor)), Image.BOX) if factor > 1 else im
    px = sm.load(); w, h = sm.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 128: px[x, y] = (0, 0, 0, 0); continue
            if dither:
                o = (BAYER[y & 3][x & 3] - 7.5) * 2.4
                r, g, b = (max(0, min(255, int(c + o))) for c in (r, g, b))
            px[x, y] = nearest(r, g, b) + (255,)
    out = sm.resize((W, H), Image.NEAREST) if factor > 1 else sm
    ext = os.path.splitext(dst)[1].lower()
    if ext == '.webp': out.save(dst, 'WEBP', lossless=True)
    else: out.save(dst, optimize=True)

JOBS = [
    ('assets/title.webp', 4, True),
    ('assets/ruins.webp', 4, True),
    ('assets/heroes.webp', 3, False), ('assets/party.webp', 3, False), ('assets/villagers.webp', 3, False),
    ('assets/beasts.webp', 3, False), ('assets/depths.webp', 3, False),
    ('assets/champions.webp', 4, False), ('assets/lords.webp', 4, False),
    ('assets/vside_far.png', 1, True), ('assets/vside_mid.png', 1, False), ('assets/vside_main.png', 1, False),
    ('assets/walk.png', 1, False),
] + [(os.path.relpath(f, ROOT), 1, os.path.basename(f).startswith('bg_')) for f in sorted(glob.glob(os.path.join(ROOT, 'assets/pixel-v2/*.png')))]

if __name__ == '__main__':
    os.makedirs(ORIG, exist_ok=True)
    for rel, f, d in JOBS:
        src = os.path.join(ROOT, rel)
        keep = os.path.join(ORIG, rel.replace('assets/', '').replace('/', '__'))
        if not os.path.exists(keep): shutil.copy2(src, keep)
        convert(keep, src, f, d)
        print('8bit', rel)
