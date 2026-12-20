# Renders the whole of Mars the explorable map sits on: the station in the middle (the same site as station.jpg, same camera,
# same ground) and everything out in the fog, baked into one picture. 6400 x 4000 in map units.
#   blender -b -P render/world.py -- [--width 6400] [--samples 48] [--out img]
import bpy, math, os, random, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
import station as st
from scenes import box, cyl, ball, ring, cone, tube, mat, steel, dark, white, paint

WW, WH = 6400, 4000               # the world in map units; the station keeps 70 of them to a Blender unit
SCALE = WW / 70                   # so the picture is this many Blender units across
def P2(wx, wy):
    """The ground point under world map position wx, wy. The map is drawn with an orthographic camera, so scale never drifts."""
    cam = bpy.context.scene.camera; m = cam.matrix_world
    right, up, fwd = m.to_3x3() @ Vector((1, 0, 0)), m.to_3x3() @ Vector((0, 1, 0)), m.to_3x3() @ Vector((0, 0, -1))
    o = m.translation + right * ((wx / WW - .5) * SCALE) + up * ((.5 - wy / WH) * SCALE * WH / WW)
    return o + fwd * (-o.z / fwd.z)
K = 3.6
L = lambda px: st.L(px) * K          # the places out there are drawn big so they read from the map

def lander(p):
    m = white(); gold = mat('#d4a62a', .35, .8)
    for i in range(4):
        a = i * math.pi / 2 + .6
        tube([(p.x + math.cos(a) * L(34), p.y + math.sin(a) * L(34), .03), (p.x + math.cos(a) * L(10), p.y + math.sin(a) * L(10), L(34))], .035, steel())
    cyl(p.x, p.y, L(36), L(22), L(26), gold, r=.05); cone(p.x, p.y, L(20), L(22), L(14), L(12), m)
    ball(p.x + L(18), p.y, L(54), L(14), white(), sz=.3, rot=(0, .6, 0))
    for sx in (-1, 1): box(p.x + sx * L(52), p.y, L(36), L(40), L(2), L(20), mat('#27408b', .3, .6), r=.01, rot=(0, 0, 0))
    ball(p.x, p.y, 0, L(36), mat('#b4582c', .95, noise=.8), sz=.25)        # half buried

def cave(p):
    rock = mat('#7a3519', .95, noise=.8)
    ball(p.x, p.y, L(20), L(60), rock, sx=1.3, sy=.9, sz=.65); ball(p.x - L(40), p.y + L(10), L(14), L(34), mat('#8a3f20', .95, noise=.7), sz=.6)
    ball(p.x, p.y - L(40), L(14), L(22), dark(), sx=1.2, sz=.9)
    for i in range(5):
        cone(p.x - L(26) + i * L(13), p.y - L(48) + (i % 2) * L(6), L(12), L(5), .01, L(28 + i * 4), mat('#bfeaff', .08, glass=.5, coat=1))

def dish(p):
    cyl(p.x, p.y, L(20), L(5), L(40), steel()); cyl(p.x, p.y, .03, L(18), .06, steel())
    ball(p.x, p.y + L(6), L(52), L(46), white(), sz=.3, rot=(math.radians(-75), 0, 0))
    tube([(p.x, p.y + L(10), L(54)), (p.x, p.y + L(34), L(20))], .02, steel()); ball(p.x, p.y + L(34), L(20), .05, s.mat('#ff3b2f', .3, emit=5))

def tiny_ship(p):
    cone(p.x, p.y, L(26), L(16), L(5), L(70), white(), rot=(math.radians(70), 0, .5)); ball(p.x - L(8), p.y + L(20), L(34), L(7), glass_m(), sx=.8)
    for a in (0, 2.1, 4.2): box(p.x + math.cos(a + .5) * L(14), p.y + math.sin(a + .5) * L(14), L(14), .02, L(14), L(16), paint('#d8402a'), r=.01, rot=(0, 0, a))
    for i in range(4): ball(p.x + L(30 + i * 10), p.y - L(8) + (i % 2) * L(8), .01, L(9), mat('#8a4fd6', .8), sz=.1)       # purple smudges

def glass_m(): return mat('#8fe3ee', .08, glass=.55, coat=1)

