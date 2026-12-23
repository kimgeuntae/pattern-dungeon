"""v6.2 chibi walkers (about 2.3 heads tall) rendered as a 48x64 pixel sprite sheet.

Sheet layout = assets/walk.png used by js/village.js:
  rows ci*3 + d for the 6 heroes (d: 0 front, 1 side facing right, 2 back), 9 columns (0 idle, 1..8 walk)
  row 18: NPCs bran, ethan, loen, mira, lia, mu (front idle)
Every character here is an original design. Run inside Blender:
  g = {'__name__': 'chibi'}; exec(open('<repo>/tools/blender/chibi.py').read(), g); g['render_set'](['sword'])
"""
import bpy, math, os, mathutils
REPO = '/Users/kimu/Desktop/workspace/pattern-dungeon'
exec(open(os.path.join(REPO, 'tools/blender/common.py')).read())
OUT = os.path.join(REPO, 'tools/blender/out/chibi')
TILT = math.radians(16)

SKIN, SKIN_S = '#ffd9b8', '#f0b8a8'
EYE = '#2b2340'
HEROES = {
    'sword': dict(sleeve='#d8dee8', hair='#8a4a26', hs='spiky', top='#3f7fe0', top2='#d8dee8', pants='#3b3f6b', boots='#6e4128', cape='#e8434f', hat=None, prop='sword'),
    'mage': dict(hair='#ffd45e', hs='long', top='#8c5fe0', top2='#ffd45e', pants='#5a3fa8', boots='#3b2f5a', cape=None, hat='witch', prop='staff', robe=True),
    'bard': dict(sleeve='#4fbf6a', hair='#e0663a', hs='bob', top='#ff9a3c', top2='#4fbf6a', pants='#3d7a4a', boots='#6e4128', cape=None, hat='cap', prop='lute'),
    'rogue': dict(sleeve='#5c5670', hair='#3b3346', hs='short', top='#4a4458', top2='#e8434f', pants='#2e2a38', boots='#2a2236', cape=None, hat='hood', prop='dagger'),
    'monk': dict(sleeve='#ffd9b8', hair='#2a2236', hs='buzz', top='#ff8a2a', top2='#ffffff', pants='#ff8a2a', boots='#c88a50', cape=None, hat='band', prop=None),
    'alchemist': dict(hair='#3fc8b8', hs='bob', top='#f4f4f8', top2='#3fc8b8', pants='#46506e', boots='#4a3328', cape=None, hat='goggles', prop='flask', robe=True),
}
NPCS = [  # bran, ethan, loen, mira, lia, mu
    dict(hair='#d8432e', hs='buzz', beard='#d8432e', top='#7a4a2c', top2='#c88a50', pants='#4a3a3a', boots='#3b2a22', hat=None, prop='hammer', skin='#f2c39e', apron='#8a5a3a'),
    dict(hair='#f4f4f4', hs='bob', beard='#f4f4f4', top='#3a68c8', top2='#ffd45e', pants='#2e4a8c', boots='#4a3328', hat='circlet', prop='cane', robe=True),
    dict(hair='#6e4128', hs='short', top='#9aa6b8', top2='#3f7fe0', pants='#3b3f6b', boots='#3b2f2a', hat='helmet', prop='spear'),
    dict(hair='#9a5a32', hs='bun', top='#e8434f', top2='#ffffff', pants='#e8434f', boots='#6e4128', hat=None, prop='mug', robe=True, apron='#ffffff'),
    dict(hair='#a8d8ff', hs='long', top='#6a5ad0', top2='#ffd45e', pants='#4a3fa0', boots='#3b2f5a', hat=None, prop='book', robe=True),
    dict(hair='#5a3fa8', hs='short', top='#6a4fc0', top2='#ffd45e', pants='#3a2a6a', boots='#2a2236', hat='hood', prop='coin', robe=True, shadow=True),
]

