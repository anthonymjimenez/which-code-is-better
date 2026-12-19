# The rover, from the map's own camera angle, facing each of eight ways. Transparent sprites for the explorable map.
# Heading 0 faces right on screen; each step turns 45 degrees counter-clockwise.
#   blender -b -P render/rover.py -- [--width 256] [--samples 48] [--out img/rover]
import bpy, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, tube, light, mat, paint, dark, white, steel

def rover(turn):
    root = bpy.data.objects.new('rover', None); bpy.context.collection.objects.link(root)
    before = set(bpy.data.objects)
    body = paint('#e9e5de'); trim = paint('#d8402a'); glass = mat('#8fe3ee', .08, glass=.55, coat=1)
    box(0, 0, .62, 1.7, .95, .36, body, r=.14)                                   # chassis
    box(.1, 0, .9, 1.0, .8, .26, trim, r=.1)
    ball(.55, 0, .98, .42, glass, sx=1.0, sy=.9, sz=.8)                          # cab
    box(-.62, 0, 1.0, .5, .8, .05, mat('#27408b', .3, .6), r=.01, rot=(0, -.35, 0))   # solar panel
    for x in (-.62, 0, .62):
        for y in (-1, 1):
            cyl(x, y * .56, .36, .3, .22, mat('#1d1816', .8), rot=(math.pi / 2, 0, 0), r=.05)
            cyl(x, y * .56, .36, .14, .24, steel(), rot=(math.pi / 2, 0, 0), r=.02)
    tube([(-.9, .3, .8), (-.9, .3, 1.5)], .02, steel()); ball(-.9, .3, 1.52, .05, mat('#ff3b2f', .3, emit=8))
    ball(.93, .3, .72, .06, mat('#ffe9a8', .3, emit=10)); ball(.93, -.3, .72, .06, mat('#ffe9a8', .3, emit=10))
    for o in set(bpy.data.objects) - before - {root}:
        o.parent = root
    root.rotation_euler = (0, 0, turn)
    return root

def render(k, out, width, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    s.studio()
    rover(k * math.pi / 4)
    cam = bpy.context.scene.camera; cam.data.dof.use_dof = False
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.4
    cam.location = (0, -23.5, 22.5); cam.rotation_euler = (Vector((0, 0, .5)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 200
    light(-3, -4, 6, '#fff0dc', 300, 2.5)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = width
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.1
    sc.render.filepath = os.path.join(out, f'r{k}.png')
    bpy.ops.render.render(write_still=True)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opts = {'--width': '256', '--samples': '48', '--out': os.path.join(HERE, '..', 'img', 'rover')}
while args:
    a = args.pop(0); opts[a] = args.pop(0)
os.makedirs(opts['--out'], exist_ok=True)
for k in range(8):
    render(k, os.path.abspath(opts['--out']), int(opts['--width']), int(opts['--samples']))
    print('DONE', k, flush=True)
