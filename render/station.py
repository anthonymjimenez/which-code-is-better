# Renders the station map: the whole site, then each work area alone on a clear background so it can lift
# on hover without pieces missing. It also writes js/pages/spots.js: where each cut-out sits and its outline.
#   blender -b -P render/station.py -- [--width 1600] [--samples 64] [--out img] [--base-only]
import bpy, math, os, random, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, cone, tube, light, mat, steel, chrome, dark, rubber, white, paint, FRONT, SIDE

W, H = 1600, 992          # layout coordinates: every position below is a pixel on this canvas
PX = 112                  # pixels to one Blender unit, near the middle of the picture

def camera():
    cam = bpy.data.cameras.new('cam'); cam.lens = 80
    o = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(o)
    aim = Vector((0, 0, 0))
    o.location = (0, -23.5, 22.5)
    o.rotation_euler = (aim - o.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    bpy.context.view_layer.update()
    # widen or narrow the lens until PX pixels really are one unit at the centre
    a = world_to_camera_view(bpy.context.scene, o, Vector((0, 0, 0))).x
    b = world_to_camera_view(bpy.context.scene, o, Vector((1, 0, 0))).x
    cam.lens *= PX / ((b - a) * W)
    bpy.context.view_layer.update()
    return o

def P(u, v, z=0.0):
    """The point at height z that appears at pixel u, v."""
    cam = bpy.context.scene.camera
    frame = cam.data.view_frame(scene=bpy.context.scene)
    right, bottom, left, top = frame[0].x, frame[1].y, frame[2].x, frame[0].y
    local = Vector((left + (right - left) * u / W, top + (bottom - top) * v / H, frame[0].z))
    origin = cam.matrix_world.translation
    direction = cam.matrix_world @ local - origin
    return origin + direction * ((z - origin.z) / direction.z)

def L(px): return px / PX

# ---------------------------------------------------------------- parts
def shell(): return mat('#efeae0', .34, coat=.35, noise=.03)
def rim(): return mat('#a8978a', .5, .2, noise=.1)
def lit(): return mat('#ffd98a', .3, emit=2.2)
def glass(): return mat('#8fe3ee', .08, glass=.55, coat=1)

def pad(p, r):
    cyl(p.x, p.y, .045, r, .09, rim(), r=.025)

def windows(p, r, z, n=9, size=.045):
    for i in range(n):
        a = math.radians(200 + i * 140 / (n - 1))
        ring(p.x + math.cos(a) * r, p.y + math.sin(a) * r, z, size, .012, rim(), rot=(math.pi / 2, 0, a + math.pi / 2))
        ball(p.x + math.cos(a) * r, p.y + math.sin(a) * r, z, size * .9, lit(), sy=.9)

def dome(p, r, skin, ribs=9):
    pad(p, r * 1.1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(p.x, p.y, .08), segments=64, ring_count=32)
    o = bpy.context.object; s.smooth(o); s.add(o, skin)
    mesh = o.data
    import bmesh
    bm = bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(mesh); bm.free()
    for i in range(ribs):
        a = i * math.tau / ribs + .2
        tube([(p.x + math.cos(a) * r * math.cos(t) * 1.01, p.y + math.sin(a) * r * math.cos(t) * 1.01, .08 + r * math.sin(t) * 1.01)
              for t in [k * math.pi / 2 / 6 for k in range(7)]], .016, rim())
    ring(p.x, p.y, .12, r * 1.01, .035, rim(), rot=(0, 0, 0))
    cyl(p.x, p.y, .08 + r, r * .16, .07, shell())
    windows(p, r * .97, .08 + r * .24)

def tank(p, r, h, skin):
    pad(p, r * 1.15)
    cyl(p.x, p.y, .08 + h / 2, r, h, skin, r=r * .45)
    for k in (.3, .68): ring(p.x, p.y, .08 + h * k, r * 1.01, .022, chrome(), rot=(0, 0, 0))
    cyl(p.x, p.y, .1 + h, r * .26, .08, rim())

def block(p, w, d, h, skin, turn=-.16, z=.08):
    box(p.x, p.y, z + h / 2, w, d, h, skin, r=min(w, h) * .14, rot=(0, 0, turn))

def at(p, dx, dy, turn=-.16):
    """A point offset from p in a building's own, slightly turned, frame."""
    return Vector((p.x + dx * math.cos(turn) - dy * math.sin(turn), p.y + dx * math.sin(turn) + dy * math.cos(turn), 0))

# ---------------------------------------------------------------- the twelve areas
def oxygen():
    a, b, c = P(437, 268), P(488, 250), P(485, 296)
    tank(a, L(23), L(88), shell()); tank(b, L(23), L(88), shell()); tank(c, L(26), L(72), paint('#2fa9bd'))
    tube([(a.x, a.y, L(96)), (a.x + L(14), a.y, L(112)), (b.x, b.y, L(108)), (b.x, b.y, L(92))], .028, chrome())
    tube([(b.x, b.y, L(100)), (c.x, c.y, L(108)), (c.x, c.y, L(80))], .028, chrome())

def water():
    a, b = P(357, 418), P(404, 451)
    tank(a, L(46), L(76), paint('#2fa9bd')); tank(b, L(21), L(38), shell())
    front = at(a, 0, -L(47), 0)
    cyl(front.x - L(12), front.y, L(34), L(15), .05, white(), rot=FRONT)
    cone(front.x - L(12), front.y - .05, L(37), L(7), .004, L(15), paint('#1f8fb0'))
    ball(front.x - L(12), front.y - .05, L(31), L(7), paint('#1f8fb0'))
    tube([(a.x + L(30), a.y - L(20), L(70)), (b.x, b.y, L(72)), (b.x, b.y, L(40))], .026, chrome())

def habitat():
    a, b = P(656, 290), P(711, 306)
    for p in (a, b):
        block(p, L(64), L(62), L(52), shell())
        block(p, L(52), L(50), L(9), rim(), z=.08 + L(52))
        for dx in (-.16, .12):
            q = at(p, dx, -L(32)); box(q.x, q.y, L(34), L(13), .02, L(14), lit(), r=.008, rot=(0, 0, -.16))
    q = at(b, L(18), 0)
    cyl(q.x, q.y, L(78), .014, L(30), steel()); ball(q.x, q.y, L(95), .035, paint('#d8402a'))

def life_support():
    p = P(930, 358); turn = -.19
    block(p, L(160), L(84), L(12), rim(), turn=turn, z=0)
    length, r = L(142), L(36)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=length, location=(p.x, p.y, L(12)), rotation=(0, math.pi / 2, turn), vertices=64)
    o = bpy.context.object; s.smooth(o); s.add(o, glass())
    for k in range(6):
        q = at(p, -length / 2 + k * length / 5, 0, turn)
        ring(q.x, q.y, L(12), r * 1.02, .028 if k in (0, 5) else .018, shell(), rot=(0, math.pi / 2, turn))
    random.seed(4)
    for k in range(16):
        q = at(p, -length / 2 + L(12) + k * (length - L(24)) / 15, random.uniform(-.14, .14), turn)
        ball(q.x, q.y, L(19) + random.random() * L(9), random.uniform(.05, .085), mat('#4f9a3f', .6, noise=.4, emit=.15))
    for k in range(9):          # leaves pressed up against the near wall, so it reads as a greenhouse
        q = at(p, -length / 2 + L(14) + k * (length - L(28)) / 8, -r * .97, turn)
        ball(q.x, q.y, L(17) + (k % 3) * L(3), .062 - (k % 2) * .012, mat('#55b043', .55, noise=.4, emit=.2))

