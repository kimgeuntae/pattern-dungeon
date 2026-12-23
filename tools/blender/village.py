"""v6.2 bright storybook village, side-scrolling street (2240 x 560 game px).

Builds three layers in Blender and renders them as pixel art + data maps:
  main  - street, buildings, props (transparent sky)   -> 2240x560
  mid   - near hills, trees, distant roofs             -> 1800x560 (tileable)
  far   - sky, clouds, far mountains                    -> 1400x560 (tileable)
Positions match js/village.js (NPC x, mine entrance x=173, lane y=398).
Run: exec(open('<repo>/tools/blender/village.py').read()) inside Blender.
"""
import bpy, math, os, sys, random
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
REPO = '/Users/kimu/Desktop/workspace/pattern-dungeon'
exec(open(os.path.join(REPO, 'tools/blender/common.py')).read())
OUT = os.path.join(REPO, 'tools/blender/out')
P = lambda px: px / 10.0          # game px -> Blender units (X)
T = math.radians(32)

# ---------------- palette (bright, saturated storybook day) ----------------
SKY = '#79c8f4'
M = {}
def mats():
    S = '#c9c6f0'   # cool lavender shadow tint
    M['road'] = toon('road', '#cdb79a', .55, ground=True, tex='cobble', c2='#b9a184', scale=.9, shade_col=S)
    M['walk'] = toon('walk', '#e9dcc2', .6, ground=True, tex='tiles', c2='#dccaa8', scale=.55, shade_col=S)
    M['curb'] = toon('curb', '#b9aa98', .7, ground=True, shade_col=S)
    M['grass'] = toon('grass', '#78cf5a', .9, ground=True, tex='noise', c2='#5fb64a', scale=.35, shade_col='#b5d0f0')
    M['grassD'] = toon('grassD', '#55a844', .9, tex='noise', c2='#468f3c', scale=.5, shade_col='#b5d0f0')
    M['leaf'] = toon('leaf', '#6cc24f', .9, tex='noise', c2='#4fa23f', scale=.45, shade_col='#b0c8f0')
    M['leafY'] = toon('leafY', '#a7d94e', .9, tex='noise', c2='#86c043', scale=.45, shade_col='#b0c8f0')
    M['bark'] = toon('bark', '#8a5a3a', .9, shade_col=S)
    M['wood'] = toon('wood', '#a8693e', .8, tex='plank', c2='#975c35', scale=.5, shade_col=S)
    M['woodD'] = toon('woodD', '#6e4128', .8, shade_col=S)
    M['beam'] = toon('beam', '#7a4a2c', .8, shade_col=S)
    M['plaster'] = toon('plaster', '#fff4dc', .85, shade_col=S)
    M['plasterP'] = toon('plasterP', '#ffe3e6', .85, shade_col=S)
    M['plasterB'] = toon('plasterB', '#e4f1ff', .85, shade_col=S)
    M['stone'] = toon('stone', '#cfc6bb', .75, tex='brick', c2='#bdb3a6', scale=.55, shade_col=S)
    M['stoneW'] = toon('stoneW', '#f1ece4', .75, tex='brick', c2='#e3dbcf', scale=.45, shade_col=S)
    M['rock'] = toon('rock', '#a89a8c', .85, tex='noise', c2='#938577', scale=.25, shade_col='#c3bdea')
    M['moss'] = toon('moss', '#7ac457', .9, tex='noise', c2='#5ea845', scale=.4, shade_col='#b5d0f0')
    M['roofR'] = toon('roofR', '#f05a43', .6, tex='roof', c2='#e04a38', scale=.6, shade_col='#e0a8d8')
    M['roofB'] = toon('roofB', '#3f8ee8', .6, tex='roof', c2='#3479d4', scale=.6, shade_col='#b8b0f0')
    M['roofT'] = toon('roofT', '#2fc0b0', .6, tex='roof', c2='#25a89a', scale=.6, shade_col='#a8c0f0')
    M['roofO'] = toon('roofO', '#ff9a3c', .6, tex='roof', c2='#f08530', scale=.6, shade_col='#f0b8c8')
    M['roofP'] = toon('roofP', '#9b6be0', .6, tex='roof', c2='#8758cc', scale=.6, shade_col='#c4b4f0')
    M['glass'] = toon('glass', '#8fd3ff', .1, shade_col=S)
    M['glassD'] = toon('glassD', '#3d5d8f', .2)
    M['frame'] = toon('frame', '#ffffff', .7, shade_col=S)
    M['door'] = toon('door', '#9a5a32', .8, tex='plank', c2='#8a4f2c', scale=.7, shade_col=S)
    M['metal'] = toon('metal', '#7c8796', .35, metal=1, shade_col=S)
    M['gold'] = toon('gold', '#ffcf3a', .3, metal=1, shade_col='#f0c890')
    M['dark'] = toon('dark', '#2a2236', .9, ramp=(1, 1, 1))
    M['fire'] = toon('fire', '#ffb347', .9, emit=1.6, ramp=(1, 1, 1))
    M['lamp'] = toon('lamp', '#fff1a8', .9, emit=1.0, ramp=(1, 1, 1))
    M['crystal'] = toon('crystal', '#b58cff', .2, emit=.8, ramp=(.85, 1, 1))
    M['cloth1'] = toon('cloth1', '#7b4fd6', .9, tex='stripe', c2='#ffd34d', scale=.6, shade_col='#c4b4f0')
    M['clothR'] = toon('clothR', '#e8434f', .9, tex='stripe', c2='#ffffff', scale=.7, shade_col='#e8b0d8')
    M['clothB'] = toon('clothB', '#3d7fe0', .9, shade_col='#b8b8f0')
    M['flowerR'] = toon('flowerR', '#ff5f7e', .9, shade_col='#f0b0d8')
    M['flowerY'] = toon('flowerY', '#ffe14a', .9, shade_col='#f0d0a0')
    M['flowerW'] = toon('flowerW', '#ffffff', .9, shade_col='#d0d4f4')
    M['flowerB'] = toon('flowerB', '#7cb6ff', .9, shade_col='#b8c0f0')
    M['water'] = toon('water', '#5ec8f0', .05, water=gpx((P(1360), 4.0, 1.74))[1] / 510, ramp=(1, 1, 1))
    M['water2'] = toon('water2', '#6fd2f4', .05, water=gpx((P(1360), .9, 5.32))[1] / 510, ramp=(1, 1, 1))
    M['hay'] = toon('hay', '#f2c94c', .9, shade_col='#f0d0a0')
    M['sign'] = toon('sign', '#c88a50', .8, tex='plank', c2='#b87b45', scale=.8, shade_col=S)