def rover_zero(p):
    body = mat('#d9d2c4', .5, noise=.15)
    box(p.x, p.y, L(22), L(44), L(24), L(16), body, r=.06, rot=(0, 0, .5)); cyl(p.x, p.y, L(36), L(8), L(8), steel())
    for dx in (-1, 1):
        for dy in (-1, 1): cyl(p.x + dx * L(18), p.y + dy * L(14), L(10), L(10), L(8), mat('#1d1816', .8), rot=(math.pi / 2, 0, .5))
    ball(p.x + L(24), p.y - L(8), L(24), .06, mat('#ffe9a8', .3, emit=9))

def song_rock(p):
    for i, (dx, dy, r, h) in enumerate(((0, 0, 40, 1.9), (18, 12, 26, 1.2), (-22, 8, 22, .9))):
        ball(p.x + L(dx), p.y + L(dy), L(r * h * .6), L(r), mat('#8a3a20' if i % 2 else '#a04a28', .95, noise=.9), sz=h, sx=.8 + i * .1)

def green(p):
    m = mat('#5db86a', .85, noise=.5); rnd = random.Random(7)
    ball(p.x, p.y, .004, L(78), mat('#7a9a4a', .95, noise=.8), sz=.02)
    for i in range(34):
        a, d = rnd.random() * 6.28, rnd.random() * L(66); ball(p.x + math.cos(a) * d, p.y + math.sin(a) * d, L(7), L(rnd.uniform(5, 11)), m, sz=.8)

def marker(p):
    cyl(p.x, p.y, L(40), L(3), L(80), mat('#8b8480', .6, .2)); box(p.x, p.y + L(2), L(66), L(30), L(3), L(40), mat('#cfc4b0', .6), r=.01)
    for i in range(5): box(p.x - L(12) + i * L(6), p.y + L(5), L(66), .01, .01, L(22), dark(), r=0)

def shelter(p):
    ball(p.x, p.y, 0, L(56), paint('#e8dccb'), sz=.7); ball(p.x, p.y - L(46), L(10), L(16), dark(), sx=1.1, sz=.8)
    ball(p.x + L(30), p.y + L(40), L(40), .05, mat('#ffd98a', .3, emit=7)); cyl(p.x - L(40), p.y + L(6), L(34), L(3), L(68), steel())


def turbines(p):
    for i, (dx, dy) in enumerate(((-90, 20), (0, -30), (90, 25))):
        x, y = p.x + L(dx), p.y + L(dy); hub = L(110)
        cyl(x, y, hub / 2, L(5), hub, white()); ball(x, y - L(6), hub, L(9), white(), sy=1.3)
        for k in range(3):
            a = k * 2.094 + i
            box(x + math.sin(a) * L(30), y - L(12), hub + math.cos(a) * L(30), L(6), L(2), L(60), white(), r=.01, rot=(0, a, 0))

def mine(p):
    rock = mat('#7a3519', .95, noise=.8)
    ball(p.x, p.y, L(22), L(70), rock, sx=1.4, sy=.9, sz=.6); ball(p.x, p.y - L(44), L(12), L(20), dark(), sx=1.3, sz=.9)
    wood = mat('#6b4a2e', .8, noise=.4)
    for dx in (-1, 1): box(p.x + dx * L(24), p.y - L(52), L(20), L(5), L(5), L(40), wood, r=.01)
    box(p.x, p.y - L(52), L(40), L(60), L(5), L(5), wood, r=.01)
    for i in range(6): box(p.x, p.y - L(62) - i * L(13), .02, L(34), L(3), L(2), mat('#555555', .5, .8), r=0)
    box(p.x + L(8), p.y - L(92), L(8), L(22), L(16), L(12), mat('#8a6a40', .5, .5), r=.02)

def lake(p):
    cyl(p.x, p.y, .015, L(130), .03, mat('#cfeeff', .06, coat=1, noise=.1), r=0)
    ring(p.x, p.y, .02, L(130), L(7), mat('#e9e2d6', .8), rot=(0, 0, 0))
    for a in (.4, 2.2, 4.0): tube([(p.x + math.cos(a) * L(110), p.y + math.sin(a) * L(110), .05), (p.x + math.cos(a + 1) * L(30), p.y + math.sin(a + 1) * L(30), .05)], .01, mat('#9fd3ee', .1))

def arch(p):
    rock = mat('#9a4222', .95, noise=.8)
    for dx in (-1, 1): box(p.x + dx * L(50), p.y, L(42), L(40), L(36), L(84), rock, r=.3)
    box(p.x, p.y, L(94), L(150), L(40), L(26), rock, r=.3)