def pressure():
    p = P(1198, 402)
    pad(p, L(48))
    for i in range(4):
        a = i * math.tau / 4 + .6
        tube([(p.x + math.cos(a) * L(38), p.y + math.sin(a) * L(38), .1), (p.x + math.cos(a) * L(24), p.y + math.sin(a) * L(24), L(54))], .032, rim())
    ball(p.x, p.y, L(68), L(43), mat('#c4ccd8', .12, 1.0))
    ring(p.x, p.y, L(68), L(43.5), .03, rim(), rot=(0, 0, 0))
    cyl(p.x, p.y - L(45), L(56), L(14), .06, white(), rot=FRONT)
    box(p.x + L(3), p.y - L(49), L(58), L(14), .015, .02, paint('#d8402a'), r=.004, rot=(0, -.6, 0))

def kitchen():
    p = P(562, 474)
    dome(p, L(64), mat('#f0c987', .34, coat=.35, noise=.03))
    q = at(p, L(18), L(18), 0)
    cyl(q.x, q.y, L(68), L(8), L(34), mat('#8a5a40', .5))
    for i, (dz, r) in enumerate(((92, 8), (106, 10), (121, 12))):
        ball(q.x + L(i * 8), q.y, L(dz), L(r), mat('#f4efe8', .9, noise=.5))
    door = at(p, -L(20), -L(62), 0)
    box(door.x, door.y, L(19), L(26), L(16), L(34), shell(), r=L(6)); box(door.x, door.y - L(9), L(17), L(15), .015, L(24), lit(), r=.01)