def calib():
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('Cam'); cd.type = 'ORTHO'; cd.ortho_scale = 224
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.rotation_euler = (math.pi / 2 - T, 0, 0)
    cam.location = (112, -100, 30)
    sc.render.resolution_x = 2240; sc.render.resolution_y = 560
    bpy.context.view_layer.update()
    y0 = (1 - world_to_camera_view(sc, cam, Vector((0, 0, 0))).y) * 560
    cam.location.z += (398 - y0) / (10 * math.cos(T))
    cd.clip_start = .1; cd.clip_end = 400
    bpy.context.view_layer.update()
    return cam

def gpx(p):
    sc = bpy.context.scene
    v = world_to_camera_view(sc, sc.camera, Vector(p)); return (v.x * 2240, (1 - v.y) * 560)

def zpx(ypx, Y=0.0):
    """world Z whose projection at depth Y lands on game y = ypx"""
    return (398 - ypx) / (10 * math.cos(T)) + (Y * math.tan(T) * 0 )

# ---------------- props ----------------
def tree(x, y, s=1.0, kind='leaf', seed=1):
    cyl(x, y, 0, 6 * s, .9 * s, M['bark'], n=10, r2=.6 * s, name='trunk')
    rnd = random.Random(seed)
    for i in range(5):
        a = i / 5 * 6.28 + rnd.random()
        blob(x + math.cos(a) * 2.4 * s, y + math.sin(a) * 1.2 * s, (8 + rnd.random() * 2.5) * s, 2.8 * s, M[kind if i % 2 else 'leaf'], sub=2, seed=seed * 7 + i, name='crown')
    blob(x, y - .5, 11 * s, 3.4 * s, M[kind], sub=2, seed=seed * 3, name='crownTop')

def bush(x, y, s=1.0, flowers='flowerR', seed=2):
    rnd = random.Random(seed)
    for i in range(3):
        blob(x + (i - 1) * 1.6 * s, y + rnd.random() * .6, 1.2 * s, 1.6 * s, M['leaf'], sz=.8, sub=2, seed=seed + i, name='bush')
    if flowers:
        for i in range(7):
            blob(x + (rnd.random() - .5) * 4 * s, y - 1.2 * s, 1.3 * s + rnd.random() * 1.1 * s, .35 * s, M[flowers], sub=1, smooth=False, seed=i, name='flower')

def flowerbed(x0, x1, y, seed=3):
    rnd = random.Random(seed)
    box(x0, x1, y - .9, y + .9, 0, .5, M['wood'], name='bed')
    x = x0 + .5
    while x < x1 - .3:
        blob(x, y, .9, .55, M['leaf'], sub=1, smooth=False, seed=int(x * 7), name='bedleaf')
        blob(x + .2, y - .4, 1.3 + rnd.random() * .3, .38, M[rnd.choice(['flowerR', 'flowerY', 'flowerW', 'flowerB'])], sub=1, smooth=False, seed=int(x * 9), name='bedflower')
        x += .9 + rnd.random() * .5

def barrel(x, y, s=1.0):
    cyl(x, y, 0, 2.2 * s, 1.0 * s, M['wood'], n=14, name='barrel')
    for z in (.4, 1.8): cyl(x, y, z * s, z * s + .18, 1.04 * s, M['metal'], n=14, name='hoop')

def crate(x, y, s=1.0, z=0):
    box(x - s, x + s, y - s, y + s, z, z + 2 * s, M['wood'], name='crate')
    box(x - s - .05, x + s + .05, y - s - .05, y - s + .1, z + .1 * s, z + .35 * s, M['beam'], name='crateBand')
    box(x - s - .05, x + s + .05, y - s - .05, y - s + .1, z + 1.65 * s, z + 1.9 * s, M['beam'], name='crateBand')

def lamp_post(x, y=-5.2):
    cyl(x, y, 0, 7.5, .22, M['metal'], n=8, name='post')
    cyl(x, y, 0, .5, .45, M['metal'], n=8, name='postBase')
    box(x - .55, x + .55, y - .55, y + .55, 7.5, 8.8, M['lamp'], name='lampGlass')
    cone(x, y, 8.8, 9.8, .9, M['metal'], n=4, name='lampCap')

