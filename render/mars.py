# The view outside, shown above the opening: Mars at dawn, with the station on it and Earth a long way off.
#   blender -b -P render/mars.py -- [--width 2400] [--samples 96] [--out img]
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
    el[0].position = 0.0; el[0].color = (*s.rgb('#f6b98a'), 1); el[1].position = .34; el[1].color = (*s.rgb('#3a1d2e'), 1)
    for pos, c in ((.045, '#e98f63'), (.13, '#a9573f')):
        m = ramp.color_ramp.elements.new(pos); m.color = (*s.rgb(c), 1)
    nt.links.new(split.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = .95

def height(x, y):
    """Flat near the station, rolling further out, and a wall of mesas on the horizon."""
    far = min(1.0, max(0.0, (math.hypot(x, y - 14) - 9) / 26))
    h = noise.noise(Vector((x * .09, y * .09, 0))) * 1.5 * far + noise.noise(Vector((x * .5, y * .5, 3))) * .12
    ridge = min(1.0, max(0.0, (y - 62) / 16))
    bumps = noise.noise(Vector((x * .05, y * .03, 7))) * 8 + noise.noise(Vector((x * .21, y * .2, 2))) * 2.2
    return h + ridge * max(0.0, math.floor(bumps * 1.3) / 1.3 + 1.6)

def terrain():
    nx, ny, x0, x1, y0, y1 = 520, 420, -90, 90, -8, 110
    verts = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    verts = [(x, y, height(x, y)) for x, y in verts]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    mesh = bpy.data.meshes.new('g'); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('g', mesh); bpy.context.collection.objects.link(o); s.smooth(o)
    o.data.materials.append(mat('#b4582c', .95, noise=.9))
    random.seed(5)
    stones = [mat('#8a3a20', .95, noise=.8), mat('#6e2c1a', .95, noise=.8)]
    for i in range(520):
        x, y = random.uniform(-34, 34), random.uniform(-4, 44)
        if math.hypot(x, y - 17) < 8 and random.random() < .85: continue
        r = random.choice((.06, .09, .14, .22, .4 if random.random() < .3 else .1))
        ball(x, y, height(x, y) + r * .2, r, stones[i % 2], sx=random.uniform(1, 1.6), sz=random.uniform(.5, .8))

def station():
    shell, rim, lit = mat('#efe6da', .35, coat=.4), mat('#8f8076', .5, .2), mat('#ffd98a', .3, emit=5)
    def dome(x, y, r, skin):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, height(x, y)), segments=64, ring_count=32)
        o = bpy.context.object; s.smooth(o); s.add(o, skin)
        ring(x, y, height(x, y) + .12, r * 1.02, .09, rim, rot=(0, 0, 0))
        for i in range(7):
            a = math.radians(214 + i * 18.6)
            ball(x + math.cos(a) * r * .95, y + math.sin(a) * r * .95, height(x, y) + r * .26, r * .07, lit, sy=.6)
    dome(-3.4, 17, 2.1, shell); dome(1.6, 19, 2.7, mat('#9fdfe6', .25, coat=.6)); dome(6.6, 16.5, 1.5, mat('#f0c987', .35, coat=.4))
    for a, b in (((-3.4, 17), (1.6, 19)), ((1.6, 19), (6.6, 16.5)), ((6.6, 16.5), (11, 19))):
        tube([(a[0], a[1], .45), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .45), (b[0], b[1], .45)], .3, rim)
    for x, h in ((11, 2.6), (12.3, 2.0)):
        cyl(x, 19, h / 2, .6, h, shell, r=.3); ring(x, 19, h * .6, .61, .06, rim, rot=(0, 0, 0))
    cyl(-7.4, 18, 2.2, .07, 4.4, steel()); ball(-7.4, 18, 4.5, .16, mat('#ff5a3d', .2, emit=8))
    for i in range(5):
        x, y = -10.5 + i * 1.25, 14.5 - (i % 2) * .3
        cyl(x, y, .25, .05, .5, steel()); box(x, y, .6, 1.05, .8, .06, mat('#24508f', .15, .7, coat=1), r=.01, rot=(.45, 0, 0))

def sky_things():
    ball(-24, 120, 17, .75, mat('#8fd0ff', .4, emit=5))          # Earth
    ball(-22.3, 120, 18.1, .2, mat('#e8e4da', .6, emit=3))
    ball(34, 130, 15, 2.2, mat('#fff3df', .4, emit=9))           # a small, far sun
    random.seed(11)
    for i in range(160):
        ball(random.uniform(-85, 85), 125, random.uniform(24, 46), random.uniform(.03, .11), mat('#ffffff', .5, emit=2.5))

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--width': '2400', '--samples': '96', '--out': os.path.join(HERE, '..', 'img')}
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
    out = os.path.abspath(opts['--out']); width = int(opts['--width'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    sky(); terrain(); station(); sky_things()
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.6; sun.angle = math.radians(2); sun.color = s.rgb('#ffd2a0')
    o = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(62), math.radians(52), 0)
    cam = bpy.data.cameras.new('c'); cam.lens = 38; cam.shift_y = -.028
    c = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(c); bpy.context.scene.camera = c
    c.location = (0, -7, 3.4); c.rotation_euler = (math.radians(89), 0, 0)

    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = int(opts['--samples']); sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = width, width // 3
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 86
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(out, 'mars-view.jpg')
    bpy.ops.render.render(write_still=True)
    print('DONE mars', flush=True)

main()