def balloon(p):
    ball(p.x, p.y, L(130), L(46), white(), sz=1.25); tube([(p.x, p.y, L(80)), (p.x, p.y, L(24))], .008, dark()); box(p.x, p.y, L(18), L(14), L(14), L(10), mat('#8a6a40', .6), r=.02)
    ring(p.x, p.y, L(130), L(46), L(4), paint('#d8402a'), rot=(math.pi / 2, 0, 0))

def solar(p):
    for i in range(3):
        for j in range(3): box(p.x + (i - 1) * L(44), p.y + (j - 1) * L(36), L(18), L(38), L(24), L(2), mat('#27408b', .3, .6), r=.01, rot=(-.5, 0, 0))
    box(p.x + L(75), p.y, L(10), L(16), L(16), L(14), white(), r=.04)

def mast(p):
    cyl(p.x, p.y, L(60), L(3), L(120), steel())
    for z in (50, 85): box(p.x, p.y, L(z), L(36 - z / 5), L(2), L(2), steel(), r=0)
    ball(p.x, p.y, L(124), L(5), mat('#ff3b2f', .3, emit=8))
    for a in (0, 2.1, 4.2): tube([(p.x, p.y, L(100)), (p.x + math.cos(a) * L(50), p.y + math.sin(a) * L(50), .02)], .005, dark())

def glove(p):
    cyl(p.x, p.y, L(30), L(2), L(60), mat('#8b8480', .6)); ball(p.x, p.y, L(66), L(14), paint('#e8963a'), sx=1.1, sz=1.2)
    for dx in (-8, 0, 8): ball(p.x + L(dx), p.y, L(78), L(5), paint('#e8963a'), sz=1.5)
    box(p.x + L(16), p.y, L(54), L(28), L(1), L(16), paint('#d8402a'), r=0)

def dig(p):
    box(p.x, p.y, -.02, L(110), L(60), L(8), mat('#2a1008', .95), r=0)
    cone(p.x + L(70), p.y - L(20), L(26), L(26), .01, L(52), white())
    for i in range(5): tube([(p.x - L(40) + i * L(18), p.y, .05), (p.x - L(34) + i * L(18), p.y + L(4), .08)], .012, mat('#efe6d0', .6))
    for dx in (-60, 60):
        for dy in (-40, 40): cyl(p.x + L(dx), p.y + L(dy), L(8), L(2), L(16), mat('#d8402a', .5))

def lighthouse(p):
    cone(p.x, p.y, L(48), L(18), L(10), L(96), white())
    for z in (30, 62): ring(p.x, p.y, L(z), L(14.5 - z / 20), L(4), paint('#d8402a'), rot=(0, 0, 0))
    cyl(p.x, p.y, L(100), L(14), L(10), glass_m()); ball(p.x, p.y, L(100), L(7), mat('#fff2b0', .2, emit=14)); cone(p.x, p.y, L(112), L(16), .01, L(14), paint('#d8402a'))

def ruin(p):
    ball(p.x, p.y, 0, L(70), glass_m(), sz=.55)
    for i in range(7): ring(p.x, p.y, 0, L(70), L(2.2), steel(), rot=(math.pi / 2, 0, i * .45))
    ball(p.x + L(30), p.y - L(52), L(8), L(24), mat('#8a3a20', .95, noise=.9), sz=.5)

def slab(p):
    box(p.x, p.y, L(70), L(34), L(10), L(140), mat('#0a0a0e', .08, coat=1), r=.01)
    ball(p.x, p.y - L(8), L(70), .04, mat('#ffd98a', .2, emit=6))
    for a in range(5): ball(p.x + math.cos(a * 1.3) * L(40), p.y + math.sin(a * 1.3) * L(40), L(5), L(8), mat('#6a2c17', .9), sz=.6)

def geyser(p):
    ball(p.x, p.y, L(10), L(44), mat('#dfeaf2', .3), sz=.4, sx=1.2)
    for i in range(6): ball(p.x + math.sin(i) * L(6), p.y, L(30 + i * 22), L(14 + i * 5), mat('#ffffff', .9, emit=.6), sz=1.0)

def observatory(p):
    for i in range(6):
        a = i * 1.05; box(p.x + math.cos(a) * L(54), p.y + math.sin(a) * L(54), L(26), L(10), L(10), L(52 - (i % 3) * 14), mat('#d8d0c4', .6, noise=.3), r=.03)
    ball(p.x, p.y, L(6), L(46), white(), sz=.45, rot=(.3, 0, 0))
    box(p.x + L(10), p.y - L(30), L(16), L(44), L(5), L(2), steel(), r=0, rot=(0, 0, .5))