def medical():
    p = P(974, 527)
    dome(p, L(62), shell())
    q = Vector((p.x, p.y - L(45), L(52)))
    tilt = (math.radians(52), 0, 0)
    cyl(q.x, q.y, q.z, L(23), .05, white(), rot=tilt)
    for sx, sz in ((L(32), L(11)), (L(11), L(32))):
        box(q.x, q.y - .032, q.z + .022, sx, .04, sz, paint('#e0452c'), r=.012, rot=(tilt[0] - math.pi / 2, 0, 0))

def airlocks():
    p = P(1190, 578)
    block(p, L(88), L(76), L(84), shell())
    q = at(p, -L(6), -L(40))
    for r, t, m in ((27, 6, rim()), (16, 4, chrome())):
        ring(q.x, q.y, L(40), L(r), L(t), m, rot=(math.pi / 2, 0, -.16))
    cyl(q.x, q.y - .02, L(40), L(13), .04, mat('#e3b21f', .3, .8), rot=(math.pi / 2, 0, -.16))
    for a in (0, math.pi / 3, 2 * math.pi / 3):
        box(q.x, q.y - .05, L(40), L(24), .02, L(3.5), dark(), r=.004, rot=(0, a, -.16))
    lamp = at(p, -L(26), -L(40)); ball(lamp.x, lamp.y, L(72), L(6), mat('#ffb23d', .2, emit=3))
    m = P(1173, 630); box(m.x, m.y, .03, L(66), L(44), .05, rim(), r=.02, rot=(0, 0, -.16))

def power():
    for u, v in ((248, 522), (313, 536), (379, 550), (220, 562), (287, 577)):
        p = P(u, v, L(16))
        cyl(p.x, p.y, L(8), .025, L(16), steel())
        box(p.x, p.y, L(17), L(58), L(50), .05, steel(), r=.01, rot=(.2, 0, -.2))
        box(p.x, p.y - .006, L(17) + .03, L(52), L(44), .02, mat('#2c62b8', .12, .7, coat=1), r=.006, rot=(.2, 0, -.2))
    p = P(350, 618)
    block(p, L(40), L(36), L(38), mat('#d8701e', .35, coat=.4), turn=-.2, z=0)
    ball(p.x, p.y, L(46), L(8), mat('#ffe066', .2, emit=4))

def fabrication():
    p = P(532, 622); turn = -.19
    block(p, L(138), L(82), L(48), mat('#e2bd8a', .55, noise=.1), turn=turn)
    for k in range(3):
        q = at(p, -L(45) + k * L(45), 0, turn)
        box(q.x, q.y, L(65), L(40), L(80), L(8), mat('#c2a385', .5, noise=.1), r=.015, rot=(0, -.42, turn))
        q2 = at(p, -L(27) + k * L(45), 0, turn)
        box(q2.x, q2.y, L(65), L(5), L(76), L(15), lit(), r=.008, rot=(0, 0, turn))
    door = at(p, -L(36), -L(42), turn); box(door.x, door.y, L(23), L(30), .02, L(30), lit(), r=.008, rot=(0, 0, turn))
    post = at(p, L(62), -L(44), turn)
    cyl(post.x, post.y, L(46), L(4), L(92), paint('#d8701e'))
    arm = at(p, L(26), -L(44), turn)
    box(arm.x, arm.y, L(91), L(74), L(5), L(5), paint('#e3a21f'), r=.01, rot=(0, 0, turn))
    hook = at(p, -L(4), -L(44), turn)
    cyl(hook.x, hook.y, L(78), .008, L(24), dark()); box(hook.x, hook.y, L(63), L(13), L(13), L(11), paint('#27a9bd'), r=.015)