_mc = {}
def mat(hexs, **kw):
    k = (hexs, tuple(sorted(kw.items())))
    if k not in _mc:
        _mc[k] = toon('c_' + hexs.strip('#') + str(len(_mc)), hexs, .8, shade_col=kw.get('shade', '#c4bdf0'), ramp=(.76, .92, 1.04), emit=kw.get('emit', 0))
    return _mc[k]

def part(name, builder, parent=None, loc=(0, 0, 0)):
    o = builder(); o.name = name
    if parent:
        o.parent = parent
    return o

def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); (_cur['c'] or bpy.context.scene.collection).objects.link(e)
    e.location = loc
    if parent: e.parent = parent
    return e

def at(o, pivot):
    """move mesh data so `pivot` (world) becomes the object origin"""
    o.data.transform(mathutils.Matrix.Translation((-pivot[0], -pivot[1], -pivot[2])))
    o.location = pivot
    return o

def child(o, p):
    bpy.context.view_layer.update()
    o.parent = p; o.matrix_parent_inverse = p.matrix_world.inverted(); return o

def figure(st, npc=False):
    """Build one character around an empty 'root'; returns (root, rig dict)."""
    use(coll('chibi'))
    root = empty('root', (0, 0, 0))
    skin = mat(st.get('skin', SKIN)); top = mat(st['top']); top2 = mat(st['top2']); pants = mat(st['pants']); boots = mat(st['boots'])
    hair = mat(st['hair']); dark = mat(EYE, shade='#ffffff'); white = mat('#ffffff', shade='#ffffff')
    robe = st.get('robe')
    R = {}
    # legs (pivot at hip)
    for sg, nm in ((-1, 'L'), (1, 'R')):
        hip = (sg * 2.6, 0, 10.5)
        leg = cyl(hip[0], 0, 2.2, 10.5, 2.1, pants, n=10, name='leg' + nm); at(leg, hip)
        b = box(hip[0] - 2.4, hip[0] + 2.4, -3.4, 2.0, 0, 3.4, boots, name='boot' + nm); at(b, hip)
        child(b, leg); child(leg, root); R['leg' + nm] = leg
    # torso
    if robe:
        cyl(0, 0, 3.0, 21.5, 7.8, top, n=16, r2=5.4, name='robe')
        box(-5.9, 5.9, -5.9, -5.0, 9, 21, top2, name='robeTrim') if not st.get('apron') else None
    else:
        cyl(0, 0, 9.5, 21.5, 6.0, top, n=16, r2=5.4, name='torso')
        cyl(0, 0, 9.0, 11.2, 6.3, top2, n=16, name='belt')
    if st.get('apron'):
        box(-4.6, 4.6, -6.9, -6.2, 6, 19, mat(st['apron']), name='apron')
    if st.get('cape'):
        mesh('cape', [(-5.5, 3.5, 21), (5.5, 3.5, 21), (7.5, 6.5, 6), (-7.5, 6.5, 6)], [(0, 1, 2, 3), (3, 2, 1, 0)], mat(st['cape']))
    if 'top2' in st and not robe:
        box(-4.2, 4.2, -6.0, -5.2, 13, 20.5, top2, name='chest')
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('robe', 'robeTrim', 'torso', 'belt', 'apron', 'cape', 'chest') and o.parent is None and o.type == 'MESH']:
        child(o, root)
    # arms (pivot at shoulder)
    for sg, nm in ((-1, 'L'), (1, 'R')):
        sh = (sg * 7.0, 0, 19.5)
        arm = cyl(sh[0], 0, 11.8, 19.8, 2.1, mat(st.get('sleeve', st['top'])), n=10, name='arm' + nm); at(arm, sh)
        hand = blob(sh[0], 0, 11.0, 2.5, skin, sub=1, name='hand' + nm); at(hand, sh)
        child(hand, arm); child(arm, root); R['arm' + nm] = arm
    # head
    head = empty('head', (0, 0, 33), root); R['head'] = head
    face = blob(0, 0, 33, 11.0, skin, sx=1.06, sy=1.0, sz=.95, sub=3, name='face'); child(face, head)
    if st.get('shadow'):
        blob(0, -2.5, 32, 9.5, mat('#1e1830', shade='#ffffff'), sx=1.0, sz=.9, sub=2, name='void'); child(bpy.data.objects[-1] if False else [o for o in bpy.data.objects if o.name.startswith('void')][-1], head)
    for sg in (-1, 1):
        a = math.radians(30)
        ex, ey, ez = sg * math.sin(a) * 10.4, -math.cos(a) * 10.4, 31.5
        if st.get('shadow'):
            e = blob(ex * .8, ey - 2, ez, 1.4, mat('#ffe14a', emit=1.2, shade='#ffffff'), sz=.8, sub=1, name='eye'); child(e, head)
            continue
        e = blob(ex, ey, ez, 1.6, dark, sx=1.0, sy=.6, sz=1.55, sub=2, name='eye'); child(e, head)
        hl = blob(ex + sg * .3, ey - .55, ez + 1.1, .55, white, sub=1, name='eyeHL'); child(hl, head)
        ck = blob(sg * math.sin(math.radians(42)) * 10.3, -math.cos(math.radians(42)) * 10.3, 28.6, 1.3, mat('#ff9aa8', shade='#ffffff'), sy=.4, sz=.6, sub=1, name='cheek'); child(ck, head)
    # hair styles
    hs = st.get('hs', 'short')
    if not st.get('shadow'):
        if hs == 'buzz':
            cap = blob(0, 1.4, 36.2, 11.3, hair, sx=1.06, sy=1.0, sz=.8, sub=3, name='hair')
        else:
            cap = blob(0, 1.6, 35.6, 11.6, hair, sx=1.08, sy=1.0, sz=.9, sub=3, name='hair')
        child(cap, head)
        bang = blob(0, -7.5, 39.5, 6.5, hair, sx=1.5, sy=.6, sz=.55, sub=2, name='bangs'); child(bang, head)
        if hs == 'spiky':
            for i, (x, z, rx) in enumerate([(-6, 44, -.4), (0, 46.5, 0), (6, 44, .4), (-3, 45, -.2), (3, 45, .2)]):
                c = cone(x, 1.5, z - 5, z + 1.5, 2.6, hair, n=6, name='spike'); at(c, (x, 1.5, z - 5)); c.rotation_euler = (0, rx, 0); child(c, head)
        elif hs == 'long':
            l = cyl(0, 3.5, 18, 33, 8.5, hair, n=14, r2=10.5, name='hairLong'); child(l, head)
        elif hs == 'bob':
            l = blob(0, 2.5, 30, 10.8, hair, sx=1.12, sz=.75, sub=2, name='hairBob'); child(l, head)
        elif hs == 'bun':
            l = blob(0, 6, 44, 4.5, hair, sub=2, name='bun'); child(l, head)
        elif hs == 'buzz':
            bpy.data.objects.remove(bang, do_unlink=True)
    if st.get('beard'):
        b = blob(0, -6.5, 25.5, 6.5, mat(st['beard']), sx=1.25, sy=.8, sz=.9, sub=2, name='beard'); child(b, head)
    hat = st.get('hat')
    if hat == 'witch':
        b = cyl(0, 0, 41, 42.2, 15, mat('#5a3fa8'), n=20, name='brim'); child(b, head)
        c = cone(0, 1, 42, 60, 8.5, mat('#6a4fc0'), n=14, name='witchHat'); at(c, (0, 1, 42)); c.rotation_euler = (math.radians(-12), 0, 0); child(c, head)
        bb = cyl(0, 0, 42, 44.4, 8.6, mat('#ffd45e'), n=14, name='hatBand'); child(bb, head)
    elif hat == 'cap':
        c = blob(0, .5, 42, 10, mat('#3fae5a'), sx=1.15, sz=.5, sub=2, name='beret'); child(c, head)
        f = cyl(5, 3, 44, 54, .6, mat('#ffffff'), n=5, r2=1.5, name='feather'); at(f, (5, 3, 44)); f.rotation_euler = (0, math.radians(30), 0); child(f, head)
    elif hat == 'hood':
        h = blob(0, 2.0, 34.5, 12.6, mat(st['top']), sx=1.1, sz=1.02, sub=3, name='hood'); child(h, head)
        if not st.get('shadow'):
            sc_ = cyl(0, 0, 19.5, 23, 6.6, mat(st['top2']), n=14, name='scarf'); child(sc_, root)
    elif hat == 'band':
        bnd = cyl(0, 0, 37.5, 40, 11.3, mat('#e8434f'), n=20, name='headband'); child(bnd, head)
    elif hat == 'goggles':
        for sg in (-1, 1):
            gg = blob(sg * 4.2, -9.2, 41.5, 2.6, mat('#ffd45e'), sy=.6, sub=2, name='goggle'); child(gg, head)
    elif hat == 'circlet':
        bnd = cyl(0, 0, 38.5, 40, 11.2, mat('#ffd45e'), n=20, name='circlet'); child(bnd, head)
    elif hat == 'helmet':
        h = blob(0, 1.0, 37, 12.2, mat('#c8d0dc'), sx=1.05, sz=.85, sub=3, name='helm'); child(h, head)
        p = blob(0, 2, 49, 3.8, mat('#3f7fe0'), sx=.6, sy=1.6, sz=1.1, sub=2, name='plume'); child(p, head)
    # props in the right hand
    pr = st.get('prop'); arm = R['armR']; hx, hz = 6.6, 11.0
    bpy.context.view_layer.update()
    grip = empty('grip', (hx, 0, hz)); child(grip, arm); R['grip'] = grip
    def held(o): child(o, grip)
    if pr == 'sword':
        held(box(hx - .7, hx + .7, -1.2, 1.2, hz - 1, hz + 3, mat('#6e4128'), name='hilt'))
        held(box(hx - 2.8, hx + 2.8, -1.0, 1.0, hz + 3, hz + 4.2, mat('#ffd45e'), name='guard'))
        held(box(hx - .9, hx + .9, -.6, .6, hz + 4.2, hz + 18, mat('#e4ecf6', shade='#b8c4e0'), name='blade'))
    elif pr == 'staff':
        held(cyl(hx, 0, hz - 8, hz + 16, .8, mat('#a8693e'), n=6, name='staff'))
        held(blob(hx, 0, hz + 17.5, 2.6, mat('#7cd8ff', emit=.6), sub=2, name='gem'))
    elif pr == 'lute':
        l = blob(0, -7.5, 15, 4.6, mat('#c88a50'), sx=1.0, sy=.5, sz=1.2, sub=2, name='lute'); child(l, root)
        n_ = box(-.6, .6, -8, -7, 19, 27, mat('#6e4128'), name='luteNeck'); child(n_, root)
    elif pr == 'dagger':
        held(box(hx - .6, hx + .6, -.8, .8, hz - 1, hz + 2, mat('#3b2a22'), name='dHilt'))
        held(box(hx - .7, hx + .7, -.5, .5, hz + 2, hz + 9, mat('#e4ecf6'), name='dBlade'))
    elif pr == 'flask':
        held(blob(hx, -1, hz + 2, 2.6, mat('#7dff9a', emit=.5), sub=2, name='flask'))
        held(cyl(hx, -1, hz + 4, hz + 6.5, .9, mat('#f4f4f8'), n=6, name='flaskNeck'))
    elif pr == 'hammer':
        held(cyl(hx, 0, hz - 1, hz + 10, .7, mat('#6e4128'), n=6, name='hHandle'))
        held(box(hx - 3.2, hx + 3.2, -1.8, 1.8, hz + 10, hz + 14, mat('#7c8796'), name='hHead'))
    elif pr == 'cane':
        held(cyl(hx, 0, hz - 11, hz + 6, .7, mat('#8a5a3a'), n=6, name='cane'))
        held(blob(hx, 0, hz + 7, 1.6, mat('#ffd45e'), sub=1, name='caneTop'))
    elif pr == 'spear':
        held(cyl(hx, 0, hz - 11, hz + 26, .6, mat('#8a5a3a'), n=6, name='spear'))
        held(cone(hx, 0, hz + 26, hz + 31, 1.6, mat('#e4ecf6'), n=4, name='spearTip'))
    elif pr == 'mug':
        held(cyl(hx, -1.5, hz, hz + 4.5, 2.0, mat('#c88a50'), n=8, name='mug'))
        held(blob(hx, -1.5, hz + 4.8, 2.0, mat('#ffffff'), sz=.5, sub=1, name='foam'))
    elif pr == 'book':
        held(box(hx - 2.6, hx + 2.6, -3.5, -1.5, hz, hz + 6, mat('#e8434f'), name='book'))
    elif pr == 'coin':
        held(cyl(hx, -1.5, hz + 2, hz + 2.6, 2.0, mat('#ffd45e', emit=.4), n=10, name='coin'))
    return root, R

