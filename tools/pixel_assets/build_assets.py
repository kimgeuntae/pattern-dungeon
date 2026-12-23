"""Builds the v2 pixel asset pack + comparison sheets.
usage: python3 build_assets.py <repo_root>"""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont
from pixkit import sheet, hx
from heroes import HEROES, FRAMES
from monsters import MONSTERS, BOSSES, KR, render
from dungeon import BIOMES, battle_bg, tileset

ROOT = sys.argv[1]
OUT = os.path.join(ROOT, 'assets', 'pixel-v2'); DOC = os.path.join(ROOT, 'docs', 'pixel-v2')
os.makedirs(OUT, exist_ok=True); os.makedirs(DOC, exist_ok=True)
FONT = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
f = lambda n, b=False: ImageFont.truetype(FONT, n, index=6 if b else 2)
BG, PANEL, CREAM, GOLD, PARCH = (27, 31, 59, 255), (44, 52, 99, 255), (242, 227, 192), (244, 197, 66), (201, 180, 138)
HN = {'sword': '검사', 'mage': '마법사', 'bard': '바드', 'rogue': '도적'}
FR_KR = ['대기 1', '대기 2', '공격', '피격']

# ---------- 1) game-ready sheets (1x, transparent) ----------
def strip(frames, w, h):
    out = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, fr in enumerate(frames): out.alpha_composite(fr, (i * w + (w - fr.width) // 2, h - fr.height))
    return out

hero_fr = {k: [fn(fr).image() for fr in FRAMES] for k, fn in HEROES.items()}
for k, frs in hero_fr.items(): strip(frs, 42, 48).save(f'{OUT}/hero_{k}.png')
mon_fr = {k: [render(fn, fr) for fr in FRAMES] for k, fn in MONSTERS.items()}
# Other battle sheets are built from portraits by tools/foes.py.
for k in ('slime','goblin'): strip(mon_fr[k], 50, 50).save(f'{OUT}/mon_{k}.png')
boss_fr = [[render(fn, fr, 64) for fr in FRAMES] for n, fn in BOSSES]
for i, frs in enumerate(boss_fr): strip(frs, 66, 66).save(f'{OUT}/boss_{(i + 1) * 5:02d}.png')
KEYS = ['crypt', 'cave', 'ice', 'abyss', 'lava']
for k, b in zip(KEYS, BIOMES):
    tileset(b).save(f'{OUT}/tiles_{k}.png'); battle_bg(b).save(f'{OUT}/bg_{k}.png')

# ---------- 2) current (v3.4) sprites, rendered like js spr() at 1px/cell ----------
data = open(os.path.join(ROOT, 'js', 'data.js'), encoding='utf-8').read()
PC = dict(re.findall(r"(\w+):'(#[0-9a-f]{6})'", data[data.index('const PC='):data.index('};', data.index('const PC='))]))
PAL = {k: PC[v] for k, v in re.findall(r"(\w):PC\.(\w+)", data[data.index('const PAL='):data.index('};', data.index('const PAL='))])}
SPR = {}
blk = data[data.index('const SPR={'):data.index('\n};', data.index('const SPR={'))]
for name, body in re.findall(r'(\w+):\[(.*?)\]', blk, re.S): SPR[name] = re.findall(r'"([^"]*)"', body)

def old(name, flip=False):
    rows = SPR[name]; w = max(map(len, rows)); h = len(rows)
    im = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0)); P = im.load()
    occ = {(i, j) for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != '.'}
    for (i, j) in occ:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (i + a, j + b) not in occ: P[i + a + 1, j + b + 1] = hx(PC['ink']) + (255,)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': P[i + 1, j + 1] = hx(PAL.get(ch, PC['violet'])) + (255,)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im

def up(im, k): return im.resize((im.width * k, im.height * k), Image.NEAREST)

def label(d, xy, t, size=22, col=CREAM, b=False, anchor='la'): d.text(xy, t, font=f(size, b), fill=col, anchor=anchor)

