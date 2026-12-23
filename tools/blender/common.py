"""Shared helpers for the Blender -> pixel-art pipeline (v6.2).

Run inside Blender (MCP execute_blender_code or `blender -b -P <script>`).
World mapping for the village: 1 Blender unit = 10 game px on X; the camera is
calibrated so world (Y=0, Z=0) lands on the game's lane y = 398.
"""
import bpy, bmesh, math, os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) if '__file__' in globals() else os.getcwd()

def hexc(h, a=1.0):
    h = h.lstrip('#')
    s = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [(c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in s]
    return (lin[0], lin[1], lin[2], a)

def reset_scene():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for b in list(blk): blk.remove(b)

def coll(name):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(c)
    return c

_cur = {'c': None}
def use(c): _cur['c'] = c

def obj(name, me, m=None, smooth=False):
    o = bpy.data.objects.new(name, me)
    (_cur['c'] or bpy.context.scene.collection).objects.link(o)
    if m: me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    return o

def mesh(name, verts, faces, m=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    return obj(name, me, m, smooth)

def box(x0, x1, y0, y1, z0, z1, m=None, name='box'):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]
    return mesh(name, v, f, m)

def roof_ridge_x(x0, x1, y0, y1, z0, z1, m, over=.8, name='roof'):
    """Gable roof whose ridge runs along X (slope faces the camera)."""
    ym = (y0 + y1) / 2; x0 -= over; x1 += over; y0 -= over
    v = [(x0, y0, z0), (x1, y0, z0), (x1, ym, z1), (x0, ym, z1), (x0, y1 + over, z0), (x1, y1 + over, z0)]
    f = [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (0, 4, 5, 1)]
    return mesh(name, v, f, m)

def roof_gable_front(x0, x1, y0, y1, z0, z1, m, over=.8, name='gable'):
    """Gable roof whose triangular end faces the camera (ridge along Y)."""
    xm = (x0 + x1) / 2; x0 -= over; x1 += over; y0 -= over; y1 += over
    v = [(x0, y0, z0), (xm, y0, z1), (x1, y0, z0), (x0, y1, z0), (xm, y1, z1), (x1, y1, z0)]
    f = [(0, 1, 4, 3), (1, 2, 5, 4), (0, 2, 1), (3, 4, 5), (0, 3, 5, 2)]
    return mesh(name, v, f, m)

def gable_wall(x0, x1, y, z0, z1, m, name='gablewall'):
    xm = (x0 + x1) / 2
    return mesh(name, [(x0, y, z0), (x1, y, z0), (xm, y, z1)], [(0, 1, 2)], m)

def cyl(x, y, z0, z1, r, m=None, n=16, r2=None, name='cyl', smooth=True):
    r2 = r if r2 is None else r2
    v = [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z0) for i in range(n)]
    v += [(x + r2 * math.cos(2 * math.pi * i / n), y + r2 * math.sin(2 * math.pi * i / n), z1) for i in range(n)]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    f += [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    o = mesh(name, v, f, m, smooth)
    if smooth:
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o

def cone(x, y, z0, z1, r, m=None, n=16, name='cone'):
    v = [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z0) for i in range(n)] + [(x, y, z1)]
    f = [(i, (i + 1) % n, n) for i in range(n)] + [tuple(range(n - 1, -1, -1))]
    return mesh(name, v, f, m)

def blob(x, y, z, r, m=None, sx=1, sy=1, sz=1, sub=2, name='blob', smooth=True, seed=0):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    import random; rnd = random.Random(seed)
    for vt in bm.verts:
        k = 1 + (rnd.random() - .5) * .18
        vt.co = Vector((vt.co.x * sx * k + x, vt.co.y * sy * k + y, vt.co.z * sz * k + z))
    bm.to_mesh(me); bm.free()
    return obj(name, me, m, smooth)

# ---------------- toon material with data AOVs ----------------
AOVS = [('nrm', 'COLOR'), ('rough', 'VALUE'), ('emit', 'VALUE'), ('water', 'VALUE'), ('metal', 'VALUE'), ('hgt', 'VALUE')]

