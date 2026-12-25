"""Redraw the six heroes at the villagers' 64px scale, with idle and walk rows.

Needs Pillow and numpy. Reads heroes_idle.webp (one 320px idle frame per
hero, in HEROES order) and writes assets/villagers/heroes/.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from villager_motion import FRAMES, N, RIGS, ROOT, frame

HEROES = {
    'sword': dict(legs=[(14, 50, 28, 59), (34, 50, 45, 59)], stride=8, neck=33, headx=44, waist=42,
                  trail=[((8, 32, 20, 50), 'right', 2), ((8, 9, 24, 27), 'right', 2)]),
    'mage': dict(legs=[(17, 57, 24, 59), (34, 57, 42, 59)], stride=5, neck=33, headx=45, waist=42,
                 trail=[((7, 32, 19, 47), 'right', 2), ((10, 9, 20, 22), 'right', 1)], hem=1),
    'bard': dict(legs=[(19, 51, 28, 59), (39, 51, 50, 59)], stride=7, neck=33, headx=47, waist=41,
                 trail=[((10, 41, 23, 53), 'right', 2), ((9, 9, 24, 17), 'right', 1)]),
    'rogue': dict(legs=[(17, 50, 29, 59), (39, 48, 50, 59)], stride=8, neck=35, headx=47, waist=43,
                  trail=[((8, 37, 20, 53), 'right', 2), ((13, 28, 20, 35), 'right', 1)]),
    'monk': dict(legs=[(12, 45, 26, 59), (37, 45, 53, 59)], stride=8, neck=24, headx=43, waist=40,
                 trail=[]),
    'alchemist': dict(legs=[(16, 50, 26, 59), (40, 51, 49, 59)], stride=7, neck=32, headx=46, waist=40,
                      trail=[((9, 11, 22, 34), 'right', 1)]),
}
HEIGHT, INK_SUM = 50, 170


def shrink(name):
    """Pick one real colour per output pixel so lines stay crisp."""
    x = list(HEROES).index(name) * 320
    a = np.array(Image.open(Path(__file__).with_name('heroes_idle.webp')).convert('RGBA'))[:, x:x+320]
    solid = a[..., 3] > 127
    ys, xs = np.where(solid)
    a = a[ys.min():ys.max()+1, xs.min():xs.max()+1]
    k = a.shape[0] / HEIGHT
    w = round(a.shape[1] / k)
    out = np.zeros((HEIGHT, w, 4), np.uint8)
    for y in range(HEIGHT):
        for x in range(w):
            cell = a[int(y*k):int((y+1)*k), int(x*k):int((x+1)*k)].reshape(-1, 4)
            ink = cell[cell[:, 3] > 127][:, :3].astype(float)
            if len(ink) * 2 < len(cell) or not len(ink):
                continue
            dark = ink.sum(1) < INK_SUM
            if dark.mean() >= .5:
                c = ink[dark].mean(0)
            else:
                light = ink[~dark]
                c = light[((light - np.median(light, 0)) ** 2).sum(1).argmin()]
            out[y, x] = [*c, 255]
    flat = Image.fromarray(out).convert('RGB').quantize(48, Image.Quantize.MEDIANCUT, dither=0)
    out[..., :3] = np.array(flat.convert('RGB'))
    im = np.zeros((N, N, 4), np.uint8)
    left = (N - w) // 2
    im[59-HEIGHT:59, left:left+w] = out
    s = im[..., 3] > 0
    p = np.pad(s, 1)
    rim = s & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    rim &= im[..., :3].sum(2, dtype=int) >= INK_SUM
    im[rim, :3] = im[rim, :3] * .38 + np.array([20, 2, 22])
    im[~s] = 0
    return im


def main():
    out = ROOT / 'heroes'
    out.mkdir(parents=True, exist_ok=True)
    for name, rig in HEROES.items():
        RIGS[name] = dict(prop=[], hem=0) | rig
        src = shrink(name)
        sheet = Image.new('RGBA', (N*FRAMES, N*2))
        for r, row in enumerate(('idle', 'walk')):
            for f in range(FRAMES):
                sheet.paste(Image.fromarray(frame(name, src, row, f)), (f*N, r*N))
        sheet.save(out / f'{name}.webp', lossless=True, method=6)


if __name__ == '__main__':
    main()