def cold_store():
    p = P(797, 668); turn = -.17
    block(p, L(124), L(78), L(66), shell(), turn=turn)
    for dx in (-L(26), L(14)):
        q = at(p, dx, L(2), turn)
        cyl(q.x, q.y, L(80), L(15), L(9), rim()); ring(q.x, q.y, L(85), L(10), L(2.6), dark(), rot=(0, 0, 0))
    door = at(p, L(28), -L(40), turn)
    box(door.x, door.y, L(31), L(30), .05, L(46), mat('#b4602f', .5), r=.012, rot=(0, 0, turn))
    box(door.x + L(8), door.y - .04, L(30), L(3), .02, L(10), chrome(), r=.004)
    flake = at(p, -L(28), -L(40), turn)
    for k in range(3):
        box(flake.x, flake.y, L(40), L(34), .02, L(4), paint('#3aa6c8'), r=.004, rot=(0, k * math.pi / 3, turn))

def logistics():
    p = P(1040, 702); turn = .26
    r, length = L(52), L(96)
    before = set(bpy.data.objects)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=length, location=(p.x, p.y, .02), rotation=(math.pi / 2, 0, turn), vertices=72)
    o = bpy.context.object; s.smooth(o); s.add(o, shell())
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context='FACES')
    bm.to_mesh(o.data); bm.free()
    o.modifiers.new('thick', 'SOLIDIFY').thickness = L(5)
    bpy.context.view_layer.update()
    world = o.matrix_world.copy()
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=world.inverted() @ Vector((p.x, p.y, .02)),
                           plane_no=world.to_3x3().inverted() @ Vector((0, 0, 1)), clear_inner=True)
    bm.to_mesh(o.data); bm.free()
    front = Vector((p.x + math.sin(turn) * length / 2, p.y - math.cos(turn) * length / 2, 0))
    ring_o = []
    for k in range(13):
        a = k * math.pi / 12
        ring_o.append((front.x + math.cos(turn) * math.cos(a) * r, front.y + math.sin(turn) * math.cos(a) * r, .02 + math.sin(a) * r))
    tube(ring_o, L(4.5), rim())
    back = Vector((p.x - math.sin(turn) * length * .42, p.y + math.cos(turn) * length * .42, 0))
    cyl(back.x, back.y, .02, r * .92, .06, dark(), rot=(math.pi / 2, 0, turn))
    q = P(1092, 772)
    for dx in (-L(24), 0, L(24)):
        for dy in (-L(17), L(17)):
            w = at(q, dx, dy, -.2)
            cyl(w.x, w.y, L(11), L(11), L(9), rubber(), r=.03, rot=(math.pi / 2, 0, -.2))
            cyl(w.x, w.y - (L(5) if dy < 0 else -L(5)), L(11), L(5), .02, chrome(), rot=(math.pi / 2, 0, -.2))
    block(q, L(80), L(30), L(10), white(), turn=-.2, z=L(14))
    cab = at(q, L(22), 0, -.2); block(cab, L(30), L(30), L(30), white(), turn=-.2, z=L(24))
    pane = at(q, L(27), -L(16), -.2); box(pane.x, pane.y, L(43), L(17), .015, L(13), mat('#2b5d77', .05, .5, coat=1), r=.008, rot=(0, 0, -.2))
    load = at(q, -L(12), 0, -.2); block(load, L(28), L(24), L(22), paint('#c98a2e'), turn=-.2, z=L(24))

