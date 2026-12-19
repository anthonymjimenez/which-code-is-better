# The five places on Mars you can drive to and get out at: inside each, in the same soft style as the station rooms.
# Writes img/rooms/<slug>.jpg and js/site-spots.js (centre and size of each thing, in percent of the picture).
#   blender -b -P render/sites.py -- [--only site-cave] [--width 1600] [--samples 64]
import bpy, math, os, sys, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, cone, tube, light, mat, steel, dark, white, paint, FRONT

def shell(wall, floor, ceil=None, w=5.6):
    box(0, 2.9, 2.4, 2 * w + 1, .3, 5.2, mat(wall, .75, noise=.15), r=.02)
    for sx in (-1, 1): box(sx * (w + .15), .3, 2.4, .3, 6.4, 5.2, mat(wall, .75, noise=.15), r=.02)
    box(0, .3, -.15, 2 * w + 1, 6.4, .3, mat(floor, .6, coat=.1, noise=.12), r=.02)
    if ceil: box(0, .3, 5.0, 2 * w + 1, 6.4, .3, mat(ceil, .8, noise=.1), r=.02)

def glowlamp(x, y, z, c, power=30, size=.16):
    ball(x, y, z, size, mat(c, .2, emit=6)); light(x, y - .4, z, c, power, .2)

# Each builder returns {spot key: (x, y, z, width, height)} in Blender units; the size is how big the click area is on screen.
def lander():
    shell('#8f7e72', '#6a5448', '#7a6a5e')
    for x in (-2.6, 0, 2.6): box(x, 2.6, 1.6, 2.0, .3, 1.8, dark(), r=.1)
    for x, c in ((-3.2, '#46ff8a'), (-1.6, '#ffcf3a'), (.2, '#59d6ff')): glowlamp(x, 2.4, 2.4, c, 10, .08)
    box(-2.6, 2.3, 1.2, 1.6, .1, .9, mat('#12261c', .1, coat=1)); box(2.6, 2.3, 1.2, 1.6, .1, .9, mat('#12261c', .1, coat=1), r=.04)
    box(0, 1.6, .4, 1.5, 1.4, .8, paint('#c9c0b0'), r=.2); box(0, 2.0, 1.1, 1.5, .4, 1.2, paint('#c9c0b0'), r=.2)           # seat
    box(4.6, 2.5, 1.1, .1, .5, 1.6, mat('#d4a62a', .3, .8), r=.02)                                                              # the leg, with scratches
    for z in (.7, 1.0, 1.3): box(4.55, 2.2, z, .02, .5, .03, dark(), r=0)
    box(3.0, 1.0, .35, .9, .7, .1, mat('#e8dcc0', .7), r=.03); ball(-4.2, 1.0, .5, .3, paint('#d8402a'), sz=1.2); ball(-4.2, 1.0, .95, .2, white())
    return {'console': (-2.6, 2.2, 1.6, 1.8, 1.2), 'scratch': (4.55, 2.2, 1.0, .9, 1.2), 'log': (3.0, 1.0, .45, 1.1, .6), 'seat': (0, 1.6, .8, 1.7, 1.6), 'toy': (-4.2, 1.0, .75, .7, 1.0)}

def cave():
    shell('#6f8fa6', '#9fb6c4', '#8fb0c6')
    for x, h in ((-4, 2.6), (-2.6, 1.6), (3.2, 2.2), (4.4, 1.4)): cone(x, 2.2, h / 2, .4, .02, h, mat('#bfeaff', .06, glass=.5, coat=1))
    for x, h in ((-3.4, 1.4), (1.2, 1.9), (2.4, 1.1)): cone(x, 1.6, 5 - h / 2, .02, .35, h, mat('#cfeeff', .06, glass=.5, coat=1))
    ball(0, 2.5, 2.1, 1.0, mat('#d9f2ff', .05, glass=.6, coat=1), sx=.9, sy=.2, sz=1.3)                                          # the ice sheet and its hand
    for i, dx in enumerate((-.45, -.22, 0, .22, .45, .7)): box(dx, 2.3, 2.0 + (.2 if i not in (0, 5) else -.1) + abs(dx) * -.1, .09, .05, .5, mat('#8fe3ee', .1, emit=2), r=.03)
    glowlamp(0, 2.2, 2.0, '#8fe3ee', 40, .22)
    for x in (1.4, 1.1, .8): ball(x, .4, .03, .14, mat('#8aa5b8', .4), sy=1.5, sz=.2)
    ball(-1.8, 1.6, 2.0, .06, mat('#bfeaff', .1, emit=3), sz=1.5)
    cyl(3.4, .8, .45, .22, .5, mat('#3a3330', .5, .6)); glowlamp(3.4, .8, .8, '#ffb347', 18, .17)
    return {'handprint': (0, 2.4, 2.1, 1.9, 1.7), 'crystals': (-3.2, 2.2, 1.2, 2.2, 2.4), 'drip': (-1.8, 1.6, 1.8, .7, 1.5), 'footprints': (1.1, .4, .1, 1.5, .5), 'lantern': (3.4, .8, .7, .7, .9)}

