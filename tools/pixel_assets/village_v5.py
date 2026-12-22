"""v5.1 village art: modern-proportion walkers + an ember-night regrade of Ashfall.

Mood reference: dark painterly underworld roguelikes (deep violet-black shadows,
hot ember light sources, cool teal accents, warm rim light, floating embers) so
that characters share the background's light instead of looking pasted on.
Nothing is traced from any game; every sprite is built from shapes here.

Run from the project root:  python3 tools/pixel_assets/village_v5.py
Outputs: assets/walk.png (9 x 19 cells of 48x64), assets/props.png, assets/ashfall.webp
Sources: tools/pixel_assets/src/ashfall_src.webp, src/props_src.png
"""
import math, os, sys
from PIL import Image, ImageFilter, ImageChops
sys.path.insert(0, os.path.dirname(__file__))
from pixkit import Pix, RAMPS, FIXED, INK, hx

RAMPS.update({k: [hx(c) for c in v] for k, v in {
    'coat':   ['#3a0f1c', '#6e1a2a', '#a8323a', '#d86a52'],   # deep crimson
    'night':  ['#0e0b18', '#1c1830', '#2e2a48', '#4a4668'],   # blue-black cloth
    'violet': ['#1e0f36', '#3a1d5e', '#64379a', '#9a6ad0'],
    'moss':   ['#13261c', '#24402c', '#3d6a40', '#6a9a58'],
    'ash':    ['#2a2228', '#4a3e44', '#7a6a6a', '#b0a094'],
    'jade':   ['#0c2c2c', '#145450', '#22887a', '#5ec8a8'],
    'copper': ['#3a1a10', '#7a3a1e', '#b8622e', '#e89a5a'],
    'skinD':  ['#4a2420', '#8a4a38', '#b8765a', '#dca07a'],
    'silver': ['#3a3a52', '#6e7090', '#a8acc4', '#e4e8f4'],
    'cloth':  ['#5a4a3e', '#9a8466', '#cbb690', '#efe2c4'],
}.items()})
EMBER = (255, 150, 80)
W, H = 46, 62            # drawing grid (outline adds 1px each side -> 48x64 cell)
CX, FOOT = 23, 59

# style: coat, coat2(trim), pants, boots, hair mat, hair style, skin, extras
CLASSES = [
    dict(coat='steel', under='coat', pants='night', boots='leather', hair='hairB', hs='short', cape='coat', prop='sword'),
    dict(coat='violet', under='violet', pants='night', boots='black', hair='hairK', hs='hood', robe=True, trim='gold', prop='staff'),
    dict(coat='moss', under='cloth', pants='brown', boots='leather', hair='hairB', hs='long', tails=True, prop='lute'),
    dict(coat='night', under='night', pants='black', boots='black', hair='hairK', hs='hood', cape='night', mask='coat', prop='daggers'),
    dict(coat='jade', under='skinD', pants='brown', boots='leather', hair=None, hs='topknot', bare=True, skin='skinD', prop='beads'),
    dict(coat='cloth', under='leather', pants='brown', boots='leather', hair='copper', hs='short', apron='leather', prop='goggles'),
]
NPCS = [  # bran, ethan, loen, mira, lia, mu (order of NPCS in village.js)
    dict(coat='leather', under='skinD', pants='brown', boots='black', hair='fire', hs='bald', bare=True, skin='skinD', beard='fire', apron='leather', bulk=2, prop='hammer'),
    dict(coat='cloth', under='blue', pants='night', boots='leather', hair='bone', hs='long', robe=True, trim='blue', beard='bone', prop='cane'),
    dict(coat='steel', under='blue', pants='night', boots='black', hair='hairB', hs='helm', cape='blue', prop='spear'),
    dict(coat='coat', under='cloth', pants='night', boots='leather', hair='hairB', hs='bun', robe=True, apron='cloth', prop=None),
    dict(coat='ice', under='night', pants='night', boots='black', hair='silver', hs='long', robe=True, trim='silver', prop='book'),
    dict(coat='violet', under='black', pants='black', boots='black', hair='black', hs='hood', robe=True, trim='gold', shadow_face=True, prop='lantern'),
]