def pose(R, root, d, f):
    walking = f > 0
    ph = (f - 1) / 8 * 2 * math.pi if walking else 0
    s = math.sin(ph) if walking else 0
    R['legL'].rotation_euler = (math.radians(32) * s, 0, 0)
    R['legR'].rotation_euler = (-math.radians(32) * s, 0, 0)
    R['armL'].rotation_euler = (-math.radians(28) * s, math.radians(12), 0)
    R['armR'].rotation_euler = (math.radians(28) * s, math.radians(-12), 0)
    root.location.z = (1.0 if walking and abs(math.cos(ph)) > .7 else 0)
    root.rotation_euler = (0, 0, {0: 0, 1: math.radians(58), 2: math.pi}[d])

def setup_cam_light(w=48, h=64, feet=61):
    sc = bpy.context.scene
    cam = bpy.data.objects.get('ChibiCam')
    if not cam:
        cd = bpy.data.cameras.new('ChibiCam'); cd.type = 'ORTHO'; cd.ortho_scale = 64
        cam = bpy.data.objects.new('ChibiCam', cd); sc.collection.objects.link(cam)
    cam.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    # feet (0,0,0) -> pixel row 61 of 64; centre x
    cam.location = (0, -80, 0)
    sc.camera = cam
    setup_render(w, h, True)
    bpy.context.view_layer.update()
    from bpy_extras.object_utils import world_to_camera_view
    y = (1 - world_to_camera_view(sc, cam, mathutils.Vector((0, 0, 0))).y) * h
    cam.location.z += (feet - y) / math.cos(TILT)
    sun = bpy.data.objects.get('ChibiSun')
    if not sun:
        ld = bpy.data.lights.new('ChibiSun', 'SUN'); ld.energy = 4.2; ld.color = (1, .96, .9)
        sun = bpy.data.objects.new('ChibiSun', ld); sc.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50), math.radians(-32), math.radians(-28))
    w = bpy.data.worlds.get('W') or bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = hexc('#bfe2ff'); bg.inputs['Strength'].default_value = 1.15
    sc.render.use_freestyle = False; sc.use_nodes = False
    return cam

