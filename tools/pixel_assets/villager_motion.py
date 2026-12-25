"""Animate the six 64px villagers: idle, walk and gesture rows of eight frames.

Needs Pillow and numpy. Reads assets/villagers/flat/idle.png and writes
assets/villagers/motion/. Pixels only ever move by whole steps, so nothing blurs.
"""
import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'assets/villagers'
OUT = ROOT / 'motion'
N, FRAMES = 64, 8
ROWS = [('idle', 140), ('walk', 100), ('gesture', 120)]
INK = (38, 8, 38, 255)
Y, X = np.mgrid[0:N, 0:N]

# Boxes are x0, y0, x1, y1 (exclusive).
# legs: near and far boxes; hip: row where the leg bends; stride: half step in px.
# neck / waist: rows that separate head, chest and hips.
# trail: loose cloth or hair as box, anchor edge, sway px.
# prop: boxes of the held item with its hand.
RIGS = {
    'bran': dict(legs=[(17, 43, 32, 59), (39, 53, 52, 59)], stride=8, neck=31, waist=41,
                 trail=[], prop=[(9, 4, 28, 20), (9, 20, 23, 25)], hem=0),
    'ethan': dict(legs=[(18, 55, 28, 59), (34, 54, 45, 59)], stride=6, neck=27, waist=40,
                 trail=[((8, 37, 19, 55), 'right', 2), ((11, 19, 24, 38), 'right', 1)],
                 prop=[(43, 18, 55, 33), (44, 32, 51, 59)], hem=1),
    'loen': dict(legs=[(17, 47, 30, 59), (35, 47, 47, 59)], stride=8, neck=28, waist=40,
                  trail=[((8, 31, 17, 54), 'right', 2), ((10, 5, 24, 22), 'right', 2)],
                  prop=[(44, 6, 54, 34), (42, 32, 48, 40), (41, 40, 45, 50)], hem=0),
    'mira': dict(legs=[(20, 54, 29, 59), (36, 55, 47, 59)], stride=6, neck=28, waist=38,
                 trail=[((14, 16, 24, 29), 'top', 1)], prop=[(44, 17, 56, 28), (41, 28, 56, 37)], hem=1),
    'lia': dict(legs=[(18, 54, 27, 59), (33, 54, 43, 59)], stride=6, neck=27, waist=41,
                trail=[((8, 27, 21, 46), 'right', 2), ((11, 16, 19, 28), 'right', 1)],
                prop=[(32, 27, 46, 41)], hem=1),
    'mu': dict(legs=[(15, 52, 25, 59), (36, 52, 48, 59)], stride=7, neck=26, waist=40,
               trail=[((6, 32, 15, 53), 'right', 2), ((10, 8, 21, 17), 'right', 1)],
               prop=[(43, 20, 55, 42)], hem=0),
}
# Closed eyes, painted as (x, y): source pixel to copy, or None for ink.
BLINK = {
    'bran': {(34, 18): (33, 18), (35, 18): (33, 18), (36, 18): (33, 18), (35, 19): None,
             (36, 19): None, (40, 18): (39, 18), (40, 19): None},
    'ethan': {(32, 20): None, (32, 21): (31, 21), (33, 21): (31, 21)},
    'loen': {(31, 22): (31, 23), (32, 22): (31, 23), (33, 22): (31, 23), (32, 23): None,
              (33, 23): None, (37, 22): (36, 22), (37, 23): None},
    'lia': {**{(x, 19): (34, 19) for x in (31, 32, 33)},
            **{(x, 20): (34, 20) for x in (31, 32, 33, 37)},
            **{(x, 21): None for x in (31, 32, 33, 37)}},
    'mu': {(x, y): None for x in range(32, 39) for y in (18, 19, 21)},
}


def box(b):
    x0, y0, x1, y1 = b
    return (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)


def rnd(a):
    return np.floor(np.asarray(a, float) + .5).astype(int)


def paste(dst, src, mask, dx, dy):
    """Draw the masked part of src, moved by a per-output-pixel offset."""
    sx, sy = X - rnd(dx), Y - rnd(dy)
    ok = (sx >= 0) & (sx < N) & (sy >= 0) & (sy < N)
    sx, sy = sx.clip(0, N-1), sy.clip(0, N-1)
    ok &= mask[sy, sx] & (src[sy, sx, 3] > 0)
    dst[ok] = src[sy, sx][ok]


def shaded(src):
    """Darken a limb using only colours the sprite already has."""
    pal = np.unique(src[src[..., 3] > 0][:, :3], axis=0).astype(int)
    out = src.copy()
    for y, x in np.argwhere(src[..., 3] > 0):
        if src[y, x, :3].sum(dtype=int) < 170:  # keep the outline
            continue
        want = src[y, x, :3] * np.array([.74, .70, .80])
        out[y, x, :3] = pal[((pal - want) ** 2).sum(1).argmin()]
    return out