AREAS = {'Oxygen': ('oxygen', oxygen), 'Habitat': ('habitat', habitat), 'Life support': ('life-support', life_support), 'Pressure': ('pressure', pressure),
         'Water': ('water', water), 'Kitchen': ('kitchen', kitchen), 'Medical': ('medical', medical), 'Power': ('power', power),
         'Airlocks': ('airlocks', airlocks), 'Fabrication': ('fabrication', fabrication), 'Cold store': ('cold-store', cold_store), 'Logistics': ('logistics', logistics)}

# ---------------------------------------------------------------- Codebase: the round building everything leads to
def codebase():
    p = P(778, 488)
    pad(p, L(112))
    wall, gold = mat('#c4553a', .38, coat=.4, noise=.04), mat('#ffb21f', .3, emit=.35)
    cyl(p.x, p.y, L(22), L(98), L(44), wall, r=.05)                                   # the round office, warm where the rest is white
    for k in range(34):                                                              # lit windows the whole way round
        a = k * math.tau / 34
        box(p.x + math.cos(a) * L(98), p.y + math.sin(a) * L(98), L(23), L(3.5), L(11), L(19), lit(), r=.008, rot=(0, 0, a))
    for z, r in ((45, 101), (5, 101)): ring(p.x, p.y, L(z), L(r), L(4), gold, rot=(0, 0, 0))
    cyl(p.x, p.y, L(48), L(86), L(8), shell(), r=.02)                                 # a flat roof you can see is a ring
    cyl(p.x, p.y, L(62), L(58), L(22), shell(), r=.04)
    for k in range(20):
        a = k * math.tau / 20
        box(p.x + math.cos(a) * L(58), p.y + math.sin(a) * L(58), L(62), L(3), L(10), L(11), lit(), r=.006, rot=(0, 0, a))
    skin = mat('#ffcf6e', .18, coat=1, emit=.35)                                     # and a glazed crown, lit from inside
    r = L(52); z0 = L(73)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(p.x, p.y, z0), segments=64, ring_count=32)
    o = bpy.context.object; s.smooth(o); s.add(o, skin)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(o.data); bm.free()
    o.scale.z = .62
    for i in range(12):
        a = i * math.tau / 12
        tube([(p.x + math.cos(a) * r * math.cos(t) * 1.015, p.y + math.sin(a) * r * math.cos(t) * 1.015, z0 + r * math.sin(t) * .64)
              for t in [k * math.pi / 2 / 6 for k in range(7)]], .018, wall)
    ring(p.x, p.y, z0 + .01, r * 1.02, .045, gold, rot=(0, 0, 0))
    cyl(p.x, p.y, z0 + r * .62 + L(14), .02, L(30), steel()); ball(p.x, p.y, z0 + r * .62 + L(31), .07, gold)
    door = P(778, 488); door.y -= L(98)
    box(door.x, door.y - L(4), L(18), L(34), L(12), L(34), shell(), r=L(5)); box(door.x, door.y - L(11), L(16), L(22), .015, L(25), lit(), r=.01)