def window(x, z, w=2.4, h=3.0, y=-.12, box_flowers=True, shutters=True, glass='glass', frame='frame'):
    box(x - w / 2 - .25, x + w / 2 + .25, y - .05, y + .1, z - .25, z + h + .25, M[frame], name='wframe')
    box(x - w / 2, x + w / 2, y - .12, y + .05, z, z + h, M[glass], name='wglass')
    box(x - .1, x + .1, y - .16, y, z, z + h, M[frame], name='wmull')
    box(x - w / 2, x + w / 2, y - .16, y, z + h / 2 - .1, z + h / 2 + .1, M[frame], name='wmull')
    if shutters:
        for sg in (-1, 1):
            box(x + sg * (w / 2 + .3) - .55, x + sg * (w / 2 + .3) + .55, y - .2, y, z, z + h, M['roofB' if sg else 'roofB'], name='shutter')
    if box_flowers:
        box(x - w / 2 - .3, x + w / 2 + .3, y - .8, y, z - .7, z - .15, M['wood'], name='wbox')
        for i in range(6):
            blob(x - w / 2 + i * w / 5, y - .45, z - .05, .38, M[['flowerR', 'flowerY', 'flowerW'][i % 3]], sub=1, smooth=False, seed=i, name='wflower')

def arch_door(x, w=2.6, h=4.6, y=-.15, m='door'):
    box(x - w / 2 - .3, x + w / 2 + .3, y, y + .1, 0, h + .3, M['beam'], name='doorframe')
    box(x - w / 2, x + w / 2, y - .1, y + .05, 0, h - w / 2, M[m], name='door')
    n = 10
    v = [(x - w / 2, y - .1, h - w / 2)]
    for i in range(n + 1):
        a = math.pi - math.pi * i / n
        v.append((x + math.cos(a) * w / 2, y - .1, h - w / 2 + math.sin(a) * w / 2))
    mesh('doorTop', v, [tuple(range(len(v)))], M[m])
    cyl(x + w / 2 - .5, y - .2, 2.0, 2.2, .18, M['gold'], n=8, name='knob')

def timber(x0, x1, z0, z1, y=-.08, step=3.2):
    for xx in frange(x0, x1, step):
        box(xx - .18, xx + .18, y - .1, y + .02, z0, z1, M['beam'], name='timber')
    box(x0, x1, y - .12, y + .02, z0 - .18, z0 + .18, M['beam'], name='timberH')
    box(x0, x1, y - .12, y + .02, z1 - .18, z1 + .18, M['beam'], name='timberH')

