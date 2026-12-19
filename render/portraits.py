# Head-and-shoulders portraits for the people who arrive in Act 2, in the same soft style as the first five.
#   blender -b -P render/portraits.py -- [--width 256] [--samples 64] [--out img]
import bpy, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, tube, light, mat, paint, chrome, dark, white, FRONT

def backdrop(c):
    box(0, 2.0, 1.2, 12, .2, 10, mat(c, .9, emit=.28), r=0)

def eyes(z, gap, size, y, iris):
    for dx in (-gap, gap):
        ball(dx, y, z, size, mat('#f7f7f5', .15, coat=1), sy=.6)
        ball(dx, y - size * .55, z, size * .58, mat(iris, .1, coat=1), sy=.55)
        ball(dx + size * .2, y - size * .9, z + size * .22, size * .16, mat('#ffffff', .2, emit=3))

def sana():
    skin = mat('#a86b45', .55)
    hair = mat('#241712', .65, noise=.5)
    backdrop('#bfe3c4')
    ball(0, 0, -.12, 1.05, paint('#2f7d4f'), sx=1.12, sy=.72, sz=.78)
    ring(0, 0, .58, .4, .085, white(), rot=(0, 0, 0))
    box(.48, -.72, .2, .3, .06, .1, white(), r=.02); box(.48, -.72, .2, .1, .065, .3, white(), r=.02)
    cyl(0, 0, .68, .26, .3, skin)
    ball(0, 0, 1.45, .74, skin, sx=.94, sy=.9)
    ball(0, .16, 1.62, .8, hair, sx=1.02, sy=.9, sz=.94)
    ball(0, .2, 2.42, .34, hair)
    for dx in (-.56, .56): ball(dx, -.2, 1.75, .26, hair, sz=1.2)
    ball(-.22, -.42, 2.02, .3, hair, sx=1.7, sy=.7, sz=.55)
    eyes(1.45, .25, .13, -.6, '#2a1810')
    for dx in (-.27, .27): tube([(dx - .14, -.68, 1.68), (dx, -.71, 1.72), (dx + .14, -.68, 1.68)], .024, hair)
    ball(0, -.68, 1.25, .1, skin, sy=.9)
    tube([(-.17, -.62, 1.04), (0, -.66, .99), (.17, -.62, 1.04)], .032, mat('#7d3b34', .35))
    for dx in (-.69, .69): ball(dx, -.05, 1.38, .09, mat('#e8b53c', .2, 1.0))

def pim():
    skin = mat('#6fcf8a', .42, coat=.3, noise=.05)
    backdrop('#f6c6a8')
    ball(0, 0, -.05, .8, skin, sx=1.1, sy=.8, sz=1.0)
    ball(0, -.48, -.05, .46, mat('#c8f0c4', .5), sx=1, sy=.5, sz=1.1)
    ball(0, 0, 1.3, .94, skin, sx=1.12, sy=.9, sz=.88)
    eyes(1.4, .37, .27, -.74, '#14101c')
    tube([(-.22, -.84, .96), (0, -.88, .85), (.22, -.84, .96)], .035, dark())
    for dx in (-.56, .56): ball(dx, -.7, 1.03, .1, mat('#ff9d8a', .7), sy=.3, sz=.7)
    glow = mat('#ff8a5c', .3, emit=3.5)
    for dx in (-1, 1):
        tube([(dx * .34, 0, 2.0), (dx * .52, 0, 2.34), (dx * .7, 0, 2.42)], .05, skin)
        ball(dx * .7, 0, 2.42, .14, glow)
    tube([(.55, -.3, .35), (.82, -.6, .42), (.5, -.82, .62)], .13, skin); ball(.5, -.82, .66, .17, skin)


def wick():
    skin = mat('#9b6cf0', .42, coat=.3, noise=.05)
    backdrop('#d9c9f7')
    ball(0, 0, -.1, .7, skin, sx=1.0, sy=.8, sz=.9)
    ball(0, 0, 1.25, 1.0, skin, sx=1.18, sy=.92, sz=.92)
    eyes(1.35, .3, .36, -.82, '#1a0f2e')
    tube([(-.16, -.9, .86), (0, -.95, .8), (.16, -.9, .86)], .03, dark())
    for dx in (-.62, .62): ball(dx, -.74, .98, .11, mat('#ff9dc0', .7), sy=.3, sz=.7)
    glow = mat('#7dff9a', .3, emit=3.5)
    tube([(0, 0, 2.05), (.08, 0, 2.5), (.3, 0, 2.7)], .05, skin); ball(.3, 0, 2.7, .15, glow)
    leaf = paint('#3f9b4a')
    for dx, rot in ((-1.0, -.7), (1.0, .7), (-.35, -.25), (.4, .3)):
        ball(dx, -1.05, -.2, .55, leaf, sx=.45, sy=.2, sz=1.0)

def render(name, build, out, width, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    s.studio(); build()
    cam = bpy.context.scene.camera; cam.location = (0, -8.2, 1.9); cam.data.lens = 88; cam.data.dof.use_dof = False
    cam.rotation_euler = (Vector((0, 0, 1.3)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    light(-2.5, -3, 3.4, '#fff3e0', 120, 1.4)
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
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = -.15
    sc.render.filepath = os.path.join(out, f'crew-{name}.jpg')
    bpy.ops.render.render(write_still=True)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opts = {'--only': '', '--width': '256', '--samples': '64', '--out': os.path.join(HERE, '..', 'img')}
while args:
    a = args.pop(0); opts[a] = args.pop(0)
for name, build in (('sana', sana), ('pim', pim), ('wick', wick)):
    if opts.get('--only') and name != opts['--only']: continue
    render(name, build, os.path.abspath(opts['--out']), int(opts['--width']), int(opts['--samples']))
    print('DONE', name, flush=True)