def dish():
    shell('#8a8f96', '#5a5f66', '#767b82')
    box(-2.4, 2.6, 1.5, 3.0, .3, 2.0, dark(), r=.1)
    for i in range(18):
        h = .15 + abs(math.sin(i * .9)) * .7; box(-3.5 + i * .13, 2.42, 1.5 - .5 + h / 2, .07, .02, h, mat('#46ff8a', .2, emit=4), r=0)
    box(2.9, 2.55, 2.0, 1.6, .3, 1.3, mat('#2b2f36', .4, .6), r=.1); cyl(2.9, 2.35, 2.0, .45, .1, mat('#111111', .5), rot=FRONT); cyl(2.9, 2.3, 2.0, .3, .06, mat('#555a60', .6), rot=FRONT)
    box(3.6, 1.2, .5, 1.3, .8, 1.0, paint('#4a5a6a'), r=.12)
    box(-.2, 1.5, .8, 1.6, .9, .1, mat('#6b4a2e', .7), r=.03)
    for dx in (-.7, .7): cyl(-.2 + dx, 1.5, .4, .06, .8, steel())
    cyl(.3, 1.5, 1.0, .14, .22, mat('#e9e5de', .4), r=.03)
    box(-4.4, 1.6, 1.3, .1, 1.0, 1.4, mat('#cfc4a8', .7), r=.02); tube([(-4.3, 1.2, 1.6), (-4.3, 1.6, 1.2), (-4.3, 2.0, 1.7)], .018, mat('#c23b3b', .5))
    return {'waves': (-2.4, 2.4, 1.5, 3.0, 1.9), 'speaker': (2.9, 2.3, 2.0, 1.6, 1.4), 'cot': (3.6, 1.2, .8, 1.4, 1.3), 'mug': (.3, 1.5, 1.18, .5, .5), 'map': (-4.3, 1.6, 1.3, .8, 1.5)}

def tiny():
    shell('#9a9ea8', '#4a4f58', '#82868f', 4.6)
    box(0, 2.5, 1.5, 3.8, .35, 1.5, mat('#1c222c', .3, .4), r=.1)
    for i in range(6): box(-1.4 + i * .56, 2.3, 1.2, .35, .1, .3, mat('#ff8a3a' if i % 2 else '#46ff8a', .2, emit=2.5), r=.04)
    ball(0, 2.35, 2.45, 1.5, mat('#05080d', .05, coat=1), sx=1.0, sy=.1, sz=.45); ball(1.1, 2.3, 2.45, .05, mat('#ffffff', .3, emit=8))
    box(2.9, 2.4, 1.6, .9, .1, .7, white(), r=.03); ball(2.9, 2.33, 1.6, .18, paint('#d8402a'), sy=.2)                          # toaster sticker
    box(0, 1.0, .5, 1.5, 1.3, 1.0, paint('#b9bcc2'), r=.2); ball(.1, .8, .95, .35, mat('#8a4fd6', .8), sz=.3, sx=2.0)         # seat, smudge
    for dx, dy in ((-.4, .6), (.6, .2), (.2, 1.4)): ball(dx, dy, 1.02, .14, mat('#8a4fd6', .8), sz=.2)
    ball(-3.3, .9, .35, .38, mat('#a874f0', .85, noise=.2), sz=.85); ball(-3.3, .55, .5, .08, mat('#ffffff', .2, emit=2)); ball(-3.15, .55, .5, .08, mat('#ffffff', .2, emit=2))
    ball(3.5, 1.2, .9, .45, mat('#8fe3ee', .08, glass=.55, coat=1), sx=.3)
    return {'toaster': (2.9, 2.3, 1.6, 1.1, 1.0), 'window': (0, 2.3, 2.45, 3.0, 1.4), 'seat': (0, 1.0, .75, 1.8, 1.5), 'fuzz': (-3.3, .9, .55, 1.0, 1.1), 'panel': (0, 2.3, 1.2, 3.4, .8)}