def probe(p):
    ball(p.x, p.y, L(14), L(18), mat('#d4a62a', .3, .8)); ball(p.x + L(20), p.y - L(8), L(26), L(26), white(), sz=.25, rot=(0, .6, 0))
    ball(p.x - L(90), p.y + L(14), .004, L(110), mat('#2a1008', .95), sy=.22, sz=.02)
    for dx in (-1, 1): box(p.x + dx * L(30), p.y, L(10), L(34), L(2), L(14), mat('#27408b', .3, .6), r=.01, rot=(0, 0, dx * .4))

def tower(p):
    for a in (0, 2.1, 4.2): tube([(p.x + math.cos(a) * L(16), p.y + math.sin(a) * L(16), .02), (p.x, p.y, L(120))], .012, steel())
    for z in (30, 60, 90):
        for a in (0, 2.1, 4.2): tube([(p.x + math.cos(a) * L(16 - z / 8), p.y + math.sin(a) * L(16 - z / 8), L(z)), (p.x + math.cos(a + 2.1) * L(16 - z / 8), p.y + math.sin(a + 2.1) * L(16 - z / 8), L(z))], .008, steel())
    ball(p.x, p.y, L(124), L(7), mat('#46ff8a', .2, emit=10))

def glowcrater(p):
    ring(p.x, p.y, 0, L(95), L(14), mat('#d8742e', .95, noise=.8), rot=(0, 0, 0)).scale = (1, 1, .3)
    cyl(p.x, p.y, .006, L(82), .01, mat('#ff7a2a', .5, emit=2.6), r=0)
    ball(p.x, p.y, L(6), L(24), mat('#3a1a10', .6), sz=.5)

def garden(p):
    rnd = random.Random(3)
    for i in range(4):
        for j in range(3): ball(p.x + (i - 1.5) * L(30), p.y + (j - 1) * L(28), L(8), L(10), mat('#52c46e' if (i + j) % 2 else '#3fa85a', .6), sz=.8)
    for dx in range(-3, 4): box(p.x + dx * L(18), p.y + L(52), L(8), L(3), L(3), L(16), mat('#e9e5de', .6), r=.01)
    for dx in range(-3, 4): box(p.x + dx * L(18), p.y - L(52), L(8), L(3), L(3), L(16), mat('#e9e5de', .6), r=.01)

import world_poi as wp
lander, tiny_ship, song_rock, turbines, lake, arch, cave, rover_zero, lighthouse, dig, dish, slab, green, observatory, shelter = (
    wp.lander, wp.tiny_ship, wp.song_rock, wp.turbines, wp.lake, wp.arch, wp.cave, wp.rover_zero, wp.lighthouse, wp.dig, wp.dish, wp.slab, wp.green, wp.observatory, wp.shelter)

# x, y in the 6400 x 4000 world. The station is in the middle, so nothing is placed within about 800 of (3200, 2000).
POIS = [(700, 640, lander), (5500, 700, cave), (5600, 3200, dish), (800, 3200, tiny_ship), (3100, 260, rover_zero), (3400, 3700, song_rock),
        (4600, 420, green), (1800, 300, marker), (6050, 1300, shelter),
        (1500, 1500, turbines), (4800, 1100, mine), (1300, 2400, lake), (2000, 3300, arch), (4300, 3300, balloon), (4900, 2400, solar), (2400, 800, mast),
        (1700, 3800, glove), (6000, 2000, dig), (400, 2000, lighthouse), (5900, 2800, ruin), (3900, 3800, slab),
        (2200, 2650, geyser), (1100, 900, observatory), (5100, 1700, probe), (2000, 1900, tower), (4100, 2950, glowcrater), (700, 2800, garden)]

