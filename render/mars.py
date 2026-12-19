# The scene behind the opening: Mars at dawn, the last ship leaving, and one person left to watch it go.
# Renders a wide picture (screens) and a tall one (phones).
#   blender -b -P render/mars.py -- [--scale 100] [--samples 96] [--out img]
import bpy, math, os, random, sys
from mathutils import Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, cone, tube, mat, steel, dark, paint

def sky():
    w = bpy.data.worlds.new('w'); w.use_nodes = True; bpy.context.scene.world = w
    nt = w.node_tree; bg = nt.nodes['Background']
    coord = nt.nodes.new('ShaderNodeTexCoord'); split = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Generated'], split.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); el = ramp.color_ramp.elements
    el[0].position = 0.0; el[0].color = (*s.rgb('#ffc890'), 1); el[1].position = .62; el[1].color = (*s.rgb('#0d0716'), 1)
    for pos, c in ((.04, '#f29a66'), (.11, '#b85d44'), (.22, '#5e2a3c'), (.38, '#261330')):
        m = ramp.color_ramp.elements.new(pos); m.color = (*s.rgb(c), 1)
    nt.links.new(split.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = .95

def height(x, y):
    """Flat near the station, rolling further out, and a wall of mesas on the horizon."""
    far = min(1.0, max(0.0, (math.hypot(x, y - 17) - 10) / 26))
    h = noise.noise(Vector((x * .09, y * .09, 0))) * 1.6 * far + noise.noise(Vector((x * .5, y * .5, 3))) * .14
    ridge = min(1.0, max(0.0, (y - 66) / 18))
    bumps = noise.noise(Vector((x * .045, y * .03, 7))) * 9 + noise.noise(Vector((x * .19, y * .2, 2))) * 2.4
    return h + ridge * max(0.0, math.floor(bumps * 1.3) / 1.3 + 1.8)

def hazy(colour, noisy=.9):
    """Ground that fades into the air with distance."""
    m = mat(colour, .95, noise=noisy).copy()
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    surface = out.inputs['Surface'].links[0].from_socket
    cam = nt.nodes.new('ShaderNodeCameraData'); far = nt.nodes.new('ShaderNodeMapRange')
    far.inputs['From Min'].default_value = 26; far.inputs['From Max'].default_value = 140; far.inputs['To Max'].default_value = .78
    nt.links.new(cam.outputs['View Distance'], far.inputs['Value'])
    air = nt.nodes.new('ShaderNodeEmission'); air.inputs['Color'].default_value = (*s.rgb('#d5805c'), 1)
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(far.outputs['Result'], mix.inputs['Fac']); nt.links.new(surface, mix.inputs[1]); nt.links.new(air.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m

def glow(colour, strength, alpha):
    """Light you can see through, for exhaust and haze."""
    m = bpy.data.materials.new('glow'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); mix = nt.nodes.new('ShaderNodeMixShader')
    clear = nt.nodes.new('ShaderNodeBsdfTransparent'); light = nt.nodes.new('ShaderNodeEmission')
    light.inputs['Color'].default_value = (*s.rgb(colour), 1); light.inputs['Strength'].default_value = strength
    facing = nt.nodes.new('ShaderNodeLayerWeight'); facing.inputs['Blend'].default_value = .5
    soft = nt.nodes.new('ShaderNodeMath'); soft.operation = 'MULTIPLY_ADD'
    soft.inputs[1].default_value = -alpha; soft.inputs[2].default_value = alpha
    nt.links.new(facing.outputs['Facing'], soft.inputs[0]); nt.links.new(soft.outputs['Value'], mix.inputs['Fac'])
    nt.links.new(clear.outputs['BSDF'], mix.inputs[1]); nt.links.new(light.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m

def terrain():
    nx, ny, x0, x1, y0, y1 = 640, 520, -120, 120, -8, 130
    verts = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    verts = [(x, y, height(x, y)) for x, y in verts]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    mesh = bpy.data.meshes.new('g'); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('g', mesh); bpy.context.collection.objects.link(o); s.smooth(o)
    o.data.materials.append(hazy('#b4582c'))
    random.seed(5)
    stones = [hazy('#8a3a20', .8), hazy('#6e2c1a', .8)]
    for i in range(1100):
        x, y = random.uniform(-40, 40), random.uniform(-3, 52)
        if math.hypot(x, y - 17) < 9 and random.random() < .85: continue
        r = random.choice((.05, .08, .12, .2, .42 if random.random() < .25 else .09))
        ball(x, y, height(x, y) + r * .2, r, stones[i % 2], sx=random.uniform(1, 1.6), sz=random.uniform(.5, .8))

def station():
    shell, rim, lit = mat('#efe6da', .35, coat=.4), mat('#8f8076', .5, .2), mat('#ffd98a', .3, emit=6)
    def dome(x, y, r, skin):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, height(x, y)), segments=64, ring_count=32)
        o = bpy.context.object; s.smooth(o); s.add(o, skin)
        ring(x, y, height(x, y) + .12, r * 1.02, .09, rim, rot=(0, 0, 0))
        for i in range(9):
            a = math.radians(214 + i * 14)
            ball(x + math.cos(a) * r * .95, y + math.sin(a) * r * .95, height(x, y) + r * .26, r * .06, lit, sy=.6)
        lamp = bpy.data.lights.new('spill', 'AREA'); lamp.energy = 22 * r; lamp.size = r; lamp.color = s.rgb('#ffc56b')
        o = bpy.data.objects.new('spill', lamp); bpy.context.collection.objects.link(o)
        o.location = (x, y - r - .4, r * .5); o.rotation_euler = (math.radians(55), 0, 0)
    dome(-3.4, 18, 2.1, shell); dome(1.6, 20, 2.8, mat('#9fdfe6', .25, coat=.6)); dome(6.6, 17.5, 1.5, mat('#f0c987', .35, coat=.4))
    for a, b in (((-3.4, 18), (1.6, 20)), ((1.6, 20), (6.6, 17.5)), ((6.6, 17.5), (11, 20))):
        tube([(a[0], a[1], .45), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .45), (b[0], b[1], .45)], .3, rim)
    for x, h in ((11, 2.8), (12.3, 2.1)):
        cyl(x, 20, h / 2, .6, h, shell, r=.3); ring(x, 20, h * .6, .61, .06, rim, rot=(0, 0, 0))
    cyl(-6.4, 19, 2.6, .07, 5.2, steel()); ball(-6.4, 19, 5.3, .16, mat('#ff5a3d', .2, emit=10))
    ring(-6.4, 18.9, 4.4, .42, .04, steel(), rot=(math.radians(72), 0, 0))
    for i in range(6):
        x, y = -11.5 + i * 1.2, 16 - (i % 2) * .3
        cyl(x, y, .25, .05, .5, steel()); box(x, y, .62, 1.02, .8, .06, mat('#24508f', .15, .7, coat=1), r=.01, rot=(.45, 0, 0))