def shelter():
    shell('#cdbfa8', '#7a6652', '#b8a88e', 5.0)
    for z in (.9, 1.7, 2.5): box(-3.0, 2.5, z, 3.2, .8, .1, mat('#6b4a2e', .7), r=.02)
    for i in range(10): cyl(-4.3 + (i % 5) * .65, 2.4, 1.05 + (i // 5) * .8 + .15, .2, .3 + (i % 3) * .05, paint(['#d8402a', '#e8c23a', '#2f7d4f', '#3a6ea8'][i % 4]), r=.02)
    box(2.2, 2.6, 1.7, 1.3, .08, .9, mat('#f2ead8', .8), r=.01); box(2.2, 2.5, 1.5, 1.1, .02, .04, dark(), r=0)
    cyl(3.4, 1.4, .5, .4, 1.0, mat('#3a3330', .5, .6)); cone(3.4, 1.4, 1.2, .46, .1, .2, mat('#2a2522', .6))
    for i in range(3): ball(3.4 + (i - 1) * .08, 1.4, 1.5 + i * .35, .14 + i * .05, mat('#ffffff', .9, emit=.5), sz=1.0)
    for y in (.4, 1.6): box(-3.6, y, .35, 1.0, 1.0, .5, mat('#7a8f6a', .8), r=.1); box(-3.6, y, .7, .9, .8, .15, white(), r=.06)
    glowlamp(0, 1.6, 3.6, '#ffd98a', 30, .22); tube([(0, 1.6, 5), (0, 1.6, 3.7)], .015, dark())
    ball(.8, .8, .45, .4, paint('#e8963a'), sx=1.2, sz=.7)
    return {'shelves': (-3.0, 2.4, 1.7, 3.4, 2.2), 'note': (2.2, 2.5, 1.7, 1.4, 1.0), 'stove': (3.4, 1.4, 1.1, .9, 1.9), 'bunk': (-3.6, 1.0, .5, 1.4, 1.8), 'lamp': (0, 1.6, 3.6, .8, .8)}

SITES = {'site-lander': lander, 'site-cave': cave, 'site-dish': dish, 'site-ship': tiny, 'site-shelter': shelter}

def render(slug, build, out, width, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    s.studio()
    spots = build()
    sc = bpy.context.scene; cam = sc.camera; cam.data.dof.use_dof = False
    cam.data.lens = 40; cam.location = (0, -10.6, 3.0); cam.rotation_euler = (Vector((0, 0, 2.0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * 9 / 16)
    bpy.context.view_layer.update()
    pos = {}
    for key, (x, y, z, w, h) in spots.items():
        c = world_to_camera_view(sc, cam, Vector((x, y, z)))
        a = world_to_camera_view(sc, cam, Vector((x + w / 2, y, z))); d = world_to_camera_view(sc, cam, Vector((x, y, z + h / 2)))
        pos[key] = [round(min(94, max(6, c.x * 100)), 1), round(min(92, max(8, (1 - c.y) * 100)), 1), round(abs(a.x - c.x) * 200, 1), round(abs(d.y - c.y) * 200, 1)]
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.1
    sc.render.filepath = os.path.join(out, f'{slug}.jpg')
    bpy.ops.render.render(write_still=True)
    return pos

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opts = {'--only': '', '--width': '1600', '--samples': '64', '--out': os.path.join(HERE, '..', 'img', 'rooms')}
while args:
    a = args.pop(0); opts[a] = args.pop(0)
os.makedirs(opts['--out'], exist_ok=True)
path = os.path.join(HERE, 'sites.json')
done = json.load(open(path)) if os.path.exists(path) else {}
for slug, build in SITES.items():
    if opts['--only'] and slug != opts['--only']: continue
    done[slug] = render(slug, build, os.path.abspath(opts['--out']), int(opts['--width']), int(opts['--samples']))
    print('DONE', slug, flush=True)
json.dump(done, open(path, 'w'))
with open(os.path.join(HERE, '..', 'js', 'site-spots.js'), 'w') as f:
    f.write('// Written by render/sites.py: centre x, centre y, width and height of each thing, in percent of its picture.\n')
    f.write('export const SITE_SPOTS = ' + json.dumps(done) + ';\n')