def clear_chibi():
    c = bpy.data.collections.get('chibi')
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)

def hide_village(h=True):
    for n in ('main', 'mid', 'far'):
        c = bpy.data.collections.get(n)
        if c: c.hide_render = h; c.hide_viewport = h

def render_set(keys, dirs=(0, 1, 2), frames=range(9)):
    """keys: hero names and/or 'npc0'..'npc5'"""
    os.makedirs(OUT, exist_ok=True); hide_village(True); setup_cam_light()
    sc = bpy.context.scene
    for k in keys:
        clear_chibi()
        st = NPCS[int(k[3:])] if k.startswith('npc') else HEROES[k]
        root, R = figure(st)
        ds, fs = ((0,), (0,)) if k.startswith('npc') else (dirs, frames)
        for d in ds:
            for f in fs:
                pose(R, root, d, f); bpy.context.view_layer.update()
                sc.render.filepath = os.path.join(OUT, '%s_d%d_f%d.png' % (k, d, f))
                bpy.ops.render.render(write_still=True)
    clear_chibi(); hide_village(False)
    if bpy.data.objects.get('Cam'): sc.camera = bpy.data.objects['Cam']


# ---------------- v6.3 battle sprites ----------------
# assets/battle_party.png: 6 rows (sword, mage, bard, rogue, monk, alchemist) x 6 columns of 64x64,
# rendered facing LEFT (weapon arm toward the camera) and mirrored in post.py to face the enemy: 0-1 idle (breath), 2 wind-up, 3 strike, 4 hurt, 5 victory/cast
BATTLE_FRAMES = ['idle0', 'idle1', 'wind', 'strike', 'hurt', 'cheer']
R2 = math.radians