def toon(name, base, rough=.8, metal=0., emit=0., water=0., ground=False, tex=None, c2=None, scale=1., ramp=(.74, .9, 1.04), shade_col=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputMaterial')
    geo = N.new('ShaderNodeNewGeometry')
    col = N.new('ShaderNodeRGB'); col.outputs[0].default_value = hexc(base)
    colsock = col.outputs[0]
    if tex:
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale)
        L.new(geo.outputs['Position'], mp.inputs['Vector'])
        c2n = N.new('ShaderNodeRGB'); c2n.outputs[0].default_value = hexc(c2 or base)
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        L.new(col.outputs[0], mix.inputs[6]); L.new(c2n.outputs[0], mix.inputs[7])
        if tex in ('cobble', 'tiles'):
            vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'
            vo.inputs['Scale'].default_value = 1.0 if tex == 'cobble' else .7
            L.new(mp.outputs[0], vo.inputs['Vector'])
            vo2 = N.new('ShaderNodeTexVoronoi'); vo2.inputs['Scale'].default_value = vo.inputs['Scale'].default_value
            L.new(mp.outputs[0], vo2.inputs['Vector'])
            mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .02; mr.inputs['From Max'].default_value = .09
            L.new(vo.outputs['Distance'], mr.inputs['Value'])
            mix2 = N.new('ShaderNodeMix'); mix2.data_type = 'RGBA'
            L.new(vo2.outputs['Color'], mix.inputs[0])
            dark = N.new('ShaderNodeRGB'); dark.outputs[0].default_value = tuple(c * .45 for c in hexc(base)[:3]) + (1,)
            L.new(mr.outputs[0], mix2.inputs[0]); L.new(dark.outputs[0], mix2.inputs[6]); L.new(mix.outputs[2], mix2.inputs[7])
            colsock = mix2.outputs[2]
        elif tex in ('brick', 'roof', 'plank'):
            br = N.new('ShaderNodeTexBrick')
            br.inputs['Scale'].default_value = 1.0
            br.inputs['Mortar Size'].default_value = .025 if tex != 'plank' else .015
            br.inputs['Brick Width'].default_value = {'brick': .9, 'roof': .7, 'plank': 4.0}[tex]
            br.inputs['Row Height'].default_value = {'brick': .45, 'roof': .55, 'plank': .6}[tex]
            br.offset = .5
            br.inputs['Color1'].default_value = hexc(base); br.inputs['Color2'].default_value = hexc(c2 or base)
            br.inputs['Mortar'].default_value = tuple(c * .5 for c in hexc(base)[:3]) + (1,)
            sw = N.new('ShaderNodeSeparateXYZ'); L.new(mp.outputs[0], sw.inputs[0])
            cv = N.new('ShaderNodeCombineXYZ')
            # bricks laid on the wall plane facing the camera: X across, Z up (ground: X, Y)
            L.new(sw.outputs[0], cv.inputs[0]); L.new(sw.outputs[1 if ground else 2], cv.inputs[1])
            L.new(cv.outputs[0], br.inputs['Vector'])
            colsock = br.outputs['Color']
        elif tex == 'stripe':
            wv = N.new('ShaderNodeTexWave'); wv.wave_profile = 'SAW' if False else 'SIN'
            wv.inputs['Scale'].default_value = .5; wv.bands_direction = 'X'
            L.new(mp.outputs[0], wv.inputs['Vector'])
            gt = N.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5
            L.new(wv.outputs['Fac'], gt.inputs[0]); L.new(gt.outputs[0], mix.inputs[0])
            colsock = mix.outputs[2]
        elif tex == 'noise':
            nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.2
            L.new(mp.outputs[0], nz.inputs['Vector'])
            mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .42; mr.inputs['From Max'].default_value = .62
            st = N.new('ShaderNodeMath'); st.operation = 'SNAP'; st.inputs[1].default_value = .5
            L.new(nz.outputs['Fac'], mr.inputs['Value']); L.new(mr.outputs[0], st.inputs[0]); L.new(st.outputs[0], mix.inputs[0])
            colsock = mix.outputs[2]
    diff = N.new('ShaderNodeBsdfDiffuse'); L.new(colsock, diff.inputs['Color'])
    s2r = N.new('ShaderNodeShaderToRGB'); L.new(diff.outputs[0], s2r.inputs[0])
    bw = N.new('ShaderNodeRGBToBW'); L.new(s2r.outputs[0], bw.inputs[0])
    # light level relative to the albedo: compare lit output with the colour itself
    lum0 = N.new('ShaderNodeRGBToBW'); L.new(colsock, lum0.inputs[0])
    dv = N.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; L.new(bw.outputs[0], dv.inputs[0]); L.new(lum0.outputs[0], dv.inputs[1])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'
    e = cr.color_ramp.elements
    e[0].position = 0.0; e[0].color = (ramp[0],) * 3 + (1,)
    e[1].position = .40; e[1].color = (ramp[1],) * 3 + (1,)
    e3 = e.new(.53); e3.color = (ramp[2],) * 3 + (1,)
    mr2 = N.new('ShaderNodeMapRange'); mr2.inputs['From Max'].default_value = 3.0
    L.new(dv.outputs[0], mr2.inputs['Value']); L.new(mr2.outputs[0], cr.inputs['Fac'])
    mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1.
    L.new(colsock, mul.inputs[6]); L.new(cr.outputs['Color'], mul.inputs[7])
    if shade_col:   # tint the shadow band (cool shadows, warm lights)
        tint = N.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'
        sc_ = N.new('ShaderNodeRGB'); sc_.outputs[0].default_value = hexc(shade_col)
        inv = N.new('ShaderNodeMath'); inv.operation = 'LESS_THAN'; inv.inputs[1].default_value = .6
        L.new(cr.outputs['Color'], inv.inputs[0]); L.new(inv.outputs[0], tint.inputs[0])
        L.new(mul.outputs[2], tint.inputs[6]); L.new(sc_.outputs[0], tint.inputs[7])
        final = tint.outputs[2]
    else:
        final = mul.outputs[2]
    em = N.new('ShaderNodeEmission'); L.new(final, em.inputs['Color']); em.inputs['Strength'].default_value = 1.0 + emit * .6
    L.new(em.outputs[0], out.inputs['Surface'])
    # ---- data AOVs ----
    vt = N.new('ShaderNodeVectorTransform'); vt.vector_type = 'NORMAL'; vt.convert_from = 'WORLD'; vt.convert_to = 'CAMERA'
    L.new(geo.outputs['Normal'], vt.inputs[0])
    sp = N.new('ShaderNodeSeparateXYZ'); L.new(vt.outputs[0], sp.inputs[0])
    cb = N.new('ShaderNodeCombineXYZ')
    for i, sgn in enumerate((1, -1, 1)):
        ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .5 * sgn; ma.inputs[2].default_value = .5
        L.new(sp.outputs[i], ma.inputs[0]); L.new(ma.outputs[0], cb.inputs[i])
    a = N.new('ShaderNodeOutputAOV'); a.aov_name = 'nrm'; L.new(cb.outputs[0], a.inputs['Color'])
    for nm, val in (('rough', rough), ('emit', emit / 1.6), ('water', water), ('metal', metal)):
        a = N.new('ShaderNodeOutputAOV'); a.aov_name = nm; a.inputs['Value'].default_value = val
    # height: how far a surface stands out toward the camera (0 for the ground)
    a = N.new('ShaderNodeOutputAOV'); a.aov_name = 'hgt'
    if ground:
        a.inputs['Value'].default_value = 0.
    else:
        sp2 = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp2.inputs[0])
        hm = N.new('ShaderNodeMapRange'); hm.inputs['From Min'].default_value = 14; hm.inputs['From Max'].default_value = -6
        hm.inputs['To Min'].default_value = .15; hm.inputs['To Max'].default_value = .7
        L.new(sp2.outputs[1], hm.inputs['Value']); L.new(hm.outputs[0], a.inputs['Value'])
    m['ground'] = ground
    return m