def astronaut(x, y, k):
    """Seen from behind, helmet tipped up, watching."""
    z = height(x, y)
    suit, trim, pack = mat('#f1ebe2', .55), mat('#ff7a3d', .5), mat('#b9aea2', .5, .2)
    visor = mat('#c98a3a', .08, .9, coat=1)
    ball(x, y - .1, z + .02, .75 * k, mat('#7d321c', .95, noise=.8), sz=.22)
    for side in (-1, 1):
        cyl(x + side * .17 * k, y, z + .34 * k, .14 * k, .62 * k, suit, r=.06 * k)
        box(x + side * .17 * k, y + .05, z + .08 * k, .28 * k, .38 * k, .16 * k, pack, r=.05 * k)
        tube([(x + side * .34 * k, y, z + 1.25 * k), (x + side * .5 * k, y, z + .98 * k), (x + side * .52 * k, y + .04, z + .66 * k)], .11 * k, suit)
        ball(x + side * .52 * k, y + .04, z + .62 * k, .12 * k, trim)
    box(x, y, z + .98 * k, .62 * k, .44 * k, .76 * k, suit, r=.2 * k)
    box(x, y - .3 * k, z + 1.04 * k, .5 * k, .26 * k, .66 * k, pack, r=.08 * k)
    box(x, y - .45 * k, z + 1.18 * k, .34 * k, .05 * k, .09 * k, trim, r=.02 * k)
    ball(x, y, z + 1.58 * k, .32 * k, suit)
    ball(x + .02 * k, y + .14 * k, z + 1.62 * k, .24 * k, visor)
    ring(x, y, z + 1.34 * k, .23 * k, .045 * k, trim, rot=(0, 0, 0))

