"""Export down/right/up/left rows, idle followed by eight walk frames."""
from pathlib import Path
from PIL import Image, ImageOps
from village_v5 import NPCS, figure, render

def export():
    out = Path(__file__).resolve().parents[2] / 'assets/villagers'
    out.mkdir(parents=True, exist_ok=True)
    names = 'bran ethan loen mira lia mu'.split()
    preview = Image.new('RGB', (288, 64), '#282339')
    frames = [preview.copy() for _ in range(8)]
    for i, (name, style) in enumerate(zip(names, NPCS, strict=True)):
        sheet = Image.new('RGBA', (432, 256))
        for row, direction in enumerate((0, 1, 2, 1)):
            for f in range(9):
                tile = render(figure(style, direction, f))
                if row == 3:
                    tile = ImageOps.mirror(tile)
                sheet.alpha_composite(tile, (48*f, 64*row))
                if row == 0 and not f:
                    preview.paste(tile, (48*i, 0), tile)
                if row == 1 and f:
                    frames[f-1].paste(tile, (48*i, 0), tile)
        sheet.save(out / (name + '.png'))
    preview.resize((1152, 256), 0).save(out / 'preview.png')
    frames = [im.resize((864, 192), 0) for im in frames]
    frames[0].save(out / 'walk.gif', save_all=True, append_images=frames[1:], duration=110, loop=0)

if __name__ == '__main__':
    export()