def figure(st, d, f, battle=None):
    """d: 0 front, 1 side (facing right), 2 back. f: 0 idle, 1..8 walk.
    battle: None, 'idle', 'breath' or 'attack' -> side-view combat stance."""
    p = Pix(W, H)
    walking = f > 0 and not battle
    ph = (f - 1) / 8 * 2 * math.pi if walking else 0.0
    s = math.sin(ph) if walking else 0.0
    c = math.cos(ph) if walking else 0.0
    bob = (-1 + round(abs(s))) if walking else 0
    if battle:
        s = .95 if battle == 'attack' else .6
        bob = {'idle': 0, 'breath': -1, 'attack': 1}[battle]
    bulk = st.get('bulk', 0)
    skin = st.get('skin', 'skin')
    robe = st.get('robe')
    y0 = bob
    cx = CX
    side, back, front = d == 1, d == 2, d == 0

    def legs():
        if robe:
            # only boots peek under the hem
            for sg in (-1, 1):
                fx = cx + sg * 3 + (round(5 * s * sg) if side else 0)
                if side: fx = cx + round(4 * s * sg)
                lift = round(max(0, c * sg) * 2) if walking else 0
                p.rect(fx - 2, FOOT - 3 - lift, 6 if side else 5, 3, st['boots'])
            return
        order = (-1, 1)
        for sg in order:
            if side:
                fx = cx + round(5 * s * sg); lift = round(max(0, c * sg) * 2.5) if walking else 0
                hipx = cx + sg
            else:
                fx = cx + sg * (3 + bulk // 2); lift = round(max(0, s * sg) * 2) if walking else 0
                hipx = cx + sg * (2 + bulk // 2)
            bias = -0.25 if (side and sg < 0) else 0
            p.line(hipx, 40 + y0, fx, FOOT - 4 - lift, st['pants'], w=4 + (1 if bulk else 0), shade=True)
            bw = 6 if side else 5
            p.rect(fx - 2, FOOT - 5 - lift, bw, 5, st['boots'])
            p.line(fx - 2, FOOT - 1 - lift, fx - 2 + bw - 1, FOOT - 1 - lift, 'ink')

    def cape(over):
        mat = st.get('cape')
        if not mat: return
        sway = round(2 * s) if walking else 0
        if back and over:
            p.poly([(cx - 7 - bulk, 21 + y0), (cx + 7 + bulk, 21 + y0), (cx + 9 + sway, 50), (cx - 9 + sway, 50)], mat, shade='cyl')
            p.line(cx - 8 + sway, 50, cx + 8 + sway, 50, mat, tone=0)
        elif side and not over:
            p.poly([(cx - 3, 21 + y0), (cx + 1, 21 + y0), (cx - 3 - abs(sway) - (3 if walking else 1), 49), (cx - 8 - abs(sway) - (2 if walking else 0), 47)], mat, shade='flat', base=0)
        elif front and not over:
            p.poly([(cx - 8, 22 + y0), (cx + 8, 22 + y0), (cx + 9, 47), (cx - 9, 47)], mat, shade='flat', base=0)

    def torso():
        hw = 7 + bulk if not side else 4 + bulk // 2
        top, waist = 21 + y0, 38 + y0
        if robe:
            hem = 56
            sw = round(1.5 * s) if walking else 0
            if side:
                p.poly([(cx - 4, top), (cx + 4, top), (cx + 6 + sw, hem), (cx - 6 + sw, hem)], st['coat'], shade='cyl')
            else:
                p.poly([(cx - 6, top), (cx + 6, top), (cx + 9 + sw, hem), (cx - 9 + sw, hem)], st['coat'], shade='cyl')
                if st.get('trim') and front:
                    p.line(cx, top + 4, cx + sw, hem - 1, st['trim'], tone=2)
            if st.get('trim'):
                p.line(cx - (5 if side else 8) + sw, hem, cx + (5 if side else 8) + sw, hem, st['trim'], tone=1)
        else:
            mat = st['under'] if st.get('bare') else st['coat']
            if side:
                p.poly([(cx - hw, top), (cx + hw, top), (cx + hw, waist), (cx - hw + 1, waist)], mat, shade='cyl')
            else:
                p.poly([(cx - hw, top), (cx + hw, top), (cx + hw - 2, waist), (cx - hw + 2, waist)], mat, shade='cyl')
            if st.get('tails'):
                sw = round(2 * s) if walking else 0
                if side: p.poly([(cx - 4, waist - 2), (cx + 3, waist - 2), (cx - 2 - sw, 49), (cx - 7 - abs(sw), 47)], st['coat'], shade='flat', base=1)
                else: p.poly([(cx - 6, waist - 2), (cx + 6, waist - 2), (cx + 7, 48), (cx - 7, 48)], st['coat'], shade='flat', base=1)
            if st.get('bare') and st['coat'] not in ('leather',):
                # sash / vest over bare chest
                if front: p.poly([(cx - 6, top), (cx - 2, top), (cx + 6, waist - 3), (cx + 3, waist)], st['coat'], shade='flat', base=2)
                if back: p.poly([(cx + 6, top), (cx + 2, top), (cx - 6, waist - 3), (cx - 3, waist)], st['coat'], shade='flat', base=1)
            if front and not st.get('bare') and st['under'] != st['coat']:
                p.poly([(cx - 2, top), (cx + 2, top), (cx + 1, waist - 1), (cx - 1, waist - 1)], st['under'], shade='flat', base=2)
            if st['coat'] == 'steel' and not back:  # pauldrons
                for sg in ((-1, 1) if front else (1,)):
                    p.ellipse(cx + sg * (hw - 1), top + 2, 3.5, 2.5, 'steel')
        if st.get('apron') and not back:
            aw = 5 if side else 6
            ax = cx + (2 if side else 0)
            p.poly([(ax - aw + 1, top + 5), (ax + aw - 1, top + 5), (ax + aw, 50 if not robe else 52), (ax - aw, 50 if not robe else 52)], st['apron'], shade='flat', base=1)
        # belt
        if not robe or st.get('apron'):
            bw = 2 * hw - 2
            p.rect(cx - hw + 1, waist - 3, bw if not side else 2 * hw, 3, 'leather', bevel=False)
            if front: p.rect(cx - 1, waist - 3, 3, 3, 'gold')

    def arm(sg, behind):
        """sg: -1 left, +1 right (screen). returns hand pos."""
        mat = skin if st.get('bare') else (st['coat'] if not robe else st['coat'])
        top = 23 + y0
        if side and battle:
            sx = cx + (-1 if behind else 1)
            if behind: hx_, hy = cx + 4, 32 + y0
            elif battle == 'attack': hx_, hy = cx + 13, 27 + y0
            else: hx_, hy = cx + 9, 31 + y0
        elif side:
            sx = cx + (-1 if behind else 1)
            sw = -s if not behind else s
            hx_, hy = sx + round(6 * sw), 36 + y0 - round(abs(sw))
            bias = -0.3 if behind else 0
        else:
            sx = cx + sg * (7 + bulk)
            hx_ = sx + sg * 1
            hy = 36 + y0 + (round(sg * s * 1.5) if walking else 0)
        p.line(sx, top, hx_, hy - 1, mat, w=3 + (1 if bulk else 0), shade=True)
        if st.get('bare') and not side: p.line(sx, top + 7, hx_, hy - 2, skin, w=3 + (1 if bulk else 0), shade=True)
        p.ellipse(hx_ + .5, hy + .5, 1.8, 1.8, skin)
        return hx_, hy

    def head():
        hy = 14 + y0
        hx_ = cx + (1 if side else 0)
        hs = st['hs']
        p.rect(cx - 1, 19 + y0, 3, 3, skin, bevel=False)
        if hs == 'hood':
            p.ellipse(hx_ - (1 if side else 0), hy - 1, 7, 7.5, st['coat'])
            if not back:
                fm = 'black' if st.get('shadow_face') else skin
                if side: p.ellipse(hx_ + 3, hy + 1, 3, 4, fm, bias=-0.35)
                else: p.ellipse(hx_, hy + 1, 4, 4.5, fm, bias=-0.35)
                if st.get('shadow_face'):
                    for ex in ((hx_ - 2, hx_ + 2) if front else (hx_ + 4,)):
                        p.px(ex, hy, 'eyeY')
                elif front:
                    p.px(hx_ - 2, hy + 1, 'ink'); p.px(hx_ + 2, hy + 1, 'ink')
                elif side: p.px(hx_ + 4, hy + 1, 'ink')
                if st.get('mask'):
                    if front: p.rect(hx_ - 4, hy + 2, 9, 3, st['mask'], bevel=False)
                    if side: p.rect(hx_ + 1, hy + 2, 5, 3, st['mask'], bevel=False)
            return
        p.ellipse(hx_, hy, 5, 6, skin)
        if front:
            p.px(hx_ - 2, hy + 1, 'ink'); p.px(hx_ + 2, hy + 1, 'ink')
            p.px(hx_, hy + 4, 'mouth') if not st.get('beard') else None
        elif side:
            p.px(hx_ + 3, hy + 1, 'ink'); p.px(hx_ + 5, hy + 2, skin, 2)
        hm = st['hair']
        if st.get('beard') and not back:
            if front: p.poly([(hx_ - 5, hy + 1), (hx_ + 5, hy + 1), (hx_ + 3, hy + 8), (hx_, hy + 10), (hx_ - 3, hy + 8)], st['beard'], shade='vert')
            else: p.poly([(hx_ - 1, hy + 1), (hx_ + 5, hy + 1), (hx_ + 4, hy + 8), (hx_ + 1, hy + 9)], st['beard'], shade='vert')
            if front: p.px(hx_, hy + 4, 'ink')
        if hs == 'bald' or hm is None and hs != 'topknot':
            return
        if hs == 'topknot':
            p.ellipse(hx_ - (1 if side else 0), hy - 7, 2.2, 2.2, 'hairK')
            p.line(hx_ - 4, hy - 3, hx_ + 4, hy - 3, 'hairK') if back else None
            return
        if hs == 'helm':
            p.ellipse(hx_, hy - 2, 6, 5, 'steel')
            p.rect(hx_ - 6, hy - 1, 13 if not side else 11, 2, 'steel', bevel=False)
            p.line(hx_ - (0 if side else 0), hy - 8, hx_ - (1 if side else 0), hy - 10, 'coat', w=2)
            return
        long_ = hs == 'long'
        if back:
            p.ellipse(hx_, hy - 1, 5.6, 6.3, hm)
            if long_: p.poly([(hx_ - 5, hy), (hx_ + 5, hy), (hx_ + 5, hy + 9), (hx_ - 5, hy + 9)], hm, shade='cyl')
        elif side:
            p.poly([(hx_ - 5, hy - 2), (hx_ - 3, hy - 7), (hx_ + 3, hy - 7), (hx_ + 5, hy - 4), (hx_ + 1, hy - 4), (hx_ - 1, hy - 1), (hx_ - 2, hy + (8 if long_ else 3)), (hx_ - 5, hy + (8 if long_ else 3))], hm, shade='cyl')
        else:
            p.poly([(hx_ - 6, hy + (6 if long_ else 1)), (hx_ - 5, hy - 5), (hx_, hy - 7), (hx_ + 5, hy - 5), (hx_ + 6, hy + (6 if long_ else 1)), (hx_ + 4, hy - 2), (hx_ - 3, hy - 2)], hm, shade='cyl')
        if hs == 'bun':
            p.ellipse(hx_ - (2 if side else 0), hy - 7 if not side else hy - 5, 2.6, 2.4, hm)
        if st.get('prop') == 'goggles' and not back:
            if front:
                for sg in (-1, 1): p.ellipse(hx_ + sg * 2.5, hy - 4, 2, 1.6, 'ice')
                p.line(hx_ - 5, hy - 4, hx_ + 5, hy - 4, 'leather')
            else:
                p.ellipse(hx_ + 3, hy - 4, 2, 1.6, 'ice')

    def battle_prop(hb, hf):
        pr = st.get('prop'); hx_, hy = hf; atk = battle == 'attack'
        if pr == 'sword':
            tx, ty = (hx_ + 9, hy - 14) if atk else (hx_ + 6, hy - 16)
            p.line(hx_, hy, tx, ty, 'steel', w=2, shade=True); p.line(hx_ - 2, hy + 1, hx_ + 2, hy - 2, 'gold'); p.line(hx_, hy, hx_ - 2, hy + 3, 'leather', w=2)
        elif pr == 'staff':
            tx, ty = (hx_ + 7, hy - 18) if atk else (hx_ + 2, hy - 20)
            p.line(hx_ - (2 if atk else 0), hy + 10, tx, ty, 'wood', w=2)
            p.ellipse(tx + .5, ty - 1.5, 3, 3, 'jade'); p.px(tx, ty - 2, 'eyeC')
        elif pr == 'lute':
            p.ellipse(cx + 3, 34 + y0, 4.5, 5, 'wood'); p.ellipse(cx + 3, 34 + y0, 1.3, 1.3, 'black'); p.line(cx + 6, 31 + y0, cx + 13, 24 + y0, 'brown', w=2)
        elif pr == 'daggers':
            for (x, y) in (hb, hf):
                p.line(x + 1, y, x + (6 if atk else 4), y - (2 if atk else 4), 'steel', w=1); p.px(x, y, 'gold')
        elif pr == 'beads':
            p.ellipse(hx_ + .5, hy + .5, 2.6, 2.6, skin)
            if atk: p.px(hx_ + 3, hy, 'eyeC'); p.px(hx_ + 4, hy - 1, 'eyeC')
            p.px(cx + 1, 23 + y0, 'gold', 2); p.px(cx + 2, 25 + y0, 'gold', 2)
        elif pr == 'goggles':
            fx, fy = (hx_ + 1, hy - 5) if atk else (hx_, hy - 3)
            p.rect(fx - 1, fy - 1, 4, 5, 'lime', base=2, bevel=False); p.px(fx, fy - 2, 'cream'); p.px(fx + 1, fy + 1, 'eyeG')

    def prop(stage, hand_b, hand_f):
        pr = st.get('prop')
        if pr == 'sword':
            if stage == 'back' and not back:  # hilt over the shoulder
                if front: p.line(cx + 6, 21 + y0, cx + 9, 11 + y0, 'leather', w=2); p.line(cx + 6, 15 + y0, cx + 11, 15 + y0, 'gold')
                if side: p.line(cx - 4, 22 + y0, cx - 7, 12 + y0, 'leather', w=2); p.line(cx - 8, 15 + y0, cx - 3, 15 + y0, 'gold')
            if stage == 'front' and back:
                p.line(cx - 7, 44 + y0, cx + 8, 14 + y0, 'steel', w=2, shade=True); p.line(cx + 4, 18 + y0, cx + 10, 22 + y0, 'gold'); p.line(cx + 8, 14 + y0, cx + 10, 10 + y0, 'leather', w=2)
        elif pr in ('staff', 'spear', 'cane'):
            if stage == 'front' and not back:
                hx_, hy = hand_f
                top = hy - (26 if pr != 'cane' else 14)
                p.line(hx_ + 1, top, hx_ + 1, min(FOOT - 1, hy + 18), 'wood' if pr != 'spear' else 'brown', w=1 if pr == 'spear' else 2)
                if pr == 'staff':
                    p.ellipse(hx_ + 1.5, top - 1.5, 2.6, 2.6, 'jade'); p.px(hx_ + 1, top - 2, 'eyeC')
                if pr == 'spear':
                    p.poly([(hx_ + 1, top - 6), (hx_ + 3, top), (hx_ - 1, top)], 'steel', shade='flat', base=2)
            if stage == 'back_' and back:
                pass
        elif pr == 'lute':
            if (stage == 'front' and back) or (stage == 'back' and front):
                bx_ = cx + (3 if back else 6)
                p.ellipse(bx_, 33 + y0, 4.5, 5.5, 'wood'); p.line(bx_ - 2, 28 + y0, bx_ - 6, 14 + y0, 'brown', w=2)
                if back: p.ellipse(bx_, 32 + y0, 1.5, 1.5, 'black')
            if stage == 'back' and side:
                p.ellipse(cx - 5, 32 + y0, 4, 5, 'wood')
        elif pr == 'daggers':
            if stage == 'front' and not back:
                for sg in ((-1, 1) if front else (1,)):
                    x = cx + sg * 6 if front else cx + 2
                    p.line(x, 36 + y0, x + sg, 43 + y0, 'steel', w=1); p.px(x, 35 + y0, 'gold')
        elif pr == 'beads':
            if stage == 'front' and front:
                for i, (bx_, by) in enumerate([(-4, 22), (-3, 25), (-1, 27), (1, 27), (3, 25), (4, 22)]):
                    p.px(cx + bx_, by + y0, 'gold', 2)
        elif pr == 'goggles':
            if stage == 'front' and not back:
                x = cx + (5 if front else 3)
                for i, m in enumerate(('lime', 'ice', 'fire')[: (3 if front else 1)]):
                    p.rect(x - 9 + i * 4 if front else x, 34 + y0, 2, 3, m, bevel=False)
            if stage == 'front' and back:
                p.rect(cx - 6, 30 + y0, 12, 8, 'leather')
        elif pr == 'hammer':
            if stage == 'front' and not back:
                hx_, hy = hand_f
                p.line(hx_ + 1, hy - 1, hx_ + 1, hy + 9, 'wood', w=2); p.rect(hx_ - 2, hy + 8, 7, 4, 'stone')
        elif pr == 'book':
            if stage == 'front' and front:
                hx_, hy = hand_f
                p.rect(hx_ - 4, hy - 4, 6, 7, 'coat'); p.line(hx_ - 4, hy - 4, hx_ - 4, hy + 2, 'gold')
        elif pr == 'lantern':
            if stage == 'front' and not back:
                hx_, hy = hand_f
                p.line(hx_ + 1, hy, hx_ + 1, hy + 3, 'black'); p.rect(hx_ - 1, hy + 3, 5, 5, 'gold'); p.rect(hx_, hy + 4, 3, 3, 'fire', base=3, bevel=False)

    # ---------- draw order ----------
    if side and battle:
        cape(False)
        hb = arm(-1, True)
        legs(); torso(); head()
        hf = arm(1, False)
        battle_prop(hb, hf)
    elif side:
        cape(False); prop('back', None, None)
        hb = arm(-1, True)
        legs(); torso()
        head()
        hf = arm(1, False)
        prop('front', hb, hf)
    elif back:
        legs(); torso()
        hb = arm(-1, False); hf = arm(1, False)
        head(); cape(True); prop('front', hb, hf)
    else:
        cape(False); prop('back', None, None)
        legs(); torso()
        hb = arm(-1, False); hf = arm(1, False)
        head(); prop('front', hb, hf)
    p.contours()
    return p


def render(p):
    """pixkit image + warm rim light on the right/bottom silhouette (village fires)."""
    im = p.image(outline=True)
    P = im.load()
    g = p.g
    for y in range(p.h):
        for x in range(p.w):
            if not g[y][x] or g[y][x][0] in FIXED: continue
            edge = (x + 1 >= p.w or not g[y][x + 1]) or (x + 1 < p.w and y + 1 < p.h and not g[y + 1][x + 1] and not (y + 1 < p.h and g[y + 1][x]))
            if edge:
                r, gg, b, a = P[x + 1, y + 1]
                k = .45
                P[x + 1, y + 1] = (int(r + (EMBER[0] - r) * k), int(gg + (EMBER[1] - gg) * k), int(b + (EMBER[2] - b) * k), a)
    return im


def walk_sheet():
    out = Image.new('RGBA', (9 * 48, 19 * 64), (0, 0, 0, 0))
    for ci, st in enumerate(CLASSES):
        for d in range(3):
            for f in range(9):
                out.alpha_composite(render(figure(st, d, f)), (f * 48, (ci * 3 + d) * 64))
    for ni, st in enumerate(NPCS):
        out.alpha_composite(render(figure(st, 0, 0)), (ni * 48, 18 * 64))
    return out


def fighter_sheet():
    out = Image.new('RGBA', (3 * 48, 6 * 64), (0, 0, 0, 0))
    for ci, st in enumerate(CLASSES):
        for fi, b in enumerate(('idle', 'breath', 'attack')):
            out.alpha_composite(render(figure(st, 1, 0, b)), (fi * 48, ci * 64))
    return out


# ---------- background regrade ----------
def lerp(a, b, t): return a + (b - a) * t

def grade(src, strength=1.0):
    """Ember-night grade: violet-black shadows, ash ground, hot lights kept bright with bloom."""
    im = src.convert('RGB')
    w, h = im.size
    px = im.load()
    out = Image.new('RGB', (w, h))
    op = out.load()
    glow = Image.new('L', (w, h), 0)
    gp = glow.load()
    teal = Image.new('L', (w, h), 0)
    tp = teal.load()
    ramp = [hx(c) for c in ('#07060d', '#15101f', '#271a30', '#432536', '#6e3634', '#a85a3e', '#e0a070')]
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            mx, mn = max(r, g, b), min(r, g, b)
            lum = (.299 * r + .587 * g + .114 * b) / 255
            sat = (mx - mn) / (mx + 1e-6)
            L2 = lum ** 1.35                                   # deeper night
            t = min(.999, L2) * (len(ramp) - 1)
            i = int(t); u = t - i
            gm = tuple(lerp(ramp[i][k], ramp[i + 1][k], u) for k in range(3))
            k_ = .58 * (L2 / max(lum, 1e-3))                   # original hue, darkened to the new value
            keep = [r * k_, g * k_, b * k_]
            mix = .45
            if g > r * .95 and g > b * 1.1:                    # grass / moss -> charcoal ash with violet cast
                a_ = (r + g + b) / 3 * .30
                keep = [a_ + 8, a_ * .9 + 2, a_ + 10]; mix = .35
            elif r > g > b and .5 < g / (r + 1) < .8 and b / (g + 1) > .38 and .36 < lum < .82:   # sandy cobbles -> slate
                a_ = (r + g + b) / 3 * .42
                keep = [a_ * 1.02 + 6, a_ * .95 + 2, a_ * 1.08 + 8]; mix = .3
            elif r > 150 and g / (r + 1) < .55 and b < g * 1.1 and sat > .5:   # autumn leaves -> ember red
                keep = [min(255, r * .85), g * .45, b * .35]; mix = .15
            elif b > r * 1.08 and b > g and sat > .25:                         # violet / blue roofs keep their colour
                keep = [r * .62, g * .55, b * .78]; mix = .25
            col = [lerp(keep[k], gm[k], mix) for k in range(3)]
            if lum > .8 and r > 235 and g > 175 and b < 170 and sat > .3:     # real light sources
                gp[x, y] = min(255, int((lum - .75) * 900))
                col = [255, lerp(205, g, .3), lerp(120, b, .3)]
            if b > r * 1.25 and b > 110 and g > 90:                            # water -> ghostly teal
                tp[x, y] = 170
                col = [col[0] * .4 + 6, lerp(col[1], g * .85 + 30, .75), lerp(col[2], b * .75 + 34, .75)]
            op[x, y] = tuple(int(max(0, min(255, v))) for v in col)
    if strength < 1: out = Image.blend(im, out, strength)
    # bloom
    r_ = max(2, w // 180)
    bl = glow.filter(ImageFilter.GaussianBlur(r_ * 3))
    bl2 = glow.filter(ImageFilter.GaussianBlur(r_ * 9))
    warm = Image.merge('RGB', [bl.point(lambda v: v * 1.0), bl.point(lambda v: v * .55), bl.point(lambda v: v * .25)])
    warm2 = Image.merge('RGB', [bl2.point(lambda v: v * .9), bl2.point(lambda v: v * .42), bl2.point(lambda v: v * .18)])
    tb = teal.filter(ImageFilter.GaussianBlur(r_ * 4))
    tealc = Image.merge('RGB', [tb.point(lambda v: v * .05), tb.point(lambda v: v * .45), tb.point(lambda v: v * .42)])
    out = ImageChops.add(out, warm); out = ImageChops.add(out, warm2); out = ImageChops.add(out, tealc)
    return out


def props_regrade(src):
    a = src.split()[3]
    g = grade(src.convert('RGB'), .8)
    g.putalpha(a)
    return g


if __name__ == '__main__':
    root = os.getcwd()
    srcd = os.path.join(os.path.dirname(__file__), 'src')
    walk_sheet().save(os.path.join(root, 'assets/walk.png'), optimize=True)
    fighter_sheet().save(os.path.join(root, 'assets/fighters.png'), optimize=True)
    bg = grade(Image.open(os.path.join(srcd, 'ashfall_src.webp')))
    bg.save(os.path.join(root, 'assets/ashfall.webp'), quality=88, method=6)
    props_regrade(Image.open(os.path.join(srcd, 'props_src.png')).convert('RGBA')).save(os.path.join(root, 'assets/props.png'), optimize=True)
    print('ok')