# ---------------------------------------------------------------- the ground and everything that is not an area
def ground():
    m = bpy.data.materials.new('mars'); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = .95
    coord = nt.nodes.new('ShaderNodeTexCoord')
    tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = .42; tex.inputs['Detail'].default_value = 12; tex.inputs['Roughness'].default_value = .62
    nt.links.new(coord.outputs['Object'], tex.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); el = ramp.color_ramp.elements
    el[0].position = .36; el[0].color = (*s.rgb('#a84a1f'), 1); el[1].position = .66; el[1].color = (*s.rgb('#e59a4e'), 1)
    mid = ramp.color_ramp.elements.new(.5); mid.color = (*s.rgb('#c96c2f'), 1)
    nt.links.new(tex.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 7; fine.inputs['Detail'].default_value = 8
    nt.links.new(coord.outputs['Object'], fine.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .5; bump.inputs['Distance'].default_value = .09
    nt.links.new(fine.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    bpy.ops.mesh.primitive_plane_add(size=60)
    s.add(bpy.context.object, m)
    bpy.context.object.name = 'ground'

def crater(u, v, r):
    p = P(u, v)
    ring(p.x, p.y, 0, L(r), L(r * .17), mat('#e08a44', .95, noise=.8), rot=(0, 0, 0)).scale = (1, 1, .28)
    cyl(p.x, p.y, .002, L(r * .9), .004, mat('#c5682c', .95, noise=.9), r=0)

PIPES = [((460, 258), (668, 290)), ((735, 298), (868, 325)), ((1000, 358), (1170, 395)), ((462, 270), (376, 392)), ((380, 415), (318, 516)),
         ((398, 415), (515, 448)), ((680, 300), (584, 440)), ((620, 462), (710, 470)), ((908, 362), (815, 440)), ((848, 488), (925, 505)),
         ((1025, 527), (1140, 560)), ((1198, 420), (1192, 520)), ((557, 500), (545, 560)), ((785, 525), (795, 610)), ((600, 628), (745, 655)), ((990, 560), (1033, 650))]

def pipes():
    z = L(16)
    for a, b in PIPES:
        p, q = P(*a, z=z), P(*b, z=z)
        tube([p, p.lerp(q, .5), q], L(10), mat('#d3c9bc', .45, .2, noise=.1))
        d = q - p; n = max(2, int(d.length / L(30)))
        for i in range(1, n):
            m = p.lerp(q, i / n)
            ring(m.x, m.y, m.z, L(11), L(2.6), rim(), rot=d.to_track_quat('Z', 'Y').to_euler())

def extras():
    pipes()
    d = P(1378, 420)
    cyl(d.x, d.y, L(30), L(5), L(60), rim())
    ball(d.x, d.y, L(70), L(38), shell(), sy=.28, rot=(math.radians(-32), 0, .25))
    tube([(d.x, d.y - L(10), L(68)), (d.x - L(14), d.y - L(36), L(84))], .012, steel()); ball(d.x - L(14), d.y - L(36), L(84), .045, paint('#d8402a'))
    r = P(1272, 806)
    cyl(r.x, r.y, .03, L(92), .06, rim()); ring(r.x, r.y, .066, L(68), L(4), mat('#e8c23a', .4), rot=(0, 0, 0))
    for i in range(3):
        a = i * math.tau / 3 + .3
        tube([(r.x + math.cos(a) * L(36), r.y + math.sin(a) * L(36), .08), (r.x + math.cos(a) * L(18), r.y + math.sin(a) * L(18), L(40))], .026, steel())
    cyl(r.x, r.y, L(52), L(24), L(52), shell(), r=.06); cone(r.x, r.y, L(98), L(24), .02, L(42), shell())
    ring(r.x, r.y, L(34), L(24.5), L(3.5), paint('#d8402a'), rot=(0, 0, 0)); cyl(r.x, r.y - L(24), L(58), L(8), .04, glass(), rot=FRONT)
    for u, v, size in ((540, 24, 56), (480, 140, 62), (1525, 176, 52), (1310, 612, 80), (1216, 934, 30), (1468, 474, 24), (626, 560, 40)):
        crater(u, v, size)
    random.seed(21)
    stones = [mat('#7e2e18', .9, noise=.7), mat('#9a4222', .9, noise=.7)]
    for i in range(150):
        u, v = random.uniform(0, W), random.uniform(0, H)
        if 190 < u < 1420 and 180 < v < 860 and random.random() < .9: continue          # keep the site itself clear
        p = P(u, v); size = L(random.choice((4, 5, 6, 8, 13)))
        box(p.x, p.y, size * .4, size * random.uniform(1, 1.7), size, size * .8, stones[i % 2], r=size * .28, rot=(random.random() * .4, random.random() * .4, random.random() * 3))

# ---------------------------------------------------------------- run
def studio():
    w = bpy.data.worlds.new('w'); w.use_nodes = True; bpy.context.scene.world = w
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*s.rgb('#e7c3a8'), 1); bg.inputs['Strength'].default_value = .9
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.9; sun.angle = math.radians(4); sun.color = s.rgb('#fff0dc')
    o = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(o)
    o.rotation_euler = (math.radians(38), math.radians(-46), 0)

def setup(samples, width):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * H / W)
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = -.14

def outline(objects):
    """Every vertex of an area as it lands on the canvas."""
    graph = bpy.context.evaluated_depsgraph_get()
    cam, sc, out = bpy.context.scene.camera, bpy.context.scene, []
    for o in objects:
        e = o.evaluated_get(graph); mesh = e.to_mesh()
        for v in mesh.vertices:
            c = world_to_camera_view(sc, cam, e.matrix_world @ v.co)
            out.append((c.x * W, (1 - c.y) * H))
        e.to_mesh_clear()
    return out

def hull(points):
    points = sorted(set((round(x), round(y)) for x, y in points))
    def half(seq):
        out = []
        for p in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0: out.pop()
            out.append(p)
        return out[:-1]
    return half(points) + half(points[::-1])

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--width': '1600', '--samples': '64', '--out': os.path.join(HERE, '..', 'img')}
    base_only = False
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
        elif a == '--base-only': base_only = True
    out = os.path.abspath(opts['--out']); width = int(opts['--width']); samples = int(opts['--samples'])
    os.makedirs(out, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = W, H
    studio(); camera(); ground(); extras()
    before = set(bpy.data.objects); codebase()
    ours = [o for o in bpy.data.objects if o not in before]
    parts = {}
    for key, (slug, build) in AREAS.items():
        before = set(bpy.data.objects)
        build()
        parts[key] = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()

    setup(samples, width)
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
    sc.render.filepath = os.path.join(out, 'station.jpg')
    bpy.ops.render.render(write_still=True)
    print('DONE base', flush=True)

    spots = []
    everything = [o for o in bpy.data.objects if o.type not in ('CAMERA', 'LIGHT')]
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.use_border = sc.render.use_crop_to_border = True
    for key, (slug, _) in AREAS.items():
        points = outline(parts[key])
        x0, y0 = math.floor(min(p[0] for p in points)) - 3, math.floor(min(p[1] for p in points)) - 3
        x1, y1 = math.ceil(max(p[0] for p in points)) + 3, math.ceil(max(p[1] for p in points)) + 3
        k = 1000 / W
        edge = ' '.join(f'{round(x * k)},{round(y * k)}' for x, y in hull(points))
        spots.append(f"  '{key}': {{ image: 'station-{slug}.png', x: {x0 * k:.1f}, y: {y0 * k:.1f}, w: {(x1 - x0) * k:.1f}, h: {(y1 - y0) * k:.1f}, hit: '{edge}' }},")
        if base_only: continue
        for o in everything: o.hide_render = o not in parts[key]
        floor = bpy.data.objects['ground']          # unseen by the camera, but still bouncing light back up
        floor.hide_render, floor.visible_camera = False, False
        sc.render.border_min_x, sc.render.border_max_x = x0 / W, x1 / W
        sc.render.border_min_y, sc.render.border_max_y = 1 - y1 / H, 1 - y0 / H
        sc.render.filepath = os.path.join(out, f'station-{slug}.png')
        bpy.ops.render.render(write_still=True)
        print('DONE', slug, flush=True)
    bpy.context.view_layer.update()
    points = outline(ours); k = 1000 / W
    edge = ' '.join(f'{round(x * k)},{round(y * k)}' for x, y in hull(points))
    x0, y0, x1, y1 = min(p[0] for p in points), min(p[1] for p in points), max(p[0] for p in points), max(p[1] for p in points)
    home = f"export const HOME = {{ x: {x0 * k:.1f}, y: {y0 * k:.1f}, w: {(x1 - x0) * k:.1f}, h: {(y1 - y0) * k:.1f}, hit: '{edge}' }};   // Codebase, in the base picture\n"
    if base_only:
        path = os.path.join(HERE, '..', 'js', 'pages', 'spots.js')
        old = open(path).read().split('export const HOME')[0]
        open(path, 'w').write(old + home)
    if not base_only:
        with open(os.path.join(HERE, '..', 'js', 'pages', 'spots.js'), 'w') as f:
            f.write('// Written by render/station.py: where each building sits in station.jpg, in a 1000 x 620 space.\n')
            f.write('export const SPOTS = {\n' + '\n'.join(spots) + '\n};\n' + home)

if __name__ == '__main__': main()