def disc(x, y, z, r, m, n=24, name='disc'):
    v = [(x + r * math.cos(2 * math.pi * i / n), y, z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    return mesh(name, v, [tuple(range(n))], m)

def frange(a, b, s):
    out = []; x = a
    while x <= b + 1e-6: out.append(x); x += s
    return out

def sign_board(x, z, w=7.0, h=1.8, y=-.6):
    box(x - w / 2, x + w / 2, y - .15, y + .15, z - h / 2, z + h / 2, M['sign'], name='sign')
    box(x - w / 2 - .15, x + w / 2 + .15, y - .2, y + .2, z - h / 2 - .15, z - h / 2 + .05, M['woodD'], name='signEdge')
    box(x - w / 2 - .15, x + w / 2 + .15, y - .2, y + .2, z + h / 2 - .05, z + h / 2 + .15, M['woodD'], name='signEdge')

# ---------------- main layer ----------------
def build_main():
    use(coll('main'))
    # ground: lawn behind, sidewalk, curb, cobbled road, flower verge
    box(-2, 226, 0, 14, -.3, 0, M['grass'], name='lawn')
    box(-2, 226, -5.2, 0, -.3, .12, M['walk'], name='sidewalk')
    box(-2, 226, -5.7, -5.2, -.3, .3, M['curb'], name='curb')
    box(-2, 226, -27, -5.7, -.4, 0, M['road'], name='road')
    box(-2, 226, -40, -27, -.4, .05, M['grass'], name='verge')
    # verge flowers & grass tufts along the bottom edge
    rnd = random.Random(11)
    x = 0
    while x < 224:
        blob(x, -28.5 - rnd.random() * 2, .5, .9 + rnd.random() * .5, M['grassD'], sz=.9, sub=1, smooth=False, seed=int(x * 3), name='tuft')
        if rnd.random() < .45:
            blob(x + .5, -28 - rnd.random() * 2, 1.1, .4, M[rnd.choice(['flowerR', 'flowerY', 'flowerW', 'flowerB'])], sub=1, smooth=False, seed=int(x * 5), name='vflower')
        x += 1.2 + rnd.random() * 1.8

    # ---- mine cliff + entrance (x 0..27, entrance at 17.3) ----
    for i, (x, z, r, sx, sz) in enumerate([(2, 10, 11, 1.1, 1.4), (10, 20, 10, 1.3, 1.2), (21, 14, 8, 1.2, 1.4), (5, 28, 8, 1.4, .9),
                                           (16, 29, 7, 1.5, .7), (26, 6, 5, 1.1, 1.2), (-2, 22, 9, 1, 1.3), (12, 3, 6, 1.6, .7)]):
        blob(x, 6 + i * .3, z, r, M['rock'], sx=sx, sz=sz, sub=2, smooth=False, seed=40 + i, name='cliff')
    for i, (x, z, r) in enumerate([(4, 37, 5), (12, 35, 6), (20, 33, 4.5), (-1, 34, 5), (24, 22, 3.5)]):
        blob(x, 5, z, r, M['moss'], sx=1.3, sz=.55, sub=2, smooth=False, seed=60 + i, name='mossCap')
    tree(25, 9, .9, 'leaf', seed=5)
    ex = P(173)
    box(ex - 4.6, ex + 4.6, -.6, 2, 0, 10.5, M['dark'], name='mineHole')
    for sg in (-1, 1):
        box(ex + sg * 4.2 - .55, ex + sg * 4.2 + .55, -1.3, -.3, 0, 10.4, M['woodD'], name='minePost')
    box(ex - 5.6, ex + 5.6, -1.4, -.2, 10.0, 11.3, M['woodD'], name='mineLintel')
    sign_board(ex, zpx(274), 7.8, 2.0, y=-1.6)
    for rx in (-1.2, 1.2):
        box(ex + rx - .15, ex + rx + .15, -12, 1.5, 0, .25, M['metal'], name='rail')
    for yy in frange(-11, 1, 1.4):
        box(ex - 1.8, ex + 1.8, yy - .3, yy + .3, -.05, .12, M['woodD'], name='sleeper')
    for tx in (P(98), P(246)):
        cyl(tx, -1.5, 0, 6.2, .25, M['woodD'], n=8, name='torchPost')
        cone(tx, -1.5, 6.2, 7.0, .55, M['metal'], n=8, name='torchCup')
        blob(tx, -1.5, 7.4, .6, M['fire'], sz=1.5, sub=1, smooth=False, name='torchFire')
    # crystal cart near the guard
    cx = P(283)
    box(cx - 2, cx + 2, -3.4, -1.6, .8, 2.2, M['wood'], name='cart')
    for wx in (cx - 1.3, cx + 1.3):
        cyl(wx, -3.5, .8, .8, .8, M['woodD'], n=12, name='wheel').rotation_euler = (math.pi / 2, 0, 0)
    for i, (dx, dz) in enumerate([(-1, 2.6), (0, 3.0), (1, 2.5), (.4, 2.4)]):
        cone(cx + dx, -2.5, 2.1, 2.1 + dz * .7, .45, M['crystal'], n=5, name='crystal')

    # ---- guard post (x ~ 300) ----
    gx = P(325)
    box(gx - 1.6, gx + 1.6, -.4, 2.6, 0, 6.5, M['wood'], name='booth')
    roof_gable_front(gx - 1.6, gx + 1.6, -.4, 2.6, 6.5, 8.6, M['roofB'], over=.5, name='boothRoof')
    box(gx - 1.0, gx + 1.0, -.5, -.3, 3.0, 5.0, M['glassD'], name='boothWin')
    cyl(gx + 2.4, -1, 0, 11, .15, M['metal'], n=6, name='flagPole')
    box(gx + 2.5, gx + 5.2, -1.05, -.95, 8.2, 10.6, M['clothB'], name='flag')

    # ---- forge (x 350..545), chimney top at game (527,173) ----
    fx0, fx1 = P(350), P(545)
    box(fx0, fx1, 0, 9, 0, 7.6, M['stone'], name='forgeBase')
    box(fx0, fx1, .3, 9, 7.6, 14.5, M['plaster'], name='forgeUp')
    timber(fx0 + .2, fx1 - .2, 7.7, 14.4, y=.22, step=3.9)
    roof_ridge_x(fx0, fx1, .3, 9, 14.5, 20.5, M['roofR'], over=1.0, name='forgeRoof')
    box(P(515), P(541), 2.5, 5.5, 12, zpx(173) + 1.0, M['stone'], name='chimney')
    box(P(512), P(544), 2.2, 5.8, zpx(173) + .4, zpx(173) + 1.4, M['stone'], name='chimneyTop')
    # open furnace
    box(P(368), P(424), -.3, 1, 0, 5.4, M['stoneW'], name='furnaceArch')
    box(P(374), P(418), -.45, .9, .3, 4.4, M['fire'], name='furnace')
    box(P(374), P(418), -.5, .9, 3.6, 4.4, M['dark'], name='furnaceTop')
    window(P(470), 2.6, 2.6, 2.8, y=-.05, shutters=False)
    for wx in (P(395), P(470), P(520)):
        window(wx, 9.3, 2.0, 2.6, y=.15, box_flowers=False, shutters=True)
    sign_board(P(447), zpx(249), 7.4, 2.0, y=-.9)
    # anvil + barrels + firewood
    box(P(430), P(452), -3.0, -1.8, 0, 1.4, M['woodD'], name='anvilStump')
    box(P(424), P(458), -3.1, -1.7, 1.4, 2.3, M['metal'], name='anvil')
    barrel(P(500), -1.8); barrel(P(522), -2.4, .85)
    for i in range(3):
        for j in range(3 - i):
            cyl(P(362) + j * 1.0 + i * .5, -1.6, .45 + i * .85, .45 + i * .85, .45, M['wood'], n=8, name='log').rotation_euler = (math.pi / 2, 0, 0)

    # ---- inn (x 590..870), chimney top at (647,147) ----
    ix0, ix1 = P(590), P(870)
    box(ix0, ix1, 0, 10, 0, 8.2, M['stone'], name='innBase')
    box(ix0 - .4, ix1 + .4, -.6, 10, 8.2, 17.2, M['plaster'], name='innUp')
    timber(ix0 - .2, ix1 + .2, 8.3, 17.1, y=-.62, step=3.5)
    roof_ridge_x(ix0 - .4, ix1 + .4, -.6, 10, 17.2, 25, M['roofO'], over=1.2, name='innRoof')
    roof_gable_front(P(690), P(780), -1.6, 3, 17.2, 23.8, M['roofO'], over=.8, name='innDormerRoof')
    box(P(690), P(780), -1.6, 3, 17.2, 17.3, M['plaster'], name='dormerSill')
    gable_wall(P(690), P(780), -1.62, 17.2, 23.5, M['plaster'], name='dormerWall')
    window(P(735), 18.4, 2.2, 2.6, y=-1.7, box_flowers=False, shutters=False)
    box(P(640), P(656), 3, 6, 20, zpx(147) + .8, M['stone'], name='innChimney')
    box(P(637), P(659), 2.7, 6.3, zpx(147) + .2, zpx(147) + 1.1, M['stone'], name='innChimneyTop')
    arch_door(P(706), 3.0, 5.6)
    for wx in (P(640), P(800)):
        window(wx, 2.4, 2.8, 3.0)
    for wx in (P(640), P(706), P(770), P(830)):
        window(wx, 11.0, 2.4, 3.2, y=-.7)
    box(P(660), P(752), -2.2, -.1, 6.0, 6.25, M['woodD'], name='awningBar')
    mesh('awning', [(P(660), -.1, 7.6), (P(752), -.1, 7.6), (P(752), -2.6, 6.0), (P(660), -2.6, 6.0)], [(0, 1, 2, 3)], M['clothR'])
    cyl(P(873), -1.0, 12.4, 12.6, .12, M['metal'], n=6, name='lanternArm').rotation_euler = (0, math.pi / 2, 0)
    box(P(866), P(880), -1.4, -.6, 10.4, 12.0, M['lamp'], name='innLantern')
    sign_board(P(612), 9.6, 4.0, 2.0, y=-1.4)
    barrel(P(600), -1.6); barrel(P(616), -2.8, .9)
    for px_ in (P(670), P(745)):
        cyl(px_, -1.2, 0, 1.2, .8, M['roofO'], n=10, r2=1.0, name='pot'); bush(px_, -1.2, .45, 'flowerY', seed=int(px_))

    # ---- town hall (x 930..1190) with clock tower centred on 1060 ----
    hx0, hx1 = P(930), P(1190)
    box(hx0, hx1, 0, 11, 0, 15, M['stoneW'], name='hall')
    roof_ridge_x(hx0, hx1, 0, 11, 15, 21, M['roofB'], over=1.0, name='hallRoof')
    tx0, tx1 = P(1030), P(1090)
    box(tx0, tx1, -1.0, 5, 0, 31, M['stoneW'], name='tower')
    box(tx0 - .4, tx1 + .4, -1.4, 5.4, 30.6, 31.6, M['stone'], name='towerRim')
    mesh('spire', [(tx0 - .6, -1.6, 31.6), (tx1 + .6, -1.6, 31.6), (tx1 + .6, 5.6, 31.6), (tx0 - .6, 5.6, 31.6), ((tx0 + tx1) / 2, 2, 40.5)],
         [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], M['roofB'])
    cyl(P(1060), 2, 40.3, 42.5, .1, M['gold'], n=6, name='spireTip')
    cx_, cz_ = P(1060), 26.2
    disc(cx_, -1.1, cz_, 2.2, M['frame'], name='clock')
    disc(cx_, -1.15, cz_, 1.9, M['plaster'], name='clockFace')
    box(cx_ - .12, cx_ + .12, -1.3, -1.2, cz_ - .1, cz_ + 1.6, M['dark'], name='hand')
    box(cx_ - .1, cx_ + 1.1, -1.3, -1.2, cz_ - .12, cz_ + .12, M['dark'], name='hand')
    arch_door(P(1060), 3.4, 6.2, y=-1.15, m='door')
    for wx in (P(960), P(1000), P(1120), P(1160)):
        window(wx, 3.0, 2.2, 3.4, shutters=False)
        window(wx, 9.6, 2.2, 3.4, shutters=False, box_flowers=False)
    for fxp in (P(940), P(1180)):
        cyl(fxp, -.3, 15, 23, .12, M['metal'], n=6, name='hallFlagPole')
        box(fxp + .1, fxp + 2.6, -.35, -.25, 20.6, 22.6, M['clothR'], name='hallFlag')
    for sx in (P(1000), P(1120)):
        box(sx - 1.6, sx + 1.6, -1.2, -.2, 0, .6, M['stone'], name='planter'); bush(sx, -.7, .6, 'flowerR', seed=int(sx))

    # ---- plaza + fountain (centre 1360) ----
    box(P(1215), P(1500), -5.2, 0, .12, .16, M['walk'], name='plazaTiles')
    fxc = P(1360)
    cyl(fxc, -1.5, 0, 1.7, 6.2, M['stoneW'], n=32, name='basin')
    cyl(fxc, -1.5, 1.72, 1.76, 5.5, M['water'], n=32, name='basinWater')
    cyl(fxc, -1.5, 1.5, 4.6, .8, M['stoneW'], n=16, name='pillar')
    cyl(fxc, -1.5, 4.6, 5.3, 2.4, M['stoneW'], n=24, r2=2.8, name='bowl')
    cyl(fxc, -1.5, 5.31, 5.34, 2.4, M['water2'], n=24, name='bowlWater')
    cyl(fxc, -1.5, 5.3, 7.0, .35, M['stoneW'], n=12, name='spout')
    blob(fxc, -1.5, 7.3, .5, M['water2'], sub=1, name='spray')
    tree(P(1240), 3, 1.0, 'leafY', seed=8); tree(P(1478), 3, .95, 'leaf', seed=9)
    for bx in (P(1268), P(1452)):
        box(bx - 1.8, bx + 1.8, -2.6, -1.8, .9, 1.15, M['wood'], name='bench')
        box(bx - 1.8, bx + 1.8, -1.9, -1.7, 1.15, 2.3, M['wood'], name='benchBack')
        for lx in (bx - 1.5, bx + 1.5): box(lx - .15, lx + .15, -2.6, -1.8, 0, .9, M['metal'], name='benchLeg')
    flowerbed(P(1300) - 2, P(1300) + 2, -.8, seed=4); flowerbed(P(1420) - 2, P(1420) + 2, -.8, seed=5)

    # ---- rune library (x 1490..1720) ----
    lx0, lx1 = P(1490), P(1720)
    box(lx0, lx1, 0, 10, 0, 16, M['plasterB'], name='lib')
    for px_ in frange(lx0, lx1, (lx1 - lx0) / 5):
        box(px_ - .45, px_ + .45, -.5, .1, 0, 16, M['stoneW'], name='libPillar')
    box(lx0 - .5, lx1 + .5, -.8, 10.5, 16, 17, M['stoneW'], name='libCornice')
    roof_gable_front(lx0, lx1, -.8, 10.5, 17, 25.5, M['roofT'], over=.8, name='libRoof')
    gable_wall(lx0 + .3, lx1 - .3, -1.0, 17, 24.6, M['plasterB'], name='libGable')
    disc(P(1605), -1.1, 20.6, 1.9, M['frame'], name='roseFrame')
    disc(P(1605), -1.15, 20.6, 1.5, M['glass'], name='rose')
    for wx in (P(1520), P(1560), P(1648), P(1688)):
        box(wx - 1.4, wx + 1.4, -.1, .05, 6, 12.5, M['frame'], name='libWinFrame')
        box(wx - 1.1, wx + 1.1, -.2, 0, 6.3, 12.2, M['glass'], name='libWin')
        box(wx - .08, wx + .08, -.25, 0, 6.3, 12.2, M['frame'], name='libMull')
    arch_door(P(1605), 3.2, 6.0, y=-.2, m='door')
    for bx in (P(1530), P(1680)):
        crate(bx, -1.6, .8)
    box(P(1585), P(1625), -2.4, -1.4, 0, 1.0, M['stone'], name='bookStand')
    box(P(1590), P(1620), -2.3, -1.5, 1.0, 1.5, M['roofP'], name='book')

    # ---- merchant tent (x 1830..1970) ----
    tx0, tx1 = P(1830), P(1970)
    for px_ in (tx0 + .4, tx1 - .4):
        cyl(px_, -1, 0, 8.5, .2, M['woodD'], n=6, name='tentPole')
    mesh('tentRoof', [(tx0 - 1, -2.8, 8), (tx1 + 1, -2.8, 8), (tx1, 4, 12.4), (tx0, 4, 12.4)], [(0, 1, 2, 3)], M['cloth1'])
    mesh('tentBack', [(tx0, 4, 0), (tx1, 4, 0), (tx1, 4, 12.4), (tx0, 4, 12.4)], [(0, 1, 2, 3)], M['cloth1'])
    for i in range(7):
        xx = tx0 - 1 + i * (tx1 - tx0 + 2) / 6
        mesh('valance', [(xx - 1.1, -2.85, 8), (xx + 1.1, -2.85, 8), (xx, -2.95, 6.9)], [(0, 1, 2)], M['gold' if i % 2 else 'cloth1'])
    box(tx0 + 1, tx1 - 1, -2.0, -.2, 0, 2.4, M['wood'], name='counter')
    for i, mm in enumerate(['crystal', 'gold', 'flowerB', 'crystal', 'flowerR']):
        blob(tx0 + 2.4 + i * 2.2, -1.1, 2.9, .55, M[mm], sub=1, smooth=False, name='ware')
    box(P(1900) - .5, P(1900) + .5, -2.9, -2.3, 6.2, 7.4, M['lamp'], name='tentLamp')
    crate(P(1795), -1.4, .9); crate(P(1795), -1.4, .7, z=1.8); barrel(P(1990), -1.6)

    # ---- forest edge + fence (x 2000..2240) ----
    for i, (x, s, k) in enumerate([(P(2030), 1.0, 'leaf'), (P(2120), 1.15, 'leafY'), (P(2200), 1.05, 'leaf'), (P(2250), 1.2, 'leaf'), (P(2165), .8, 'leaf')]):
        tree(x, 4 + i % 2 * 2, s, k, seed=20 + i)
    for xx in frange(P(2060), P(2240), 1.8):
        box(xx - .2, xx + .2, -.6, -.2, 0, 2.6, M['wood'], name='fencePost')
    box(P(2060), P(2240), -.65, -.45, 1.6, 1.9, M['wood'], name='fenceRail')
    box(P(2060), P(2240), -.65, -.45, .7, 1.0, M['wood'], name='fenceRail')
    bush(P(2090), -1.0, 1.0, 'flowerW', seed=30); bush(P(2185), -1.0, 1.1, 'flowerB', seed=31)

    # ---- in-between greenery + lamps + hay ----
    for (x, s, f) in [(P(565), .8, 'flowerY'), (P(895), .9, 'flowerR'), (P(1205), .8, 'flowerW'), (P(1750), .9, 'flowerY'), (P(1810), .7, 'flowerR')]:
        bush(x, .6, s, f, seed=int(x))
    tree(P(575), 5, .8, 'leafY', seed=12); tree(P(905), 6, .9, 'leaf', seed=13); tree(P(1745), 6, .85, 'leafY', seed=14)
    for lx in (322, 896, 1220, 1740, 2070):
        lamp_post(P(lx))
    box(P(530) - 1.6, P(530) + 1.6, -3.2, -1.6, 0, 1.6, M['hay'], name='hay')

def lights_main():
    sc = bpy.context.scene
    sun = bpy.data.lights.new('Sun', 'SUN'); sun.energy = 4.2; sun.color = (1.0, .95, .86); sun.angle = math.radians(2)
    so = bpy.data.objects.new('Sun', sun); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), math.radians(-38), math.radians(-25))
    w = bpy.data.worlds.get('W') or bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = hexc('#bfe2ff'); bg.inputs['Strength'].default_value = 1.15
    sc.render.use_freestyle = True; sc['freestyle'] = True
    sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 1.6
    fs = bpy.context.view_layer.freestyle_settings
    fs.crease_angle = math.radians(120)
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new('L')
    ls.select_by_visibility = True; ls.select_by_edge_types = True
    ls.select_silhouette = True; ls.select_border = True; ls.select_crease = False; ls.select_external_contour = True
    ls.linestyle.color = hexc('#4a2c38')[:3]; ls.linestyle.thickness = 1.6
    try: ls.linestyle.alpha = 1.0
    except Exception: pass