# ---------- 3) comparison: heroes ----------
def cmp_sheet(title, sub, pairs, oldk, newk, fn, cols):
    cw, ch = 330, 330
    rows = (len(pairs) + cols - 1) // cols
    W, H = cols * cw + 60, rows * ch + 160
    im = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(im)
    label(d, (30, 26), title, 38, GOLD, True); label(d, (30, 80), sub, 20, PARCH)
    for n, (nm, o, nw) in enumerate(pairs):
        x0, y0 = 30 + (n % cols) * cw, 130 + (n // cols) * ch
        d.rectangle([x0, y0, x0 + cw - 14, y0 + ch - 14], fill=PANEL, outline=(14, 11, 22), width=3)
        label(d, (x0 + 16, y0 + 12), nm, 22, CREAM, True)
        label(d, (x0 + 16, y0 + ch - 48), '현재', 17, PARCH); label(d, (x0 + cw - 120, y0 + ch - 48), '개선안', 17, GOLD)
        a = up(o, oldk); bb = up(nw, newk)
        im.alpha_composite(a, (x0 + 72 - a.width // 2, y0 + ch - 58 - a.height))
        im.alpha_composite(bb, (x0 + cw - 90 - bb.width // 2, y0 + ch - 58 - bb.height))
    im.save(fn)

cmp_sheet('캐릭터 모델링 비교', '현재 12×14 · 단색 2톤  →  개선안 40×46 치비 비율 · 4톤 색상 램프 · 선택적 외곽선 · 4프레임',
          [(HN[k], old({'sword': 'hero'}.get(k, k)), hero_fr[k][0]) for k in HEROES], 6, 6, f'{DOC}/compare_heroes.png', 4)
cmp_sheet('몬스터 디자인 비교', '현재 12px 내외 · 같은 체형  →  개선안 48×48 · 종마다 다른 실루엣 · 발광 눈 · 무기/소품',
          [(KR[k], old(k, True), mon_fr[k][0]) for k in MONSTERS], 5, 4, f'{DOC}/compare_monsters.png', 5)

# ---------- 4) overview sheets ----------
def frames_sheet(title, sub, rows, k, fn, cell, names):
    W = 260 + len(FRAMES) * (cell * k + 24); H = 140 + len(rows) * (cell * k + 30)
    im = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(im)
    label(d, (30, 26), title, 38, GOLD, True); label(d, (30, 80), sub, 20, PARCH)
    for j, fr in enumerate(FR_KR): label(d, (260 + j * (cell * k + 24) + cell * k // 2, 122), fr, 17, PARCH, anchor='ma')
    for i, (nm, frs) in enumerate(zip(names, rows)):
        y = 150 + i * (cell * k + 30)
        label(d, (30, y + cell * k // 2), nm, 22, CREAM, True, 'lm')
        for j, fr in enumerate(frs):
            x = 260 + j * (cell * k + 24)
            d.rectangle([x, y, x + cell * k, y + cell * k], fill=PANEL)
            u = up(fr, k); im.alpha_composite(u, (x + (cell * k - u.width) // 2, y + cell * k - u.height))
    im.save(fn)

frames_sheet('영웅 4종 · 애니메이션 프레임', '대기 2프레임(숨쉬기) · 공격(전진) · 피격(눈 질끈, 뒤로 밀림)',
             list(hero_fr.values()), 5, f'{DOC}/sheet_heroes.png', 48, [HN[k] for k in HEROES])
frames_sheet('일반 몬스터 13종', '피격 프레임은 흰색 플래시 실루엣 (게임에서 2~3프레임 깜빡임)',
             list(mon_fr.values()), 3, f'{DOC}/sheet_monsters.png', 50, [KR[k] for k in MONSTERS])
frames_sheet('보스 10종 (5층마다)', '64×64 · 왕관/후광 등 보스 표식 + 전용 색 · 마지막 보스는 전용 디자인',
             boss_fr, 3, f'{DOC}/sheet_bosses.png', 66, [f'{(i + 1) * 5}F {n}' for i, (n, _) in enumerate(BOSSES)])

# ---------- 5) dungeon: current vs biomes ----------
k = 2; W = 30 + 3 * (240 * k + 24); H = 150 + 2 * (170 * k + 70)
im = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(im)
label(d, (30, 26), '던전 디자인 · 10층마다 바뀌는 5개 지역', 38, GOLD, True)
label(d, (30, 80), '같은 벽돌 배경 1장  →  지역별 타일셋 · 3단 원근(먼 아치 / 벽 / 바닥) · 횃불 광원 · 비네트 · 지역 소품', 20, PARCH)
items = [('현재 (모든 층 공통)', 'old')] + [(f'{b[0]}  {b[1]}', b) for b in BIOMES]
for n, (nm, b) in enumerate(items):
    x0, y0 = 30 + (n % 3) * (240 * k + 24), 130 + (n // 3) * (170 * k + 70)
    label(d, (x0, y0), nm, 22, GOLD if b != 'old' else PARCH, True)
    if b == 'old':
        p = os.path.join(DOC, '_current_battle.png')
        bg = Image.open(p).convert('RGBA') if os.path.exists(p) else Image.new('RGBA', (240, 170), (40, 30, 30, 255))
        bg = bg.resize((240, 170), Image.NEAREST)
    else:
        bg = battle_bg(b); i = BIOMES.index(b)
        h = hero_fr['sword'][0]; m = [mon_fr['slime'], mon_fr['spider'], mon_fr['ghost'], mon_fr['lich'], mon_fr['golem']][i][0]
        if i == 4: m = boss_fr[9][0]
        bg.alpha_composite(h, (40, 142 - h.height)); bg.alpha_composite(m, (196 - m.width // 2 - 20, 142 - m.height))
    im.alpha_composite(up(bg, k), (x0, y0 + 36))
im.save(f'{DOC}/compare_dungeon.png')

# tilesets
k = 4; W = 30 + 9 * 16 * k + 260; H = 140 + 5 * (64 * k + 30)
im = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(im)
label(d, (30, 26), '지역별 타일셋 (16×16)', 38, GOLD, True)
label(d, (30, 80), '벽 3종 · 바닥 3종 · 벽 상단 · 지역 소품 2종 / 횃불 3프레임 · 깃발 · 기둥', 20, PARCH)
for i, b in enumerate(BIOMES):
    y = 130 + i * (64 * k + 30)
    label(d, (30, y + 20), b[0], 24, GOLD, True); label(d, (30, y + 56), b[1], 18, PARCH)
    t = up(tileset(b), k); d.rectangle([230, y, 230 + t.width, y + t.height], fill=PANEL); im.alpha_composite(t, (230, y))
im.save(f'{DOC}/sheet_tiles.png')
print('done', len(os.listdir(OUT)), 'assets,', len(os.listdir(DOC)), 'doc images')
