# Renders the station monitor pictures: every Act 1 ticket, waiting, fixed and broken.
#   blender -b -P render/scenes.py -- [ticket ids] [--states wait,good,bad] [--out img/scenes] [--samples 96]
import bpy, math, os, random, sys
from mathutils import Vector

# ---------------------------------------------------------------- materials and shapes
MATS = {}

def rgb(h):
    h = h.lstrip('#')
    return tuple((int(h[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4))

def mat(color, rough=.45, metal=0.0, emit=0.0, glass=0.0, coat=0.0, noise=0.0):
    key = (color, rough, metal, emit, glass, coat, noise)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    c = (*rgb(color), 1)
    p.inputs['Base Color'].default_value = c
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    if emit:
        p.inputs['Emission Color'].default_value = c
        p.inputs['Emission Strength'].default_value = emit
    if glass:
        p.inputs['Transmission Weight'].default_value = glass
        p.inputs['IOR'].default_value = 1.12
    if noise:        # surface grain, so big flat things do not look like plastic clip art
        tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 9
        tex.inputs['Detail'].default_value = 8
        coord = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(coord.outputs['Object'], tex.inputs['Vector'])
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = noise
        bump.inputs['Distance'].default_value = .05
        nt.links.new(tex.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    MATS[key] = m
    return m

def add(obj, m, parent=None):
    obj.data.materials.clear(); obj.data.materials.append(m)
    return obj

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

def box(x, y, z, sx, sy, sz, m, r=.06, rot=(0, 0, 0)):
    """A rounded box centred on x, y, z."""
    bpy.ops.mesh.primitive_cube_add(location=(x, y, z), rotation=rot)
    o = bpy.context.object; o.scale = (sx / 2, sy / 2, sz / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if r:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, min(sx, sy, sz) * .45); b.segments = 5
        smooth(o)
    return add(o, m)

def cyl(x, y, z, radius, depth, m, r=.02, rot=(0, 0, 0), verts=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=(x, y, z), rotation=rot, vertices=verts)
    o = bpy.context.object; smooth(o)
    if r:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, depth * .4, radius * .4); b.segments = 4; b.limit_method = 'ANGLE'
    return add(o, m)

FRONT = (math.pi / 2, 0, 0)        # a disc or cylinder facing the camera
SIDE = (0, math.pi / 2, 0)         # lying along x

def ball(x, y, z, radius, m, sx=1, sy=1, sz=1, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=(x, y, z), rotation=rot, segments=48, ring_count=24)
    o = bpy.context.object; o.scale = (sx, sy, sz); smooth(o)
    return add(o, m)

def ring(x, y, z, major, minor, m, rot=FRONT):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=(x, y, z), rotation=rot, major_segments=64, minor_segments=16)
    o = bpy.context.object; smooth(o)
    return add(o, m)

def cone(x, y, z, r1, r2, depth, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=depth, location=(x, y, z), rotation=rot, vertices=48)
    o = bpy.context.object; smooth(o)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .015; b.segments = 3; b.limit_method = 'ANGLE'
    return add(o, m)

def tube(points, radius, m):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, co in zip(sp.bezier_points, points):
        bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    return o

FONT = None
def words(x, y, z, body, size, m, rot=FRONT, depth=.004):
    global FONT
    if FONT is None:
        path = '/System/Library/Fonts/SFNSMono.ttf'
        FONT = bpy.data.fonts.load(path) if os.path.exists(path) else bpy.data.fonts['Bfont']
    cu = bpy.data.curves.new('f', 'FONT'); cu.body = body; cu.size = size; cu.font = FONT
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth; cu.offset = size * .012
    o = bpy.data.objects.new('f', cu); o.location = (x, y, z); o.rotation_euler = rot
    bpy.context.collection.objects.link(o); o.data.materials.append(m)
    return o

def light(x, y, z, color, power, size=.3):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.color = rgb(color); l.size = size
    o = bpy.data.objects.new('l', l); o.location = (x, y, z); bpy.context.collection.objects.link(o)
    o.rotation_euler = (Vector((0, 0, .8)) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler()
    return o

# ---------------------------------------------------------------- the look of the station
GREEN, RED, AMBER, CYAN = '#63ff9d', '#ff5a3d', '#ffc14d', '#6fe3ff'
TONE = {'wait': AMBER, 'good': GREEN, 'bad': RED}
def pick(s, wait, good, bad): return {'wait': wait, 'good': good, 'bad': bad}[s]

def steel(): return mat('#b9bcc2', .28, 1.0, noise=.03)
def chrome(): return mat('#d8dade', .09, 1.0)
def dark(): return mat('#211c1b', .5, .3)
def rubber(): return mat('#151313', .75, noise=.15)
def white(): return mat('#e9e5de', .32, coat=.3, noise=.02)
def paint(c): return mat(c, .36, coat=.35, noise=.02)

def bolt(x, y, z, r=.035):
    cyl(x, y, z, r, .04, steel(), r=.012, rot=FRONT, verts=6)

def screen(x, y, z, w, h, body, color, size=None):
    """A bezelled readout facing the camera."""
    box(x, y, z, w + .14, .1, h + .14, dark(), r=.05)
    box(x, y - .05, z, w, .02, h, mat('#08130f', .08, coat=1), r=.01)
    lines = body.split('\n')
    size = size or min(h / (len(lines) * 1.25), w / (max(map(len, lines)) * .66))
    words(x, y - .066, z, body, size, mat(color, .5, emit=2.6))
    for dx in (-1, 1):
        for dz in (-1, 1): bolt(x + dx * (w / 2 + .04), y - .06, z + dz * (h / 2 + .04), .022)

def lamp(x, y, z, color, r=.09, glow=18):
    cyl(x, y, z, r * 1.35, .06, chrome(), rot=FRONT)
    ball(x, y - .04, z, r, mat(color, .2, emit=4.5), sy=.6)
    light(x, y - .35, z, color, glow, .15)

def room(s):
    wall = mat('#8b6c69', .7, noise=.12)
    # panels with shadow gaps and rivets
    for i in range(-3, 4):
        cx = i * 2.6 - .35
        box(cx, 2.72, 2.2, 2.56, .2, 6.4, wall, r=.04)
        for dx in (-1.14, 1.14):
            for z in (.35, 1.6, 2.9, 4.1): bolt(cx + dx, 2.6, z, .03)
    box(0, 2.85, 2.2, 20, .1, 7, dark(), r=0)
    # floor shadow line, pipes and cable tray
    box(0, 2.55, .18, 20, .14, .2, mat('#4b3a39', .5, .5), r=.03)
    for z, r, c in ((3.82, .085, '#a9623f'), (3.55, .05, '#8f9499')):
        cyl(0, 2.45, z, r, 20, mat(c, .3, .9, noise=.05), r=0, rot=SIDE)
        for x in (-4.4, -1.9, .9, 3.4): ring(x, 2.45, z, r + .015, .025, dark(), rot=SIDE)
    # porthole onto the red planet
    px, pz = 3.0, 2.72
    cyl(px, 2.57, pz, .66, .08, mat('#e8b99a', .9, emit=1.15), rot=FRONT)
    for dx, dz, sx in ((-.2, -.36, 2.1), (.26, -.42, 1.7)):
        ball(px + dx, 2.53, pz + dz, .2, mat('#b4603a', .9, emit=.75), sx=sx, sy=.06, sz=.55)
    ball(px - .2, 2.52, pz + .25, .06, mat('#fff3d8', .5, emit=2.5), sy=.1)
    ring(px, 2.5, pz, .7, .1, mat('#4a3733', .25, .9))
    ring(px, 2.46, pz, .81, .035, mat('#33272a', .35, .8))
    for i in range(8):
        a = i * math.tau / 8 + .39; bolt(px + .7 * math.cos(a), 2.38, pz + .7 * math.sin(a), .032)
    # work deck with a metal lip
    box(0, .2, -.2, 20, 4.8, .4, mat('#6a3f31', .42, coat=.15, noise=.1), r=.03)
    box(0, -2.2, -.06, 20, .1, .14, mat('#8d7468', .3, .9, noise=.05), r=.03)
    for x in (-3.6, -1.2, 1.2, 3.6): cyl(x, -2.0, .004, .04, .02, steel(), verts=12)
    # a status beacon top left, lit in the colour of the state
    box(-3.25, 2.5, 3.0, .5, .12, .3, dark(), r=.05)
    lamp(-3.25, 2.42, 3.0, TONE[s], .085, 25)

def studio():
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*rgb('#8a7d80'), 1); bg.inputs['Strength'].default_value = .55
    light(-4.5, -5, 6.5, '#fff0dc', 520, 3.0)
    light(5.5, -3, 2.6, '#cfe0ff', 110, 2.5)
    light(0, 1.2, 4.6, '#ffd2a6', 90, 1.2)
    cam = bpy.data.cameras.new('c'); cam.lens = 52
    o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
    o.location = (0, -10.6, 3.15)
    o.rotation_euler = (Vector((0, 0, 1.55)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((0, -.2, 1.2)) - o.location).length; cam.dof.aperture_fstop = .5

# ---------------------------------------------------------------- recurring cast and props
def astronaut(x, y, suit, scale=1.0, turn=0.0, label=None):
    def at(dx, dy, dz): return (x + (dx * math.cos(turn) - dy * math.sin(turn)) * scale, y + (dx * math.sin(turn) + dy * math.cos(turn)) * scale, dz * scale)
    k = scale
    for dx in (-.17, .17):
        box(*at(dx, 0, .12), .24*k, .34*k, .24*k, dark(), r=.1*k)
        cyl(*at(dx, 0, .38), .11*k, .34*k, paint(suit), r=.04*k)
    box(*at(0, 0, .82), .66*k, .46*k, .68*k, paint(suit), r=.22*k)
    box(*at(0, -.24, .88), .34*k, .06*k, .24*k, white(), r=.03*k)
    for i, c in enumerate((GREEN, AMBER, CYAN)):
        ball(*at(-.09 + i * .09, -.28, .9), .025*k, mat(c, .3, emit=3))
    box(*at(0, .3, .9), .46*k, .24*k, .56*k, white(), r=.08*k)
    for dx in (-.43, .43):
        tube([at(dx * .72, 0, 1.02), at(dx, -.03, .82), at(dx * 1.05, -.08, .56)], .095*k, paint(suit))
        ball(*at(dx * 1.05, -.09, .5), .11*k, white())
    ring(x, y, 1.18*k, .22*k, .045*k, chrome(), rot=(0, 0, 0))
    ball(*at(0, 0, 1.48), .36*k, white())
    ball(*at(0, -.13, 1.49), .29*k, mat('#d9a441', .05, 1.0), sy=.86, sz=.86)
    if label:
        screen(x, y - .55 * k, .2, .7 * k, .22 * k, label, '#eadfd5')

def crate(x, y, z, s=.42, color='#c98a2e', rot=0.0, tag=None):
    box(x, y, z, s, s, s, mat(color, .55, noise=.25), r=s * .08, rot=(0, 0, rot))
    for dz in (-.28, .28): box(x, y, z + dz * s, s * 1.03, s * 1.03, s * .07, mat('#6d4a22', .5, .4), r=.008, rot=(0, 0, rot))
    box(x, y - s * .53, z, s * .38, .02, s * .26, mat('#e9dfc9', .7), r=.006, rot=(0, 0, rot))
    if tag: words(x, y - s * .56, z, tag, s * .2, mat('#2a1a10', .6))

def slab(x, y, z, w, h, body, face='#efe8da', ink='#2a1a14', tilt=0.0):
    box(x, y, z, w, .05, h, mat(face, .7, noise=.05), r=.012, rot=(0, tilt, 0))
    words(x, y - .032, z, body, min(h * .5, w / (max(1, len(body)) * .66)), mat(ink, .7), rot=(math.pi / 2, tilt, 0))

def mug(x, y, color='#d9d2c4'):
    cyl(x, y, .2, .17, .4, paint(color), r=.04); ring(x + .18, y, .21, .1, .03, paint(color))
    cyl(x, y, .405, .14, .01, mat('#3a2013', .15), r=0)

def cable(a, b, c='#231d1c', sag=.05):
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .25, sag)
    tube([a, mid, b], .035, mat(c, .6))

def puff(x, y, z, r, density, color='#6f6766'):
    """A soft ball of smoke: a volume, so it has no hard edge."""
    m = bpy.data.materials.new('smoke'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.remove(nt.nodes['Principled BSDF'])
    vol = nt.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Color'].default_value = (*rgb(color), 1)
    tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 4.5; tex.inputs['Detail'].default_value = 6
    coord = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(coord.outputs['Object'], tex.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value = .45; ramp.inputs['From Max'].default_value = .68
    ramp.inputs['To Max'].default_value = density
    nt.links.new(tex.outputs['Fac'], ramp.inputs['Value']); nt.links.new(ramp.outputs['Result'], vol.inputs['Density'])
    nt.links.new(vol.outputs['Volume'], nt.nodes['Material Output'].inputs['Volume'])
    return ball(x, y, z, r, m)

def steam(x, y, z):
    """A column of smoke that thins and spreads as it rises."""
    for i, (dx, dz, r) in enumerate(((0, .05, .24), (.1, .34, .32), (-.06, .68, .42), (.14, 1.04, .5), (.02, 1.42, .56))):
        puff(x + dx, y, z + dz, r, 22 - i * 3.6)

def drops(x, y, z, n=70):
    """Running water: a spray of streaks, splashes and a puddle."""
    random.seed(13)
    water = mat('#cdefff', .05, emit=.9, glass=.6)
    for _ in range(n):
        fall = random.random(); spread = .05 + fall * .2
        cyl(x + random.uniform(-spread, spread), y + random.uniform(-.08, .08), z - fall * 1.45,
            .007, random.uniform(.12, .28), water, r=0, verts=8)
    for _ in range(26):
        ball(x + random.uniform(-.38, .38), y - random.uniform(0, .25), .06 + random.random() * .16, .014, water)
    cyl(x, y - .15, .012, .55, .012, mat('#9fd4ee', .02, coat=1, glass=.5), r=0)

def cross(x, y, z, s, m):
    box(x, y, z, s, .07, s * .33, m, r=.02); box(x, y, z, s * .33, .07, s, m, r=.02)

def leaf_plant(x, y, alive):
    cone(x, y, .17, .17, .23, .34, mat('#9c5a3c', .6, noise=.2))
    cyl(x, y, .345, .2, .02, mat('#2b1a12', .9, noise=.6), r=0)
    random.seed(int((x + 9) * 100))
    stem = mat('#4f7d35' if alive else '#6d5b2c', .6)
    for i in range(9):
        a = i * 2.4; h = .55 + random.random() * .55 if alive else .42 + random.random() * .2
        reach = .28 if alive else .42
        tip = (x + math.cos(a) * reach, y + math.sin(a) * reach * .6, h if alive else .26 + random.random() * .12)
        tube([(x, y, .34), (x + math.cos(a) * reach * .5, y + math.sin(a) * reach * .3, h + (.1 if alive else .25)), tip], .014, stem)
        ball(*tip, .13, mat(('#63a84a' if i % 2 else '#4f9140') if alive else ('#8a6a2a' if i % 2 else '#6e4a24'), .5, noise=.1),
             sx=1.15, sy=.7, sz=.22, rot=(0, .35 if alive else 1.0, a))

# ---------------------------------------------------------------- one scene per ticket
def t101(s):   # ration lockers and the toaster
    for i in range(6):
        x = -3.15 + (i % 3) * .72; z = .5 + (i // 3) * .9
        empty = i == 4
        box(x, .7, z, .68, .6, .86, paint('#7d8791'), r=.05)
        if empty:
            box(x, .39, z, .56, .02, .74, mat('#17110f', .8), r=.01)
            screen(x, .34, z + .12, .42, .34, '0', RED if s == 'bad' else AMBER)
        else:
            box(x, .38, z, .58, .04, .76, paint('#9aa4ad'), r=.02)
            for k in range(3): box(x, .355, z + .24 - k * .07, .32, .02, .025, dark(), r=.006)
            box(x + .18, .33, z - .06, .05, .06, .18, chrome(), r=.02)
            words(x - .06, .35, z - .25, f'L{i + 5}', .13, mat('#20262b', .6))
    box(1.15, -.15, .1, 2.1, 1.05, .2, rubber(), r=.06)
    box(1.15, -.15, .72, 2.0, .92, 1.08, chrome(), r=.34)
    for dx in (-.45, .45): box(1.15 + dx, -.15, 1.262, .62, .22, .03, dark(), r=.012)
    screen(.9, -.64, .66, 1.05, .34, pick(s, 'WAITING', 'READY', 'NO BREAD'), TONE[s])
    box(1.85, -.62, .72, .07, .05, .6, dark(), r=.02)
    box(1.85, -.7, pick(s, .9, .55, .98), .3, .16, .13, paint('#d8402a'), r=.05)
    if s != 'bad':
        for dx, up in ((-.45, pick(s, 1.3, 1.65, 0)), (.45, pick(s, 1.3, 1.55, 0))):
            box(1.15 + dx, -.15, up, .54, .14, .6, mat('#c98532', .8, noise=.5), r=.12)
            box(1.15 + dx, -.224, up, .42, .015, .48, mat('#eec06a' if s == 'good' else '#f2d9a0', .85, noise=.6), r=.08)
    else:
        steam(1.25, -.2, 1.3)
        for dx in (-.45, .45): box(1.15 + dx, -.15, 1.33, .5, .13, .12, mat('#1c100a', .9, noise=.8), r=.04)
    cable((2.2, .2, .2), (2.6, 2.5, .6))
    mug(2.75, -.7)

def t102(s):   # water recycler, and a hand in it
    cyl(-.6, .3, .14, 1.05, .28, dark(), r=.06)
    cyl(-.6, .3, 1.15, .86, 1.8, paint('#2f9fb5'), r=.28)
    for z in (.55, 1.75): ring(-.6, .3, z, .875, .05, chrome(), rot=(0, 0, 0))
    screen(-.6, -.6, 1.55, .92, .34, pick(s, 'CYC --', 'CYC 0', 'CYC 10'), TONE[s])
    cyl(-.6, -.55, .95, .4, .1, steel(), rot=FRONT); cyl(-.6, -.62, .95, .32, .02, mat('#0e1a1f', .05, coat=1), rot=FRONT)
    for i in range(5):
        a = i * math.tau / 5 + (.5 if s == 'bad' else 0)
        box(-.6 + math.cos(a) * .15, -.64, .95 + math.sin(a) * .15, .28, .03, .09, chrome(), r=.02, rot=(0, -a - .5, 0))
    cyl(-.6, -.66, .95, .07, .06, chrome(), rot=FRONT)
    tube([(.2, .3, 1.7), (.95, .2, 1.85), (1.35, .1, 1.5), (1.4, .1, .1)], .11, chrome())
    cyl(1.0, -.02, 1.83, .3, .14, chrome(), rot=FRONT); cyl(1.0, -.1, 1.83, .25, .02, white(), rot=FRONT)
    box(1.0, -.12, 1.83, .035, .02, .34, paint('#d8402a'), r=.008, rot=(0, pick(s, 0, -2.0, 1.1), 0))
    astronaut(-2.45, -.5, '#e08a2c', .95, .5)
    if s != 'good':
        tube([(-2.05, -.6, .9), (-1.55, -.95, 1.05), (-.95, -.85, .95)], .085, paint('#e08a2c'))
        ball(-.92, -.85, .95, .11, white())
    lamp(1.4, -.02, .75, RED if s == 'bad' else GREEN, .07)
    for x, y in ((2.2, -.7), (2.55, -.45)): cyl(x, y, .16, .14, .32, steel()); cyl(x, y, .34, .08, .06, dark())

def t103(s):   # medicine cabinet
    opened = s == 'bad'
    box(0, .75, 1.35, 2.3, .55, 2.5, white(), r=.12)
    box(0, .5, 1.35, 2.02, .1, 2.24, mat('#2c3336', .5), r=.02)
    for z in (.62, 1.36, 2.08):
        box(0, .32, z - .06, 1.98, .4, .05, steel(), r=.01)
        for i, x in enumerate((-.72, -.36, 0, .36, .72)):
            cyl(x, .34, z + .17, .12, .38, paint(('#e3b21f', '#27a9bd', '#c92f8a', '#e9e5de', '#5a9e52')[(i + int(z * 3)) % 5]), r=.05)
            cyl(x, .34, z + .4, .075, .09, white())
    if not opened:
        box(0, .02, 1.35, 2.06, .08, 2.28, mat('#cfe3ea', .08, glass=.92, coat=1), r=.03)
        for x in (-1.02, 1.02): box(x, 0, 1.35, .1, .12, 2.32, white(), r=.03)
        for z in (.2, 2.5): box(0, 0, z, 2.14, .12, .1, white(), r=.03)
        cross(-.5, -.08, 1.7, .55, paint('#d32f20'))
    else:
        box(-1.46, -.42, 1.35, 1.2, .1, 2.28, white(), r=.05, rot=(0, 0, .95))
        for i in range(16):
            random.seed(i); cyl(random.uniform(-.8, 1.0), random.uniform(-1.3, -.55), .05, .09, .07, paint(('#e3b21f', '#27a9bd', '#e9e5de', '#c92f8a')[i % 4]), rot=(random.random(), random.random(), 0))
    screen(.3, -.02, 2.82, .9, .26, pick(s, 'CHECKING', 'LOCKED', 'OPEN'), TONE[s])
    astronaut(-2.65, -.55, '#3f7fd1', .9, -.45 if opened else .35, 'NO ROLE')
    astronaut(2.45, -.55, '#3f9a6a', .9, -.4, 'MEDIC')
    lamp(1.02, -.02, 2.82, TONE[s], .06)

def t104(s):   # shower block and tokens
    order = [6, 4, 2, 5, 1] if s == 'bad' else [1, 2, 3, 4, 5]
    for i, bunk in enumerate(order):
        x = -2.55 + i * 1.02
        box(x, 1.25, 1.2, .94, .7, 2.3, paint('#54616c'), r=.08)
        box(x, .86, 1.15, .74, .05, 2.0, mat('#bfe0ea', .18, glass=.75, coat=1), r=.02)
        tube([(x, 1.1, 2.25), (x, .7, 2.38), (x, .5, 2.22)], .04, chrome()); cyl(x, .5, 2.18, .13, .07, chrome())
        screen(x, .78, 1.9, .66, .22, f'BUNK {bunk}', RED if s == 'bad' else CYAN)
        n = 3 if (s == 'bad' and i == 0) else (0 if s == 'bad' and i == 4 else 1)
        for k in range(n):
            cyl(x, -.45 - k * .02, .06 + k * .09, .24, .08, mat('#e8b53c', .25, 1.0), rot=(0, 0, 0)); ring(x, -.45 - k * .02, .105 + k * .09, .15, .016, mat('#b98a20', .3, 1), rot=(0, 0, 0))
        if s == 'bad' and i == 0:
            drops(x, .55, 1.72)
        lamp(x + .3, .78, 1.55, RED if (s == 'bad' and i == 0) else (GREEN if s == 'good' else AMBER), .045, 4)
    astronaut(2.75, -.75, '#b8417a', .72, -.6)

def t105(s):   # fabricator
    box(-.3, .5, .22, 2.6, 1.5, .44, paint('#3a3f47'), r=.1)
    for x in (-1.45, .85):
        for y in (-.1, 1.1): box(x, y, 1.5, .16, .16, 2.15, steel(), r=.04)
    box(-.3, .5, 2.62, 2.6, 1.5, .26, paint('#3a3f47'), r=.1)
    cyl(-.3, .5, .5, .8, .06, mat('#22262b', .2, .8), r=.02)
    box(-.3, .5, 2.2, 2.3, .14, .12, chrome(), r=.03)
    nx = pick(s, -1.0, -1.15, -.3)
    box(nx, .5, 2.08, .34, .34, .28, paint('#d8702a'), r=.06); cone(nx, .5, 1.86, .02, .1, .16, mat('#c8a14a', .2, 1))
    if s == 'bad':
        random.seed(5)
        plastic = mat('#ff8f2e', .35, emit=.25, coat=.4)
        for k in range(26):
            high = .55 + (k % 9) * .11
            tube([(-.3 + random.uniform(-.75, .75) * (1 - (high - .55) * .5), .5 + random.uniform(-.45, .35), high + random.uniform(-.14, .24)) for _ in range(5)], .022, plastic)
        for k in range(5):
            x0 = -.9 + k * .32
            tube([(x0, .1, .62), (x0 + random.uniform(-.2, .2), -.45, .55), (x0 + random.uniform(-.4, .4), -.75, .04), (x0 + random.uniform(-.8, .8), -1.25, .03)], .022, plastic)
        tube([(-.3, .5, 1.8), (-.15, .4, 1.5), (-.5, .45, 1.3), (-.25, .5, 1.05)], .022, plastic)
        light(-.3, -.2, 1.8, '#ff8a30', 20)
    elif s == 'good':
        ring(-.3, .5, .58, .32, .06, mat('#4bb3a5', .35), rot=(0, 0, 0))
    screen(1.95, .1, 1.35, 1.1, .7, pick(s, 'QUEUE\nEMPTY', 'NO PRICE\nIDLE', 'PRICE\nInfinity'), TONE[s])
    cyl(1.95, .2, .5, .07, 1.0, steel()); cyl(1.95, .2, .03, .3, .06, dark())
    for i, c in enumerate(('#d8402a', '#e3b21f', '#27a9bd')):
        cyl(-2.55, .7, .35 + i * .5, .38, .2, paint(c), rot=FRONT) if False else None
        cyl(-2.45 - (i % 2) * .15, .3 + i * .15, .12 + i * .2, .4, .19, paint(c), r=.05)
        cyl(-2.45 - (i % 2) * .15, .3 + i * .15, .12 + i * .2, .12, .21, dark())

def t106(s):   # oxygen alert console
    box(-.55, .55, 1.55, 3.0, .35, 2.0, paint('#3b3438'), r=.12)
    screen(-.55, .33, 1.68, 2.6, 1.4, pick(s, '! ALERT\ngreenhouse\n+ lab leak', 'ALERT\ngreenhouse\n1 tag', '!! ALERT\ngreenhouse\n+ lab leak\n+ fire 3021'), TONE[s])
    box(-.55, .5, .35, .5, .3, .5, dark(), r=.05); box(-.55, .4, .06, 1.5, .8, .12, dark(), r=.04)
    box(-.55, -.75, .09, 2.2, .6, .14, paint('#4a4348'), r=.05)
    for r in range(3):
        for i in range(11): box(-1.45 + i * .18, -.92 + r * .17, .175, .13, .12, .05, white(), r=.02)
    lamp(-1.75, .35, 2.75, TONE[s], .13, 40); lamp(.65, .35, 2.75, TONE[s], .13, 40)
    suit = pick(s, '#c9c2b6', '#c9c2b6', '#e3b21f')
    astronaut(1.85, -.3, suit, .9, -.35); astronaut(2.75, .5, suit, .9, -.5)
    for x in (-2.7, -2.3): cyl(x, .5, .7, .19, 1.4, paint('#3f9a6a'), r=.14); cyl(x, .5, 1.45, .06, .14, chrome()); ring(x, .5, 1.54, .09, .02, chrome(), rot=(0, 0, 0))

def t111(s):   # canister rack
    box(-.7, .35, .12, 3.4, 1.0, .24, dark(), r=.05)
    for i, x in enumerate((-1.75, -.7, .35)):
        level = 0 if i == 1 else 1
        cyl(x, .35, 1.3, .4, 2.0, mat('#d6ecf4', .08, glass=.93, coat=1), r=.2)
        if level: cyl(x, .35, 1.08, .34, 1.45, mat('#3aa6e0', .25, emit=.55), r=.14)
        else: cyl(x, .35, .39, .34, .07, mat('#3aa6e0', .25, emit=.55))
        cyl(x, .35, 2.37, .2, .16, chrome()); ring(x, .35, 2.56, .14, .03, paint('#d8402a'), rot=(0, 0, 0)); cyl(x, .35, 2.5, .03, .14, chrome())
        ring(x, .35, .75, .41, .04, chrome(), rot=(0, 0, 0))
        screen(x, -.17, .42, .5, .22, pick(s, '?', '0 OK' if i == 1 else 'OK', '??' if i == 1 else 'OK'), AMBER if i == 1 and s != 'good' else GREEN)
    screen(1.95, .15, 1.5, 1.2, .66, pick(s, 'AUDIT\n? / 3', 'AUDIT\n3 / 3', 'AUDIT\nLATE'), TONE[s])
    cyl(1.95, .25, .6, .07, 1.2, steel()); cyl(1.95, .25, .03, .32, .06, dark())
    if s == 'bad': cyl(1.95, .15, 2.02, .05, .3, steel()); lamp(1.95, .1, 2.24, RED, .13, 60)

def wheel(x, y, z, r=.42):
    cyl(x, y, z, r, .3, rubber(), r=.1, rot=FRONT); cyl(x, y - .17, z, r * .55, .06, chrome(), rot=FRONT); cyl(x, y - .21, z, r * .2, .05, dark(), rot=FRONT)
    for i in range(6):
        a = i * math.tau / 6; bolt(x + math.cos(a) * r * .38, y - .21, z + math.sin(a) * r * .38, .028)
    for i in range(18):
        a = i * math.tau / 18; box(x + math.cos(a) * r, y, z + math.sin(a) * r, .1, .28, .05, rubber(), r=.015, rot=(0, -a + math.pi / 2, 0))

def t112(s):   # rover and the crates
    ox = pick(s, -.6, .35, -.6)
    box(ox, .25, .72, 3.6, 1.15, .34, white(), r=.12)
    box(ox + 1.35, .25, 1.45, .98, 1.1, 1.15, white(), r=.28)
    box(ox + 1.43, -.32, 1.58, .62, .03, .46, mat('#2b5d77', .03, coat=1, metal=.4), r=.08)
    for dx in (-1.25, 0, 1.25): wheel(ox + dx, -.38, .43)
    tube([(ox + 1.7, .3, 2.0), (ox + 1.75, .3, 2.55)], .025, steel()); ball(ox + 1.75, .3, 2.6, .07, mat(TONE[s], .2, emit=4))
    on = pick(s, 0, 10, 8)
    spots = [(c * .46 - 1.45, 1.13 + r * .44) for r in range(3) for c in range(4)]
    for i in range(on):
        dx, z = spots[i]; crate(ox + dx, .15, z, .42)
    for i in range(10 - on):
        if s == 'wait': crate(-2.55 + (i % 5) * .62 + (i // 5) * .3, -1.55 + (i // 5) * .62, .21, .4)
        else:
            crate(2.35 + i * .58, -1.0 - i * .1, .24, .46, '#c4442c', .3 - i * .5, 'MED' if i == 1 else None)
    if s == 'bad': light(2.6, -1.6, 1.0, RED, 25)

def t113(s):   # filters and the maintenance board
    box(-1.85, .7, 1.6, 2.0, .15, 2.3, paint('#e6dfd2'), r=.08)
    words(-1.85, .6, 2.5, 'WEEK PLAN', .22, mat('#2a1a14', .7))
    for i, name in enumerate(('filters', 'seals', 'pumps')):
        z = 2.02 - i * .48; done = s != 'good'
        box(-2.5, .6, z, .28, .05, .28, dark(), r=.03); box(-2.5, .57, z, .22, .02, .22, white(), r=.02)
        words(-1.62, .59, z, name, .2, mat('#2a1a14', .7))
        if done: tube([(-2.6, .52, z), (-2.52, .52, z - .08), (-2.34, .52, z + .14)], .035, mat('#d32f20' if s == 'bad' else '#2f8a4d', .4))
    box(1.0, .75, 1.25, 2.6, .4, 2.3, paint('#55585e'), r=.12)
    for k, x in enumerate((.25, 1.0, 1.75)):
        clean = s == 'good'
        box(x, .48, 1.25, .62, .08, 1.9, mat('#1b1718', .7), r=.02)
        for i in range(15):
            box(x, .42, .42 + i * .118, .54, .09, .07, mat('#eef3f2' if clean else '#6e6257', .85, noise=0 if clean else .9), r=.012, rot=(.5, 0, 0))
        if not clean:
            random.seed(k)
            for i in range(26):
                ball(x + random.uniform(-.27, .27), .34, .4 + random.random() * 1.7, random.uniform(.025, .07), mat('#7d6f61', 1, noise=.9))
        for dz in (-1.0, 1.0): bolt(x, .4, 1.25 + dz, .05)
    if s == 'bad':
        random.seed(3)
        for i in range(60): ball(random.uniform(-.3, 2.6), random.uniform(-1.2, .2), random.uniform(.1, 2.3), random.uniform(.008, .028), mat('#a89684', 1))
    astronaut(2.9, -.55, pick(s, '#e08a2c', '#3f9a6a', '#e08a2c'), .78, -.55)

def t114(s):   # airlock and the talking panel
    cyl(-1.25, 1.1, 1.45, 1.55, .4, paint('#8d949c'), r=.1, rot=FRONT)
    cyl(-1.25, .86, 1.45, 1.22, .16, paint('#5d666f'), r=.06, rot=FRONT)
    ring(-1.25, .76, 1.45, 1.25, .1, chrome())
    for i in range(12):
        a = i * math.tau / 12; bolt(-1.25 + math.cos(a) * 1.41, .86, 1.45 + math.sin(a) * 1.41, .055)
    cyl(-1.25, .72, 1.45, .42, .1, mat('#24404f', .03, .5, coat=1), rot=FRONT); ring(-1.25, .66, 1.45, .44, .06, chrome())
    ring(-1.25, .6, .62, .26, .04, paint('#d8a02a'))
    for a in (0, 1.05, 2.1): box(-1.25, .6, .62, .5, .04, .05, paint('#d8a02a'), r=.015, rot=(0, a, 0))
    screen(1.25, .35, 1.75, 1.3, 1.15, pick(s, 'EVENTS: 0\n_', 'EVENTS: 0\n\n- quiet -', '03:00 snack\n03:00 snack\n02:58 snack\n02:51 snack'), TONE[s])
    cyl(1.25, .45, .6, .09, 1.2, steel()); cyl(1.25, .45, .03, .34, .06, dark())
    cone(2.25, .2, 1.75, .12, .34, .42, chrome(), rot=(0, -math.pi / 2, 0))
    if s == 'bad':
        for i in range(3): ring(2.55 + i * .22, .2, 1.75, .28 + i * .16, .022, mat(AMBER, .3, emit=2), rot=SIDE)
        for i in range(7):
            random.seed(i + 20); slab(random.uniform(.2, 2.6), random.uniform(-1.4, -.6), .06 + i * .02, .8, .24, '03:00 noodles', tilt=random.uniform(-.2, .2))
    lamp(1.25, .3, 2.55, TONE[s], .09)

def cat(x, y, z, pose):
    fur = mat('#d8812e', .85, noise=.9); pale = mat('#f3dfc0', .85, noise=.7); eye = mat('#1b120c', .1)
    ball(x, y, z + .36, .42, fur, sx=1.05, sy=.85, sz=.95)
    ball(x, y - .24, z + .32, .25, pale, sx=.95, sy=.7, sz=1.1)
    ball(x, y - .2, z + .96, .34, fur, sx=1.08, sy=.92, sz=.92)
    ball(x, y - .47, z + .87, .14, pale, sx=1.3, sy=.7, sz=.85)
    ball(x, y - .58, z + .91, .032, mat('#c0605a', .4))
    for d in (-1, 1):
        cone(x + d * .22, y - .2, z + 1.28, .15, .008, .28, fur, rot=(0, d * .35, 0))
        cone(x + d * .22, y - .25, z + 1.26, .09, .006, .19, mat('#e9a59a', .7), rot=(0, d * .35, 0))
        ball(x + d * .13, y - .5, z + 1.02, .055 if pose != 'happy' else .02, eye, sz=1.2 if pose != 'happy' else .5, sx=1 if pose != 'happy' else 2.4)
        cyl(x + d * .17, y - .34, z + .12, .11, .24, pale, r=.08)
        for k in (-1, 1): tube([(x + d * .12, y - .55, z + .87), (x + d * .48, y - .56, z + .89 + k * .06)], .004, white())
    tube([(x + .3, y + .2, z + .2), (x + .72, y + .1, z + .3), (x + .78, y, z + .75), (x + .62, y - .05, z + .98)], .09, fur)

def t115(s):   # the cat flap scale
    box(-.3, -.1, .14, 2.0, 1.3, .24, chrome(), r=.08)
    box(-.3, -.1, .29, 1.7, 1.05, .07, rubber(), r=.03)
    cat(-.3, -.05, .32, pick(s, 'sit', 'happy', 'sit'))
    screen(1.55, -.4, .62, 1.05, .46, pick(s, 'NaN', 'RETRY', 'NaN kg'), TONE[s])
    box(1.55, -.3, .18, .2, .2, .36, dark(), r=.04)
    cone(-2.35, .5, 1.0, .46, .32, 1.1, mat('#d6ecf4', .08, glass=.9, coat=1))
    random.seed(5)
    for i in range(60): ball(-2.35 + random.uniform(-.25, .25), .5 + random.uniform(-.2, .2), .55 + i * .012, .055, mat('#8a5a2e', .8, noise=.4))
    cyl(-2.35, .5, 1.62, .36, .12, paint('#d8402a')); box(-2.35, .4, .22, .8, .8, .44, paint('#d8402a'), r=.1)
    cyl(-2.0, -.55, .09, .42, .16, steel(), r=.05)
    n = pick(s, 6, 14, 150)
    random.seed(11)
    for i in range(n):
        spread = .3 if i < 20 else 1.0
        ball(-2.0 + random.gauss(0, spread * .5), -.6 + random.gauss(0, spread * .22), .17 + (random.random() * .35 if i > 20 else 0) , .058, mat('#8a5a2e', .8, noise=.4))
    if s == 'bad': tube([(-2.25, .2, 1.0), (-2.1, -.3, .85), (-2.0, -.5, .5)], .09, steel())

def t116(s):   # greenhouse and power defaults
    box(-1.0, .2, .1, 3.9, .95, .2, mat('#5a3c28', .7, noise=.4), r=.05)
    for i in range(5): leaf_plant(-2.6 + i * .8, .2, s != 'bad')
    box(-1.0, .6, 2.55, 3.8, .3, .16, dark(), r=.05)
    box(-1.0, .5, 2.46, 3.6, .14, .05, mat('#ffcf8a' if s != 'bad' else '#3a3432', .3, emit=5 if s != 'bad' else 0), r=.01)
    if s != 'bad': light(-1.0, -.2, 2.3, '#ffb070', 45, 2.0)
    else:
        light(-1.0, -.4, 2.0, '#7fb4ff', 40, 2.0)
        random.seed(2)
        for i in range(70): ball(random.uniform(-3, 1), random.uniform(-.3, .4), random.uniform(.4, 2.2), random.uniform(.008, .022), mat('#eef6ff', .2, emit=1.5))
    box(2.05, .5, 1.3, 1.6, .4, 1.9, paint('#4d5560'), r=.12)
    screen(2.05, .24, 1.75, 1.2, .55, 'DEFAULT\n' + ('HEAT OFF' if s == 'bad' else 'HEAT ON'), RED if s == 'bad' else GREEN)
    for i, x in enumerate((1.7, 2.4)):
        cyl(x, .26, .95, .19, .08, chrome(), rot=FRONT); box(x, .2, .95, .05, .04, .28, dark(), r=.01, rot=(0, .7 if s != 'bad' else -1.2 - i * .1, 0))
    lamp(2.05, .25, .55, TONE[s], .08)

def t121(s):   # cold store
    frost = mat('#dceef8', .5, noise=.7)
    box(-.8, 1.0, 1.55, 2.7, .5, 3.0, paint('#7b92a6'), r=.14)
    box(-.8, .73, 1.45, 2.05, .06, 2.55, mat('#0d1a24', .7), r=.02)
    if s == 'good':
        light(-.8, -.1, 2.3, '#bfe4ff', 30, .8)
        for z in (.55, 1.35):
            box(-.8, .55, z, 1.9, .5, .05, steel(), r=.01)
        for x in (-1.45, -.8, -.15): crate(x, .5, .82, .46, '#4f8f6a'); cyl(x, .5, 1.6, .09, .42, mat('#dff4ff', .05, glass=.9)); cyl(x, .5, 1.84, .09, .08, paint('#d8402a'))
        box(-2.35, -.05, 1.45, 1.6, .2, 2.55, paint('#9db4c6'), r=.1, rot=(0, 0, 1.25))
    else:
        box(-.8, .55, 1.45, 2.05, .3, 2.55, paint('#9db4c6'), r=.16)
        box(.02, .33, 1.45, .12, .12, .8, chrome(), r=.05)
        box(-.8, .33, 1.45, 1.75, .04, .1, chrome(), r=.02)
        box(-.8, .25, 1.05, .34, .14, .3, mat('#d8a02a', .25, 1), r=.06); ring(-.8, .25, 1.24, .11, .035, chrome())
    for i in range(34):
        random.seed(i); ball(-.8 + random.uniform(-1.25, 1.25), .74, random.choice((2.92, .14)) + random.uniform(-.07, .07), random.uniform(.05, .13), frost, sz=.6)
    screen(1.5, .4, 1.85, 1.35, .66, pick(s, 'AVG 0°\n...', 'AVG 0°\nOPEN', 'NO DATA\nLOCKED'), TONE[s])
    cyl(1.5, .5, .75, .07, 1.5, steel()); cyl(1.5, .5, .03, .3, .06, dark())
    astronaut(2.7, -.5, pick(s, '#c9c2b6', '#3f9a6a', '#a4481f'), .8, -.6)
    if s == 'bad': box(1.95, -.95, .1, 1.4, .09, .09, paint('#b8301f'), r=.04, rot=(0, 0, .35))

def t122(s):   # spares shelf, coffee pump
    box(-.7, .6, 1.0, 3.6, .9, .12, steel(), r=.02)
    for x in (-2.4, 1.0):
        for y in (.25, .95): box(x, y, .8, .1, .1, 1.6, dark(), r=.02)
    cyl(-1.95, .55, 1.4, .34, .66, chrome(), rot=(0, 0, 0)); ring(-1.95, .55, 1.4, .36, .05, dark(), rot=(0, 0, 0))
    for i in range(12):
        a = i * math.tau / 12; box(-.9 + math.cos(a) * .36, .55, 1.48 + math.sin(a) * .36, .16, .2, .1, mat('#a9adb3', .3, 1), r=.02, rot=(0, -a, 0))
    cyl(-.9, .55, 1.48, .34, .2, mat('#a9adb3', .3, 1), rot=FRONT); cyl(-.9, .45, 1.48, .1, .05, dark(), rot=FRONT)
    if s != 'bad':
        cyl(.35, .55, 1.4, .3, .66, paint('#c4442c'), rot=(0, 0, 0)); tube([(.35, .55, 1.72), (.45, .5, 2.0), (.8, .45, 1.95), (.86, .45, 1.6)], .06, chrome())
        words(.35, .22, 1.4, 'SPARE', .13, white())
    else:
        for dx in (-.34, .34):
            for dz in (-.36, .36): box(.35 + dx, .3, 1.45 + dz, .2, .03, .04, mat(RED, .4, emit=3), r=.008); box(.35 + dx * 1.26, .3, 1.45 + dz * .78, .04, .03, .2, mat(RED, .4, emit=3), r=.008)
        screen(.35, .3, 1.45, .46, .2, 'GONE', RED)
    box(2.3, .1, .9, 1.25, .95, 1.8, paint('#2f2a2c'), r=.18)
    box(2.3, -.38, .62, .8, .05, .8, mat('#0f0c0c', .5), r=.02)
    cyl(2.3, -.5, .92, .09, .2, chrome()); mug(2.3, -.7)
    screen(2.3, -.42, 1.4, .8, .28, pick(s, 'CHECK', 'BREWING', 'NO PUMP'), TONE[s])
    if s == 'good': cyl(2.3, -.62, .62, .022, .46, mat('#3a2013', .1), r=0)
    astronaut(-2.85, -.75, '#0d7a7a', .72, .6)

def t123(s):   # pressure log
    box(-.65, .6, 1.5, 3.2, .35, 2.2, paint('#3b3438'), r=.12)
    box(-.65, .41, 1.5, 2.9, .04, 1.9, mat('#08130f', .08, coat=1), r=.01)
    for i in range(10):
        h = .45 + ((i * 37) % 70) / 100; x = -1.9 + i * .28
        if s == 'bad' and i > 5:
            for z in (.68, .68 + h): box(x, .37, z, .19, .02, .025, mat(RED, .4, emit=3), r=.005)
            for d in (-.09, .09): box(x + d, .37, .68 + h / 2, .025, .02, h, mat(RED, .4, emit=3), r=.005)
        else:
            box(x, .37, .68 + h / 2, .19, .04, h, mat(CYAN if s != 'good' else GREEN, .4, emit=1.8), r=.02)
    words(-.65, .37, 2.28, 'SAFETY RECORD', .17, mat('#cfeee0', .5, emit=1.5))
    cyl(2.05, .3, 1.7, .72, .24, chrome(), r=.06, rot=FRONT); cyl(2.05, .17, 1.7, .62, .02, white(), rot=FRONT)
    for i in range(11):
        a = math.radians(225 - i * 27); box(2.05 + math.cos(a) * .5, .15, 1.7 + math.sin(a) * .5, .1, .015, .022, dark(), r=.004, rot=(0, -a, 0))
    a = math.radians(70); box(2.05 + math.cos(a) * .2, .12, 1.7 + math.sin(a) * .2, .5, .02, .04, paint('#d8402a'), r=.008, rot=(0, -a, 0))
    cyl(2.05, .12, 1.7, .06, .05, dark(), rot=FRONT); words(2.05, .14, 1.42, 'kPa 101', .14, mat('#2a1a14', .6))
    tube([(2.05, .35, .98), (2.05, .35, .5), (2.6, .5, .3), (2.9, 2.4, .5)], .08, chrome())
    lamp(2.05, .2, .65, TONE[s], .08)

def t124(s):   # ration packs on the belt
    box(0, .1, .22, 5.6, 1.1, .2, rubber(), r=.08)
    for x in (-2.75, 2.75): cyl(x, .1, .22, .2, 1.15, chrome(), rot=FRONT)
    for i in range(14): box(-2.55 + i * .39, -.46, .22, .06, .03, .14, steel(), r=.01)
    days = pick(s, [21, 100, 9], [9, 21, 100], [100, 21, 9])
    for i, d in enumerate(days):
        x = -1.75 + i * 1.75; rot = d == 9 and s == 'bad'
        box(x, .1, .85, 1.05, .7, 1.05, mat('#7a8a3a' if rot else '#c99a5a', .7, noise=.5), r=.2)
        for z in (.36, 1.34): box(x, .1, z, .94, .6, .1, mat('#8a6a42', .6, .2), r=.03)
        slab(x, -.3, .85, .72, .44, f'{d}d', ink='#7a1c10' if rot else '#2a1a14')
        screen(x, -.56, .2, .34, .2, str(i + 1), TONE[s])
        if rot:
            random.seed(9)
            for k in range(28): ball(x + random.uniform(-.5, .5), -.27 + random.uniform(-.1, .1), .4 + random.random() * 1.0, random.uniform(.03, .08), mat('#4f6b2a', 1, noise=1))
            for k in range(6):
                bx, bz = x + random.uniform(-.75, .6), random.uniform(1.5, 2.1); tilt = random.uniform(-.5, .5)
                black = mat('#0d0a09', .25, coat=1)
                ball(bx, -.3, bz, .065, black, sx=1.35, sz=.85, rot=(0, tilt, 0)); ball(bx + .095, -.31, bz + .01, .042, black)
                for d2 in (-1, 1): ball(bx - .02 + d2 * .055, -.3, bz + .1, .085, mat('#e8eef4', .15, glass=.6), sx=.45, sz=1.0, sy=.2, rot=(0, d2 * .6, 0))
    box(0, .8, 2.45, 2.6, .2, .1, dark(), r=.03)
    screen(0, .65, 2.45, 2.2, .3, pick(s, 'UNLOCK ORDER ?', 'OLDEST FIRST', 'SERVING 100d'), TONE[s])

def t125(s):   # load board and the medical freezer
    box(-1.6, .7, 1.55, 2.2, .35, 2.4, paint('#4d4a52'), r=.12)
    screen(-1.6, .48, 2.2, 1.7, .55, 'DRAW\n' + pick(s, '? W', '105 W', 'NaN W'), TONE[s])
    for r in range(2):
        for i in range(4):
            x = -2.35 + i * .5; z = 1.35 - r * .55
            box(x, .5, z, .34, .08, .42, dark(), r=.04)
            off = (s == 'good' and r == 1) or (s == 'bad' and r == 0 and i == 2)
            box(x, .43, z + (-.08 if off else .08), .16, .12, .2, paint('#d8402a' if off else '#d9d4ca'), r=.03)
    box(.95, .3, 1.15, 1.5, 1.0, 2.2, paint('#e4e9ec'), r=.18)
    box(.95, -.21, 1.35, 1.1, .05, 1.3, mat('#14232c' if s == 'bad' else '#bfe6f6', .06, coat=1, emit=0 if s == 'bad' else 1.1), r=.03)
    for z in (.95, 1.45):
        box(.95, -.24, z, 1.0, .02, .03, steel(), r=.005)
        for x in (.65, .95, 1.25): cyl(x, -.26, z + .17, .07, .28, paint('#b8301f'), r=.04)
    cross(.95, -.25, 2.1, .26, paint('#d32f20'))
    screen(.95, -.27, .42, .8, .24, 'WARMING' if s == 'bad' else '-18°C', RED if s == 'bad' else CYAN)
    # decorative lights strung overhead
    tube([(-3.2, 1.6, 3.35), (-.5, 1.4, 3.0), (2.0, 1.6, 3.35)], .015, dark())
    for i in range(12):
        x = -3.0 + i * .43; z = 3.2 - .2 * math.sin(math.pi * (i / 11)) - .1
        ball(x, 1.45, z, .075, mat(('#ff6aa8', '#ffd24a', '#59d8ff', '#7dff8a')[i % 4], .3, emit=0 if s == 'good' else 4))
    astronaut(2.6, -.6, pick(s, '#c9c2b6', '#3f9a6a', '#a4481f'), .82, -.55)

def t126(s):   # tank and four cups
    cyl(-2.35, .5, .1, .75, .2, dark())
    cyl(-2.35, .5, 1.4, .66, 2.4, mat('#d6ecf4', .06, glass=.95, coat=1), r=.22)
    h = pick(s, 1.9, .12, .06)
    cyl(-2.35, .5, .3 + h / 2, .6, h, mat('#2f9fe0', .15, emit=.4), r=.04)
    for z in (.3, 2.5): ring(-2.35, .5, z, .68, .05, chrome(), rot=(0, 0, 0))
    screen(-2.35, -.2, 1.35, .72, .28, pick(s, '10 L', '0 L', 'EMPTY'), TONE[s])
    tube([(-2.35, .5, 2.62), (-2.0, .4, 2.95), (1.9, .4, 2.95), (1.9, .4, 2.4)], .07, chrome())
    levels = pick(s, [0, 0, 0, 0], [3, 3, 2, 2], [3, 3, 3, 0])
    for i, litres in enumerate(levels):
        x = -.85 + i * .92
        cyl(x, -.3, .52, .32, 1.0, mat('#eef8ff', .03, glass=.97, coat=1), r=.05)
        if litres: cyl(x, -.3, .07 + litres * .13, .285, litres * .26, mat('#2f9fe0', .12, emit=.55), r=.02)
        ring(x, -.3, 1.02, .32, .018, chrome(), rot=(0, 0, 0))
        screen(x, -.82, .12, .46, .18, pick(s, '?', f'{litres} L', f'{litres} L'), RED if s == 'bad' and not litres else TONE[s if s != 'bad' else 'wait'])
        cyl(x, .2, 2.3, .05, .3, chrome()); tube([(x, .4, 2.95), (x, .3, 2.6), (x, .2, 2.4)], .04, chrome())
    astronaut(2.95, -.4, pick(s, '#3f9a6a', '#3f9a6a', '#b8417a'), .75, -.6)

SCENES = {101: t101, 102: t102, 103: t103, 104: t104, 105: t105, 106: t106, 111: t111, 112: t112, 113: t113,
          114: t114, 115: t115, 116: t116, 121: t121, 122: t122, 123: t123, 124: t124, 125: t125, 126: t126}

# ---------------------------------------------------------------- run
def render(tid, state, out, samples, width):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    global FONT; FONT = None
    studio(); room(state); SCENES[tid](state)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable, using CPU:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.use_adaptive_sampling = True
    sc.render.resolution_x, sc.render.resolution_y = width, width * 9 // 16
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = .5
    sc.render.filepath = os.path.join(out, f'{tid}-{state}.jpg')
    bpy.ops.render.render(write_still=True)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--states': 'wait,good,bad', '--out': os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'scenes'),
            '--samples': '48', '--width': '1280'}
    ids = []
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
        else: ids.append(int(a))
    out = os.path.abspath(opts['--out']); os.makedirs(out, exist_ok=True)
    for tid in ids or SCENES:
        for state in opts['--states'].split(','):
            render(tid, state, out, int(opts['--samples']), int(opts['--width']))
            print('DONE', tid, state, flush=True)

if __name__ == '__main__':
    main()