def battle_pose(R, root, fr, cls):
    """Chibi heads hide anything overhead, so swings travel forward/back beside the body.
    arm(a, b): a = X swing (- forward, + back), b = Y spread; blade(t): weapon direction in the
    swing plane, t = a + grip (0 up, 90 forward, -90 back)."""
    for k in ('legL', 'legR', 'armL', 'armR'): R[k].rotation_euler = (0, 0, 0)
    R['grip'].rotation_euler = (0, 0, 0); R['head'].rotation_euler = (0, 0, 0)
    root.location = (0, 0, 0)
    def arm(side, a, b=0): R['arm' + side].rotation_euler = (R2(a), R2(b), 0)
    def blade(a, t): R['grip'].rotation_euler = (R2(t - a), 0, 0)
    staff = HEROES[cls].get('prop') in ('staff', 'flask')
    fist = HEROES[cls].get('prop') is None
    lean = 0; turn = 0
    R['legL'].rotation_euler = (R2(-14), 0, 0); R['legR'].rotation_euler = (R2(14), 0, 0)
    if fr in ('idle0', 'idle1'):
        arm('R', -35, 8); arm('L', -20, -10); blade(-35, 25 if staff else 60)
        if fist: arm('R', -75, 10); arm('L', -60, -10)
        if fr == 'idle1': root.location.z = -.8; R['head'].rotation_euler = (R2(3), 0, 0)
    elif fr == 'wind':
        arm('R', 55, 14); arm('L', -55, -10); blade(55, -10 if staff else -35); lean = -8; turn = -14
        if fist: arm('R', 45, 10); arm('L', -85, -10)
    elif fr == 'strike':
        arm('R', -100, 4); arm('L', 35, -10); blade(-100, 60 if staff else 105); lean = 12; turn = 10
        R['legL'].rotation_euler = (R2(-34), 0, 0); R['legR'].rotation_euler = (R2(28), 0, 0)
        if fist: arm('R', -95, 0); arm('L', 40, -10)
    elif fr == 'hurt':
        arm('R', 40, 25); arm('L', 40, -25); blade(40, 70); lean = -16; root.location.y = 1.5
        R['head'].rotation_euler = (R2(-14), 0, 0)
    elif fr == 'cheer':
        arm('R', -90, 10); arm('L', -55, -15); blade(-90, 0); root.location.z = 1.2; turn = 18
        R['head'].rotation_euler = (R2(-8), 0, 0)
    root.rotation_mode = 'XYZ'   # lean (X, character frame) first, then face (Z)
    root.rotation_euler = (R2(lean), 0, R2(-62 + turn))

def render_battle(keys=None, frames=None):
    os.makedirs(OUT, exist_ok=True); hide_village(True); setup_cam_light(64, 64, 60)
    sc = bpy.context.scene
    for k in keys or list(HEROES):
        clear_chibi(); root, R = figure(HEROES[k])
        for fr in frames or BATTLE_FRAMES:
            battle_pose(R, root, fr, k); bpy.context.view_layer.update()
            sc.render.filepath = os.path.join(OUT, 'battle_%s_%s.png' % (k, fr))
            bpy.ops.render.render(write_still=True)
    clear_chibi(); hide_village(False)
    if bpy.data.objects.get('Cam'): sc.camera = bpy.data.objects['Cam']