def setup_render(w, h, transparent=True):
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.filter_size = 0.0
    sc.eevee.taa_render_samples = 1
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    vl = bpy.context.view_layer
    for nm, t in AOVS:
        if nm not in [a.name for a in vl.aovs]:
            a = vl.aovs.add(); a.name = nm; a.type = t
    vl.use_pass_ambient_occlusion = True
    sc.eevee.use_gtao = True if hasattr(sc.eevee, 'use_gtao') else None
    return sc

def render_passes(outdir, prefix, data=True):
    """Beauty (Standard view) then every data AOV in Raw so values stay linear."""
    sc = bpy.context.scene; os.makedirs(outdir, exist_ok=True)
    sc.use_nodes = True; nt = sc.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    rl = nt.nodes.new('CompositorNodeRLayers'); comp = nt.nodes.new('CompositorNodeComposite')
    nt.links.new(rl.outputs['Image'], comp.inputs['Image'])
    if 'Alpha' in comp.inputs: nt.links.new(rl.outputs['Alpha'], comp.inputs['Alpha'])
    sc.render.use_freestyle = sc.get('freestyle', False)
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(outdir, prefix + '_beauty.png')
    bpy.ops.render.render(write_still=True)
    if not data: return
    sc.render.use_freestyle = False
    sc.view_settings.view_transform = 'Raw'
    fo = nt.nodes.new('CompositorNodeOutputFile'); fo.base_path = outdir
    fo.format.file_format = 'PNG'; fo.format.color_mode = 'RGB'
    fo.file_slots.clear()
    names = [a for a, _ in AOVS] + ['AO']
    for nm in names:
        sock = rl.outputs.get(nm) or rl.outputs.get('Ambient Occlusion' if nm == 'AO' else nm)
        if sock is None: print('missing pass', nm); continue
        fo.file_slots.new(prefix + '_' + nm + '_')
        nt.links.new(sock, fo.inputs[-1])
    sc.render.filepath = os.path.join(outdir, prefix + '_rawdummy.png')
    bpy.ops.render.render(write_still=False)
    sc.view_settings.view_transform = 'Standard'
    nt.nodes.remove(fo)