def wrap(fn, x, W, margin=26):
    fn(x)
    if x < margin: fn(x + W)
    if x > W - margin: fn(x - W)

def build_far():
    """level camera: game y = 398 - z*10. W = 140 units (1400 px)."""
    use(coll('far')); W = 140
    mtn = toon('mtn', '#9cc0ee', .9, shade_col='#c6d0f4', ramp=(.82, .93, 1.))
    mtn2 = toon('mtn2', '#b4d0f4', .9, shade_col='#d4dcf6', ramp=(.85, .95, 1.))
    snow = toon('snow', '#ffffff', .9, shade_col='#dfe6fb', ramp=(.88, .96, 1.))
    cloud = toon('cloud', '#ffffff', .9, shade_col='#dce9fb', ramp=(.9, .97, 1.02))
    rnd = random.Random(3)
    def peak(xx, y, top, r, m, sd, cap=True):
        z0 = -14; h = top - z0
        o = cone(xx, y, z0, top, r, m, n=7, name='peak')
        o.rotation_euler = (0, 0, sd % 7 * .37)
        o.location = (0, 0, 0)
        import mathutils
        o.data.transform(mathutils.Matrix.Translation((-xx, -y, 0))); o.data.transform(mathutils.Matrix.Rotation(sd % 7 * .37, 4, 'Z')); o.data.transform(mathutils.Matrix.Translation((xx, y, 0)))
        o.rotation_euler = (0, 0, 0)
        if cap:
            ch = min(5.5, h * .3); cr = r * ch / h * 1.12
            c = cone(xx, y - .3, top - ch, top + .05, cr, snow, n=7, name='cap')
            c.data.transform(mathutils.Matrix.Translation((-xx, -y + .3, 0))); c.data.transform(mathutils.Matrix.Rotation(sd % 7 * .37, 4, 'Z')); c.data.transform(mathutils.Matrix.Translation((xx, y - .3, 0)))
    x = 0
    while x < W:
        top = 12 + rnd.random() * 7; r = 13 + rnd.random() * 6; sd = int(x * 11)
        wrap(lambda xx, top=top, r=r, sd=sd: peak(xx, 30, top, r, mtn2, sd, cap=top > 15), x, W); x += 12 + rnd.random() * 7
    x = 6
    while x < W:
        top = 7 + rnd.random() * 6; r = 11 + rnd.random() * 5; sd = int(x * 7)
        wrap(lambda xx, top=top, r=r, sd=sd: peak(xx, 20, top, r, mtn, sd, cap=top > 10.5), x, W); x += 14 + rnd.random() * 8
    x = 8
    while x < W:
        zc = 24 + rnd.random() * 12; sd = int(x * 5); n = rnd.randint(3, 5)
        def c1(xx, zc=zc, sd=sd, n=n):
            rr = random.Random(sd)
            for k in range(n):
                blob(xx + (k - n / 2) * 2.6, 10, zc + rr.random() * 1.6, 2.2 + rr.random() * 1.6, cloud, sx=1.25, sz=.8, sub=2, seed=sd + k, name='cloud')
            box(xx - n * 1.3 - .5, xx + n * 1.3 - 1.5, 10, 10.5, zc - 1.3, zc - .2, cloud, name='cloudBase')
        wrap(c1, x, W); x += 22 + rnd.random() * 16