def departure(start, end, bend):
    """The last ship out, and what it leaves across the sky."""
    a, b = Vector(start), Vector(end); mid = (a + b) / 2 + Vector((bend, 0, 0))
    at = lambda t: a * (1 - t) ** 2 + mid * 2 * t * (1 - t) + b * t ** 2
    random.seed(23)
    trail, core = glow('#ffd2ae', 1.05, .34), glow('#ffe9d0', 2.2, .6)
    for i in range(230):
        t = i / 229
        p = at(t) + Vector((random.uniform(-1, 1), 0, random.uniform(-1, 1))) * (.9 * (1 - t) ** 2)
        ball(p.x, p.y, p.z, .28 + 1.5 * (1 - t) ** 1.6, trail)
        if t > .8: ball(at(t).x, at(t).y - .5, at(t).z, .15 + (t - .8) * 1.6, core)
    heading = (at(1) - at(.97)).normalized()
    hull = mat('#f4eee4', .3, .2, coat=.6)
    def part(offset, r, m):
        p = b + heading * offset; ball(p.x, p.y - 1, p.z, r, m)
    for i in range(12): part(.6 + i * .3, .75 * (1 - (i / 13) ** 3), hull)
    part(.35, .9, mat('#fff1c2', .3, emit=14)); part(.1, 1.9, glow('#ffb45e', 3, .45))

def sky_things(earth, sun_at):
    ex, ez = earth
    ball(ex, 140, ez, 1.15, mat('#8fd0ff', .5, emit=2.6)); ball(ex + 2.6, 140, ez + 1.7, .3, mat('#e8e4da', .6, emit=2))
    ball(ex, 141, ez, 2.3, glow('#5aa8ff', 1, .25))
    sx, sz = sun_at
    ball(sx, 150, sz, 2.0, mat('#fff3df', .4, emit=12)); ball(sx, 151, sz, 6.5, glow('#ffd9ae', 1.3, .4))
    random.seed(11)
    for i in range(620):
        ball(random.uniform(-130, 130), 160, random.uniform(30, 120), random.uniform(.04, .13), mat('#ffffff', .5, emit=random.choice((1, 2, 4))))

# Each picture frames the same world: where the camera sits, where the person stands, and where things hang in the sky.
SHOTS = {
    'wide': dict(size=(2560, 1440), lens=30, shift=(.14, .02), cam=(0, -7, 3.6), who=(-2.9, 8, 1.3),
                 ship=((3, 118, 6), (20, 100, 27), -13), earth=(37, 47), sun=(58, 11)),
    'tall': dict(size=(1290, 2200), lens=31, shift=(0, -.215), cam=(.6, -7, 3.6), who=(-2.3, 9.5, 1.25),
                 ship=((-12, 118, 6), (7, 100, 24), -9), earth=(22, 32), sun=(19, 9)),
}

def shoot(name, shot, out, scale, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    sky(); terrain(); station(); astronaut(*shot['who']); departure(*shot['ship']); sky_things(shot['earth'], shot['sun'])
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.8; sun.angle = math.radians(2); sun.color = s.rgb('#ffc88e')
    o = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(66), math.radians(58), 0)
    cam = bpy.data.cameras.new('c'); cam.lens = shot['lens']; cam.shift_x, cam.shift_y = shot['shift']; cam.clip_end = 500
    c = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(c); bpy.context.scene.camera = c
    c.location = shot['cam']; c.rotation_euler = (math.radians(90), 0, 0)

    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.transparent_max_bounces = 64
    sc.render.resolution_x, sc.render.resolution_y = shot['size']; sc.render.resolution_percentage = scale
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 84
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(out, f'mars-{name}.jpg')
    bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--scale': '100', '--samples': '96', '--out': os.path.join(HERE, '..', 'img')}
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
    for name, shot in SHOTS.items():
        shoot(name, shot, os.path.abspath(opts['--out']), int(opts['--scale']), int(opts['--samples']))

if __name__ == '__main__':
    main()