def land():
    """Boulders everywhere, craters, and mesas thickening toward the edges."""
    rnd = random.Random(11); K0 = st.L
    stones = [mat('#7e2e18', .9, noise=.7), mat('#9a4222', .9, noise=.7), mat('#6a2a16', .9, noise=.7)]
    near = lambda x, y, r: any(abs(x - px) < r and abs(y - py) < r for px, py, *_ in POIS + wp.SIGHTS)
    for i in range(1500):
        wx, wy = rnd.uniform(0, WW), rnd.uniform(0, WH)
        if 2400 < wx < 4000 and 1450 < wy < 2550 or near(wx, wy, 130): continue
        p = P2(wx, wy); size = K0(rnd.choice((6, 8, 11, 16, 26)))
        box(p.x, p.y, size * .4, size * rnd.uniform(1, 1.7), size, size * .8, stones[i % 3], r=size * .3, rot=(rnd.random() * .4, rnd.random() * .4, rnd.random() * 6))
    for i in range(110):
        wx, wy = rnd.uniform(0, WW), rnd.uniform(0, WH)
        if 2300 < wx < 4100 and 1300 < wy < 2700 or near(wx, wy, 200): continue
        p = P2(wx, wy); r = K0(rnd.uniform(40, 110)); ring(p.x, p.y, 0, r, r * .17, mat('#e08a44', .95, noise=.8), rot=(0, 0, 0)).scale = (1, 1, .28); ball(p.x, p.y, -r * .02, r * .92, mat('#b4582c', .95, noise=.9), sz=.05)
    for i in range(90):                                         # mesas, thicker near the rim
        wx, wy = rnd.uniform(0, WW), rnd.uniform(0, WH)
        rim = min(wx, WW - wx, wy, WH - wy)
        if rim > 700 and rnd.random() < .8 or 2000 < wx < 4400 and 1100 < wy < 2900 or near(wx, wy, 260): continue
        p = P2(wx, wy); w = K0(rnd.uniform(260, 600)); h = rnd.uniform(.8, 1.7)
        for k in range(3): box(p.x, p.y, h * .5 + k * .6, w * (1 - k * .22), w * .8 * (1 - k * .22), h * .5 + k * 1.1, mat('#a0481f' if k % 2 else '#8a3b1e', .95, noise=.6), r=.25, rot=(0, 0, rnd.random() * 3))