def leg(dst, src, b, dx, lift):
    x0, y0, x1, y1 = b
    ankle, top = 55, min(y0, 47)
    part = src.copy()
    part[~box(b)] = 0
    for y in range(top, y0):  # shin hidden by the hem until the leg swings
        part[y] = part[y0]
        if part[y0+1, x0:x1, 3].sum() > part[y0, x0:x1, 3].sum():
            part[y] = part[y0+1]
    t = ((Y - top) / (ankle - top)).clip(0, 1)
    paste(dst, part, box((x0, top, x1, y1)), dx * (.45 + .55 * t), -lift * t)


def sway(rig, phase, gain):
    dx, dy = np.zeros((N, N)), np.zeros((N, N))
    for b, anchor, amount in rig['trail']:
        x0, y0, x1, y1 = b
        w = (x1 - 1 - X) / (x1 - x0) if anchor == 'right' else (Y - y0) / (y1 - y0)
        wave = amount * gain * w * np.sin(phase - w * 1.8) * box(b)
        if anchor == 'right':
            dy += wave
        else:
            dx += wave
    return dx, dy


def tidy(im, source):
    """Fill seams opened between parts, drop specks, close the outline."""
    solid = im[..., 3] > 0
    outside = np.zeros((N+2, N+2), bool)
    free = np.pad(~solid, 1, constant_values=True)
    outside[0] = True
    while True:
        g = outside.copy()
        g[1:] |= outside[:-1]; g[:-1] |= outside[1:]
        g[:, 1:] |= outside[:, :-1]; g[:, :-1] |= outside[:, 1:]
        g &= free
        if (g == outside).all():
            break
        outside = g
    near = np.zeros((N, N), bool)
    was = source[..., 3] > 0
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            near |= ~np.roll(was, (oy, ox), (0, 1))
    im[~solid & ~outside[1:-1, 1:-1] & ~near] = INK
    solid = np.pad(im[..., 3] > 0, 1)
    count = sum(np.roll(solid, s, (0, 1)) for s in
                [(a, b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b])[1:-1, 1:-1]
    im[count < 2] = 0
    solid = im[..., 3] > 0
    rim = was & near & (source[..., :3].astype(int).sum(2) < 380)
    line = {tuple(c) for c in source[rim][:, :3]} | {INK[:3]}
    light = solid & ~np.array([[tuple(c) in line for c in row] for row in im[..., :3]])
    p = np.pad(light, 1)
    edge = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    im[edge & ~solid] = INK
    return im


def gesture(name, f):
    """Return prop offset, chest lift, head nod and forward lean."""
    k = [0, .35, .8, 1, 1, .8, .35, 0][f]
    if name == 'bran':    # hoists the hammer, lets it thump back on the shoulder
        return (0, [0, 1, -2, -3, -3, -1, 1, 0][f]), [0, 1, 0, -1, -1, 1, 1, 0][f], 0, 0
    if name == 'ethan':    # taps the staff twice while nodding
        return (0, [0, -2, -3, 0, -2, -3, 0, 0][f]), 0, [0, 0, 0, 1, 0, 0, 1, 0][f], 0
    if name == 'loen':   # spear salute
        return (0, -3 * k), -k, 0, 0
    if name == 'mira':    # cheers
        return (0, -4 * k), -k, 0, 0
    if name == 'lia':     # dips her head to the page and looks up
        return (0, -2 * k), 0, [0, 0, 1, 1, 1, 1, 0, 0][f], [0, 0, 1, 1, 1, 1, 0, 0][f]
    return (0, -3 * k), 0, 0, k  # mu holds the lantern out


def frame(name, src, row, f):
    rig, a = RIGS[name], 2 * pi * f / FRAMES
    im = np.zeros_like(src)
    legs = [box(b) for b in rig['legs']]
    prop = np.zeros((N, N), bool)
    for b in rig['prop']:
        prop |= box(b)
    prop &= ~legs[0] & ~legs[1]
    if row == 'idle' and f == 5 or name == 'lia' and row == 'gesture' and f in (3, 4):
        src = src.copy()
        for (x, y), c in BLINK.get(name, {}).items():
            src[y, x] = INK if c is None else src[c[1], c[0]]

    bob = chest = nod = lean = 0
    px = py = 0
    gain = .6
    if row == 'walk':
        gain = 1
        bob = [1, 1, 0, 0][f % 4]
        nod = [0, 0, 0, -1][f % 4] if name not in ('ethan', 'lia') else 0
        lean = 1
        py = [0, 1, 0, 0][f % 4]
        near, far = rig['legs']
        mid = ((near[0] + near[2]) + (far[0] + far[2])) / 4
        # Frame 0: near foot lands behind, far foot in front. Planted feet
        # travel at constant speed so the character does not skate.
        for b, shift, art in ((far, 0, shaded(src)), (near, 4, src)):
            p = (f + shift) % 8
            x = rig['stride'] * [1, .5, 0, -.5, -1, -.5, 0, .5][p]
            lift = [0, 0, 0, 0, 0, 2, 3, 1][p]
            leg(im, art, b, mid + x - (b[0] + b[2]) / 2, lift)
    else:
        for b in legs:
            paste(im, src, b, 0, 0)
        if row == 'idle':
            chest = [0, 0, -1, -1, -1, -1, 0, 0][f]
            nod = [0, 0, 0, -1, -1, 0, 0, 0][f] if name in ('loen', 'mira') else 0
            py = [0, 0, 0, 0, -1, -1, 0, 0][f] - chest
        else:
            (px, py), chest, nod, lean = gesture(name, f)

    head = (Y < rig['neck'] + bob) & (X < rig.get('headx', N))
    upper = Y < rig['waist'] + bob
    tx, ty = sway(rig, a, gain)
    hem = ((Y - rig['waist']) / (54 - rig['waist'])).clip(0, 1)
    swing = rig['hem'] * hem * sin(a) * (1.4 if row == 'walk' else .5)
    dx = tx + lean * head + swing
    dy = ty + bob + chest * upper + nod * head
    if name == 'bran' and row == 'gesture':  # hand levers against the hammer
        dy += box((46, 20, 58, 38)) * ((38 - Y) / 6).clip(0, 1) * -.7 * py
    body = ~legs[0] & ~legs[1] & ~prop
    if name == 'bran':  # hammer passes behind the head
        paste(im, src, prop, lean * (row == 'walk'), bob + chest + py)
    paste(im, src, body, dx, dy)
    if name == 'ethan':
        if row == 'walk':  # staff is planted, then carried forward
            px = [2, 1, 0, -1, -2, -1, 1, 2][f]
            py = [0, 0, 0, 0, 0, -2, -3, -1][f] - bob
        elif row == 'idle':
            py = -chest
        paste(im, src, prop, px, bob + chest + py)
    elif name in ('mira', 'lia'):  # sleeves stretch as the mug or book rises
        t = ((37 + bob - Y) / 9 if name == 'mira' else (41 + bob - Y) / 3).clip(0, 1)
        if row == 'idle' or name == 'lia' and row == 'walk':
            py = 0
        lean *= row == 'walk'
        paste(im, src, prop, lean * t, bob + chest + py * t)
    elif name == 'mu':  # lantern hangs from the hand
        t = ((Y - 25) / 14).clip(0, 1)
        amp = {'idle': 1, 'walk': 2, 'gesture': 1.6}[row]
        paste(im, src, prop, lean + amp * t * sin(a - .9), bob + chest + py)
    elif name == 'loen':
        if row == 'idle':
            py = -chest
        paste(im, src, prop, px, bob + chest + py)
    return tidy(im, src)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cast = Image.open(ROOT / 'flat/idle.png').convert('RGBA')
    bg = '#24283d'
    shots = {row: [Image.new('RGB', (N*3, N*2), bg) for _ in range(FRAMES)] for row, _ in ROWS}
    for i, name in enumerate(RIGS):
        x, y = i % 3 * N, i // 3 * N
        src = np.array(cast.crop((x, y, x+N, y+N)))
        sheet = Image.new('RGBA', (N*FRAMES, N*len(ROWS)))
        for r, (row, _) in enumerate(ROWS):
            for f in range(FRAMES):
                tile = Image.fromarray(frame(name, src, row, f))
                sheet.paste(tile, (f*N, r*N))
                shots[row][f].paste(tile, (x, y), tile)
        sheet.save(OUT / f'{name}.webp', lossless=True, method=6)
    for row, ms in ROWS:
        big = [im.resize((N*9, N*6), 0) for im in shots[row]]
        big[0].save(OUT / f'{row}.gif', save_all=True, append_images=big[1:], duration=ms, loop=0)
    meta = dict(frame=[N, N], columns=FRAMES, anchor=[32, 59], facing='right',
                rows={row: dict(row=r, frames=FRAMES, ms=ms) for r, (row, ms) in enumerate(ROWS)},
                villagers={n: dict(file=f'{n}.png', walkPxPerCycle=4*v['stride'])
                           for n, v in RIGS.items()})
    (OUT / 'motion.json').write_text(json.dumps(meta, indent=2) + '\n')


if __name__ == '__main__':
    main()