def build_mid():
    use(coll('mid')); W = 180
    hill = toon('hill', '#86d86c', .9, tex='noise', c2='#74c65e', scale=.22, shade_col='#c4dcf2', ramp=(.8, .92, 1.02))
    hill2 = toon('hill2', '#a2e27a', .9, tex='noise', c2='#90d46c', scale=.22, shade_col='#d0e4f4', ramp=(.82, .94, 1.02))
    rnd = random.Random(7)
    x = 0
    while x < W:
        r = 9 + rnd.random() * 5; sd = int(x * 13)
        def h1(xx, r=r, sd=sd):
            blob(xx, 14, -r * .35, r, hill2, sx=1.9, sz=1.0, sub=2, smooth=True, seed=sd, name='hillB')
        wrap(h1, x, W); x += 13 + rnd.random() * 6
    x = 4
    while x < W:
        r = 8 + rnd.random() * 4; sd = int(x * 17)
        def h2(xx, r=r, sd=sd):
            blob(xx, 8, -r * .55, r, hill, sx=2.0, sz=.95, sub=2, smooth=True, seed=sd, name='hill')
        wrap(h2, x, W)
        if rnd.random() < .75:
            k = rnd.randint(2, 4); off = [rnd.random() * 10 - 5 for _ in range(k)]; hh = [3.5 + rnd.random() * 1.5 for _ in range(k)]
            def t1(xx, off=off, hh=hh, sd=sd):
                for i, o in enumerate(off):
                    cyl(xx + o, 4, 0, hh[i], .35, M['bark'], n=6, name='mtrunk')
                    blob(xx + o, 4, hh[i] + 1.6, 1.9, M['leaf'] if (sd + i) % 3 else M['leafY'], sub=2, smooth=True, seed=sd + i, name='mtree')
            wrap(t1, x, W)
        x += 12 + rnd.random() * 7
    # cottages
    for cx_ in (22, 98, 150):
        def ct(xx, cx_=cx_):
            box(xx - 2.4, xx + 2.4, 5, 8, 0, 3.6, M['plaster'], name='cot')
            roof_ridge_x(xx - 2.4, xx + 2.4, 5, 8, 3.6, 6.0, M['roofR' if cx_ % 2 else 'roofB'], over=.4, name='cotRoof')
            box(xx - .5, xx + .5, 4.9, 5, 0, 1.8, M['door'], name='cotDoor')
        wrap(ct, cx_, W)
    # windmill + storybook castle on the far hill
    wx = 128
    cyl(wx, 6, 0, 11, 1.8, M['plaster'], n=10, r2=1.3, name='mill')
    cone(wx, 6, 11, 14, 2.0, M['roofR'], n=10, name='millCap')
    for k in range(4):
        a = k * math.pi / 2 + .3
        mesh('blade', [(wx, 3.9, 10.5), (wx + math.cos(a) * 6 - math.sin(a) * .9, 3.9, 10.5 + math.sin(a) * 6 + math.cos(a) * .9),
                       (wx + math.cos(a) * 6 + math.sin(a) * .9, 3.9, 10.5 + math.sin(a) * 6 - math.cos(a) * .9)], [(0, 1, 2)], M['plaster'])
    kx = 62
    before = set(bpy.data.objects)
    box(kx - 6, kx + 6, 16, 19, 4, 11, M['stoneW'], name='keep')
    for tx, th in ((kx - 6.5, 15), (kx + 6.5, 15), (kx, 19)):
        cyl(tx, 16, 4, th, 1.6, M['stoneW'], n=12, name='ctower')
        cone(tx, 16, th, th + 4.2, 2.0, M['roofB'], n=12, name='ctowerRoof')
        cyl(tx, 16, th + 4.2, th + 5.6, .06, M['metal'], n=4, name='cflagPole')
        box(tx, tx + 1.4, 15.95, 16.05, th + 4.8, th + 5.6, M['clothR'], name='cflag')
    box(kx - 1.2, kx + 1.2, 15.9, 16, 4, 7.4, M['door'], name='cgate')
    import mathutils
    T = mathutils.Matrix.Translation((kx, 16, 0)) @ mathutils.Matrix.Scale(.5, 4) @ mathutils.Matrix.Translation((-kx, -16, 0))
    for o in set(bpy.data.objects) - before:
        if o.type == 'MESH': o.data.transform(T)
def show_only(name):
    for c in bpy.data.collections:
        if c.name in ('main', 'far', 'mid'):
            c.hide_render = c.name != name; c.hide_viewport = c.name != name

def render_layer(name):
    sc = bpy.context.scene; cam = sc.camera
    show_only(name)
    if name == 'main':
        setup_render(2240, 560, True); cam.data.ortho_scale = 224; cam.location.x = 112
        render_passes(OUT, 'main', data=True)
    else:
        W = 180 if name == 'mid' else 140
        keep = (tuple(cam.location), tuple(cam.rotation_euler))
        setup_render(W * 10, 560, True); cam.data.ortho_scale = W
        cam.rotation_euler = (math.pi / 2, 0, 0); cam.location = (W / 2, -100, (398 - 280) / 10)
        render_passes(OUT, name, data=False)
        cam.location, cam.rotation_euler = keep
    cam.data.ortho_scale = 224; cam.location.x = 112

def build_all():
    reset_scene(); calib(); mats(); lights_main(); build_main(); build_mid(); build_far(); show_only('main')

if __name__ == '__main__' or globals().get('RUN_ALL'):
    build_all()
