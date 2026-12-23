"""Pack Blender renders (tools/blender/out) into the game's assets (Pillow only).

  walk.png       9x19 cells of 48x64, 1px dark outline, binary alpha
  battle_party.png 6x6 cells of 64x64 battle poses (idle0, idle1, wind, strike, hurt, cheer)
  vside_main.png quantized street layer (binary alpha)
  vside_far.png  sky gradient + mountains + clouds (opaque)
  vside_mid.png  hills layer (binary alpha)
  vside_nrm.png  image-space normals (y down)         <- main_nrm (Blender camera z is forward: B flipped)
  vside_mat.png  R roughness, G emissive, B water code <- main_rough / main_emit / main_water
  vside_aoh.png  R AO, G height, B metal               <- main_AO / main_hgt / main_metal
Run: python3 tools/blender/post.py   (from the repo root)
"""
import os, sys
from PIL import Image, ImageFilter, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools/blender/out')
DST = os.path.join(ROOT, 'assets')
OUTLINE = (43, 29, 46, 255)
HEROES = ['sword', 'mage', 'bard', 'rogue', 'monk', 'alchemist']


def binary_alpha(im, t=110):
    r, g, b, a = im.split()
    return Image.merge('RGBA', (r, g, b, a.point(lambda v: 255 if v >= t else 0)))


def outline(im):
    im = binary_alpha(im)
    w, h = im.size; px = im.load()
    out = im.copy(); op = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3]: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and px[xx, yy][3]:
                    op[x, y] = OUTLINE; break
    return out


def quant(im, colors):
    a = im.split()[3].point(lambda v: 255 if v >= 128 else 0)
    q = im.convert('RGB').quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    q.putalpha(a)
    return q


def walk_sheet():
    out = Image.new('RGBA', (9 * 48, 19 * 64), (0, 0, 0, 0))
    d = os.path.join(SRC, 'chibi')
    for ci, k in enumerate(HEROES):
        for dr in range(3):
            for f in range(9):
                p = os.path.join(d, '%s_d%d_f%d.png' % (k, dr, f))
                out.alpha_composite(outline(Image.open(p).convert('RGBA')), (f * 48, (ci * 3 + dr) * 64))
    for ni in range(6):
        p = os.path.join(d, 'npc%d_d0_f0.png' % ni)
        out.alpha_composite(outline(Image.open(p).convert('RGBA')), (ni * 48, 18 * 64))
    out.save(os.path.join(DST, 'walk.png'), optimize=True)


BATTLE_FRAMES = ['idle0', 'idle1', 'wind', 'strike', 'hurt', 'cheer']


def battle_sheet():
    """assets/battle_party.png: rows = heroes, columns = BATTLE_FRAMES, 64x64, facing right"""
    out = Image.new('RGBA', (6 * 64, 6 * 64), (0, 0, 0, 0))
    d = os.path.join(SRC, 'chibi')
    for ci, k in enumerate(HEROES):
        for fi, fr in enumerate(BATTLE_FRAMES):
            im = ImageOps.mirror(Image.open(os.path.join(d, 'battle_%s_%s.png' % (k, fr))).convert('RGBA'))
            out.alpha_composite(outline(im), (fi * 64, ci * 64))
    out.save(os.path.join(DST, 'battle_party.png'), optimize=True)


def sky(w, h):
    top, bot = (86, 176, 240), (206, 238, 255)
    im = Image.new('RGB', (w, h)); px = im.load()
    for y in range(h):
        t = min(1, y / (h * .62)); t = round(t * 10) / 10          # banded, pixel-art style gradient
        c = tuple(int(top[k] + (bot[k] - top[k]) * t) for k in range(3))
        for x in range(w): px[x, y] = c
    return im


def layers():
    main = quant(Image.open(os.path.join(SRC, 'main_beauty.png')).convert('RGBA'), 128)
    main.save(os.path.join(DST, 'vside_main.png'), optimize=True)
    mid = quant(Image.open(os.path.join(SRC, 'mid_beauty.png')).convert('RGBA'), 48)
    mid.save(os.path.join(DST, 'vside_mid.png'), optimize=True)
    far = Image.open(os.path.join(SRC, 'far_beauty.png')).convert('RGBA')
    bg = sky(*far.size).convert('RGBA'); bg.alpha_composite(binary_alpha(far))
    quant(bg, 40).convert('RGB').save(os.path.join(DST, 'vside_far.png'), optimize=True)
    return main


def gray(n):
    return Image.open(os.path.join(SRC, 'main_%s_0001.png' % n)).convert('L')


def maps(main):
    w, h = main.size
    alpha = main.split()[3]
    nr, ng, nb = Image.open(os.path.join(SRC, 'main_nrm_0001.png')).convert('RGB').split()
    nb = nb.point(lambda v: 255 - v)
    flat = Image.merge('RGB', (Image.new('L', (w, h), 128), Image.new('L', (w, h), 128), Image.new('L', (w, h), 255)))
    nrm = Image.composite(Image.merge('RGB', (nr, ng, nb)), flat, alpha)
    nrm.save(os.path.join(DST, 'vside_nrm.png'), optimize=True)
    zero = Image.new('L', (w, h), 0); full = Image.new('L', (w, h), 255)
    rough = Image.composite(gray('rough'), full, alpha)
    emit = Image.composite(gray('emit'), zero, alpha)
    water = Image.composite(gray('water'), zero, alpha)
    Image.merge('RGB', (rough, emit, water)).save(os.path.join(DST, 'vside_mat.png'), optimize=True)
    ao = gray('AO').point(lambda v: int(90 + v * (255 - 90) / 255))          # keep AO gentle
    ao = Image.composite(ao, full, alpha)
    hgt = Image.composite(gray('hgt'), zero, alpha)
    metal = Image.composite(gray('metal'), zero, alpha)
    Image.merge('RGB', (ao, hgt, metal)).save(os.path.join(DST, 'vside_aoh.png'), optimize=True)


if __name__ == '__main__':
    what = sys.argv[1:] or ['walk', 'battle', 'village']
    if 'walk' in what: walk_sheet(); print('walk.png')
    if 'battle' in what: battle_sheet(); print('battle_party.png')
    if 'village' in what: m = layers(); maps(m); print('village layers + maps')
