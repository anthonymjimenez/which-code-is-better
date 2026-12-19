# The station home screen's backdrops: the same compound as the opening, seen from the front in four moods.
#   blender -b -P render/home.py -- [--scale 100] [--samples 64] [--out img] [--only dawn,day,dusk,storm]
import bpy, math, os, random, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
import mars as m
from scenes import ball, mat

# horizon, then stops up the sky, the sun's colour and strength, and how thick the dust is
MOODS = {
    'dawn':  dict(sky=[(0, '#ffc890'), (.04, '#f29a66'), (.11, '#b85d44'), (.22, '#5e2a3c'), (.38, '#261330'), (.62, '#0d0716')], sun=('#ffc88e', 3.8, (66, 58)), stars=True, dust=0, glow=1),
    'day':   dict(sky=[(0, '#f4c79c'), (.06, '#e9ad84'), (.2, '#d79a78'), (.45, '#b9806a'), (.7, '#8f6a70')], sun=('#fff0dd', 6.5, (48, 40)), stars=False, dust=.0016, glow=.5),
    'dusk':  dict(sky=[(0, '#5d86c9'), (.03, '#7d6fb0'), (.1, '#58407d'), (.24, '#2a1f4c'), (.45, '#120d28'), (.7, '#07050f')], sun=('#9bb8ff', 1.4, (84, 62)), stars=True, dust=.0008, glow=2.4),
    'storm': dict(sky=[(0, '#b46a3c'), (.2, '#a35c34'), (.5, '#8a4c2c'), (.8, '#6e3a22')], sun=('#e89a5e', 1.6, (60, 50)), stars=False, dust=.021, glow=1.6),
}

def sky(mood):
    w = bpy.data.worlds.new('w'); w.use_nodes = True; bpy.context.scene.world = w
    nt = w.node_tree; bg = nt.nodes['Background']
    coord = nt.nodes.new('ShaderNodeTexCoord'); split = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Generated'], split.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); stops = mood['sky']
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], (*s.rgb(stops[0][1]), 1)
    el[1].position, el[1].color = stops[-1][0], (*s.rgb(stops[-1][1]), 1)
    for pos, c in stops[1:-1]:
        e = el.new(pos); e.color = (*s.rgb(c), 1)
    nt.links.new(split.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = .95

def dust(density, colour):
    """Airborne dust in a bounded box around the compound. A world-wide volume would swallow the sky."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 60, 25)); o = bpy.context.object; o.scale = (320, 240, 60)
    mt = bpy.data.materials.new('dust'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); vol = nt.nodes.new('ShaderNodeVolumeScatter')
    vol.inputs['Density'].default_value = density; vol.inputs['Color'].default_value = (*s.rgb(colour), 1); vol.inputs['Anisotropy'].default_value = .4
    nt.links.new(vol.outputs['Volume'], out.inputs['Volume']); o.data.materials.append(mt); o.display_type = 'WIRE'

def stars():
    random.seed(11)
    for i in range(520):
        ball(random.uniform(-130, 130), 160, random.uniform(30, 120), random.uniform(.04, .12), mat('#ffffff', .5, emit=random.choice((1, 2, 4))))

def shoot(name, mood, out, scale, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    sky(mood); m.terrain(); m.station()
    if mood['stars']: stars()
    if mood['dust']: dust(mood['dust'], '#d98c55' if mood['dust'] > .01 else '#e8b48a')
    if name in ('dusk', 'storm'):                       # windows and lamps matter more when the light goes
        for x, y, r in ((-3.4, 18, 2.1), (1.6, 20, 2.8), (6.6, 17.5, 1.5)):
            lamp = bpy.data.lights.new('in', 'POINT'); lamp.energy = 900 * mood['glow']; lamp.color = s.rgb('#ffc56b'); lamp.shadow_soft_size = r
            o = bpy.data.objects.new('in', lamp); bpy.context.collection.objects.link(o); o.location = (x, y - r * .5, r * .7)
    colour, energy, (pitch, yaw) = mood['sun']
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = energy; sun.angle = math.radians(2); sun.color = s.rgb(colour)
    o = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(pitch), math.radians(yaw), 0)
    cam = bpy.data.cameras.new('c'); cam.lens = 24; cam.shift_x, cam.shift_y = .05, .03; cam.clip_end = 500
    c = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(c); bpy.context.scene.camera = c
    c.location = (3.2, -8, 2.3); c.rotation_euler = (math.radians(90), 0, 0)

    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.transparent_max_bounces = 32
    sc.cycles.volume_bounces = 2
    sc.render.resolution_x, sc.render.resolution_y = 2400, 700; sc.render.resolution_percentage = scale
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 84
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(out, f'home-{name}.jpg')
    bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--scale': '100', '--samples': '64', '--out': os.path.join(HERE, '..', 'img'), '--only': ','.join(MOODS)}
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
    for name in opts['--only'].split(','):
        shoot(name, MOODS[name], os.path.abspath(opts['--out']), int(opts['--scale']), int(opts['--samples']))

if __name__ == '__main__':
    main()