def better_ground():
    """The plain is not one colour: rust and ochre fields, pale dust drifts, dark basalt sand, wind ripples, all laid out in world units so the scale is the map's."""
    g = bpy.data.objects['ground']; m = bpy.data.materials.new('mars-world'); m.use_nodes = True
    nt = m.node_tree; nodes, links = nt.nodes, nt.links; p = nodes['Principled BSDF']; p.inputs['Roughness'].default_value = .96
    pos = nodes.new('ShaderNodeNewGeometry')
    def noise(scale, detail=8, rough=.6, dist=0.0):
        n = nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        links.new(pos.outputs['Position'], n.inputs['Vector']); return n
    def ramp(src, stops):
        r = nodes.new('ShaderNodeValToRGB')
        for i, (at, col) in enumerate(stops):
            e = r.color_ramp.elements[i] if i < 2 else r.color_ramp.elements.new(at); e.position = at; e.color = (*s.rgb(col), 1)
        links.new(src.outputs['Fac'], r.inputs['Fac']); return r
    big, mid, fine = noise(.07, 6, .55, .3), noise(.32, 8, .6), noise(6, 8, .6)
    base = ramp(big, [(.28, '#9a3f1d'), (.46, '#c36a30'), (.62, '#dd9249'), (.78, '#ecb978')])
    # pale dust drifts and dark basalt sand, each a threshold of its own slow noise
    dust, dark_ = noise(.11, 5, .5, .35), noise(.085, 5, .5, .22)
    dust_m = ramp(dust, [(.58, '#000000'), (.8, '#b0b0b0')]); dark_m = ramp(dark_, [(.62, '#000000'), (.8, '#9a9a9a')])
    mix1 = nodes.new('ShaderNodeMix'); mix1.data_type = 'RGBA'; mix1.inputs['B'].default_value = (*s.rgb('#e9c08a'), 1)
    links.new(dust_m.outputs['Color'], mix1.inputs['Factor']); links.new(base.outputs['Color'], mix1.inputs['A'])
    mix2 = nodes.new('ShaderNodeMix'); mix2.data_type = 'RGBA'; mix2.inputs['B'].default_value = (*s.rgb('#693522'), 1)
    links.new(dark_m.outputs['Color'], mix2.inputs['Factor']); links.new(mix1.outputs['Result'], mix2.inputs['A'])
    # fine speckle, so it reads as sand and not as paint
    sp = ramp(fine, [(.4, '#d9d9d9'), (.65, '#ffffff')]); mulv = nodes.new('ShaderNodeMix'); mulv.data_type = 'RGBA'; mulv.blend_type = 'MULTIPLY'; mulv.inputs['Factor'].default_value = .55
    links.new(mix2.outputs['Result'], mulv.inputs['A']); links.new(sp.outputs['Color'], mulv.inputs['B']); links.new(mulv.outputs['Result'], p.inputs['Base Color'])
    # wind ripples: a wave pattern pushed about by noise, used as bump only
    wv = nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 3.2; wv.inputs['Distortion'].default_value = 5; wv.inputs['Detail'].default_value = 2; wv.inputs['Detail Scale'].default_value = 3
    links.new(pos.outputs['Position'], wv.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .45; bump.inputs['Distance'].default_value = .05
    mixh = nodes.new('ShaderNodeMath'); mixh.operation = 'ADD'; links.new(wv.outputs['Fac'], mixh.inputs[0]); links.new(fine.outputs['Fac'], mixh.inputs[1])
    links.new(mixh.outputs['Value'], bump.inputs['Height']); links.new(bump.outputs['Normal'], p.inputs['Normal'])
    g.data.materials.clear(); g.data.materials.append(m)

def tracks():
    """Rover tracks: every place is joined to the bay by a pair of faint wheel lines (a minimum spanning tree, so the paths branch like a road network), plus a scuffed pad where each one sits."""
    import station as st
    HOME = (st.STATION_X + 790, st.STATION_Y + 470) if hasattr(st, 'STATION_X') else (3490, 2160)
    pts = [HOME] + [(x, y) for x, y, *_ in POIS]
    rnd = random.Random(5); m = mat('#5a2814', .98, noise=.6); inn = {0}; edges = []
    while len(inn) < len(pts):
        best = min(((i, j) for i in inn for j in range(len(pts)) if j not in inn), key=lambda e: math.hypot(pts[e[0]][0] - pts[e[1]][0], pts[e[0]][1] - pts[e[1]][1]))
        edges.append(best); inn.add(best[1])
    for i, j in edges:
        (x1, y1), (x2, y2) = pts[i], pts[j]; d = math.hypot(x2 - x1, y2 - y1); nx, ny = -(y2 - y1) / d, (x2 - x1) / d; ph = rnd.random() * 6; amp = d * .06
        for side in (-1, 1):
            line = []
            for k in range(0, 21):
                t = k / 20; w = math.sin(t * math.pi) * math.sin(t * 5 + ph) * amp + side * 9
                q = P2(x1 + (x2 - x1) * t + nx * w, y1 + (y2 - y1) * t + ny * w); line.append((q.x, q.y, .08))
            o = tube(line, .018, m); o.scale = (1, 1, .12)
    for x, y, *_ in POIS: ball(P2(x, y).x, P2(x, y).y, 0, L(40), mat('#a24c26', .97, noise=.9), sz=.02)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--width': '6400', '--samples': '24', '--out': os.path.join(HERE, '..', 'img')}
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
    out = os.path.abspath(opts['--out']); width = int(opts['--width']); samples = int(opts['--samples'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = st.W, st.H
    st.studio(); cam = st.camera(); st.ground(); st.extras(); st.codebase()
    for key, (slug, build) in st.AREAS.items(): build()
    # the station is built under the perspective camera it was designed for; the map itself is drawn square-on from the same angle
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = SCALE; cam.data.clip_end = 2000; cam.data.sensor_fit = 'HORIZONTAL'
    bpy.context.view_layer.update()
    bpy.data.objects['ground'].scale = (9, 9, 1)
    better_ground()
    land()
    tracks()
    for wx, wy, make in POIS: make(P2(wx, wy))
    for wx, wy, make, _ in wp.SIGHTS:
        before = set(bpy.data.objects); pt = P2(wx, wy); make(pt)
        e = bpy.data.objects.new('sight', None); bpy.context.collection.objects.link(e); e.location = (pt.x, pt.y, 0); bpy.context.view_layer.update()
        inv = e.matrix_world.inverted()
        for o in set(bpy.data.objects) - before - {e}:
            if o.parent is None: o.parent = e; o.matrix_parent_inverse = inv
        e.scale = (2.1, 2.1, 2.1)
    bpy.context.view_layer.update()
    st.setup(samples, width)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * WH / WW)
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88
    sc.render.filepath = os.path.join(out, 'world.jpg')
    bpy.ops.render.render(write_still=True)
    print('DONE world', flush=True)

if __name__ == '__main__': main()
