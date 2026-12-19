# Full-length crew, in the same soft clay style as their portraits, as transparent sprites for the rooms and the map.
# Two poses each: idle and walk (the page flips them to face the way they are going).  Feet sit 88% down the picture.
#   blender -b -P render/crew.py -- [--only jo] [--width 320] [--samples 48] [--out img/crew]
import bpy, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, tube, light, mat, paint, dark, white

def eyes(z, gap, size, y, iris='#2a1810'):
    for dx in (-gap, gap):
        ball(dx, y, z, size, mat('#f7f7f5', .15, coat=1), sy=.6)
        ball(dx, y - size * .55, z, size * .58, mat(iris, .1, coat=1), sy=.55)
        ball(dx + size * .2, y - size * .9, z + size * .22, size * .16, mat('#ffffff', .2, emit=3))

def limbs(pose, suit, skin, boot='#2b2220', legs=True, hip=.62):
    swing = .42 if pose == 'walk' else 0
    for side in (-1, 1):
        a = swing * side
        if legs:
            cyl(side * .17, -math.sin(a) * .0, hip * .5 - .04, .115, hip, paint(suit), rot=(a, 0, 0))
            ball(side * .17, -math.sin(a) * .3 - .08, .1, .17, mat(boot, .5), sy=1.5, sz=.7)
        # arms swing the other way
        sh = Vector((side * .52, 0, 1.05)); hand = Vector((side * (.62 if pose == 'idle' else .55), swing * -side * .6, .6 if pose == 'idle' else .68))
        tube([tuple(sh), tuple((sh + hand) / 2 + Vector((side * .06, 0, 0))), tuple(hand)], .095, paint(suit))
        ball(hand.x, hand.y, hand.z - .04, .105, mat(skin, .55))

def person(c, pose):
    skin = mat(c['skin'], .55); hair = mat(c['hair'], .65, noise=.5)
    limbs(pose, c['suit'], c['skin'])
    ball(0, 0, .98, .62, paint(c['suit']), sx=1.0, sy=.78, sz=.78)                  # torso
    ring(0, 0, 1.52, .34, .075, white(), rot=(0, 0, 0))                                # collar
    box(.26, -.46, .95, .2, .05, .14, mat('#ffd23a', .4), r=.02)                       # badge
    cyl(0, 0, 1.58, .22, .24, skin)
    ball(0, 0, 2.05, .66, skin, sx=.94, sy=.9)                                         # head
    st = c['style']
    if st == 'short':
        ball(0, .12, 2.2, .7, hair, sx=1.0, sy=.88, sz=.7); ball(0, 0, 2.05, .1, skin)
        for dx in (-.64, .64): ball(dx, -.02, 2.05, .09, mat('#cfd3d8', .3, .8))
    elif st == 'goggles':
        ball(0, .12, 2.3, .62, hair, sx=1.0, sy=.85, sz=.6)
        for dx in (-.25, .25): ring(dx, -.5, 2.45, .15, .04, dark(), rot=(math.pi / 2, 0, 0)); ball(dx, -.5, 2.45, .13, mat('#8fe3ee', .06, glass=.6, coat=1), sy=.3)
        ball(0, -.55, 1.82, .38, hair, sx=1.1, sy=.5, sz=.55)                          # beard
    elif st == 'bob':
        ball(0, .14, 2.2, .72, hair, sx=1.05, sy=.95, sz=.82)
        for dx in (-.62, .62): ball(dx, .0, 1.85, .22, hair, sz=1.3)
        box(-.36, -.48, 2.4, .26, .05, .1, mat('#ffd23a', .4), r=.02)
        for dx in (-.28, .28): ball(dx, -.55, 1.78, .05, mat('#c97a6a', .8), sz=.5)   # freckles
    elif st == 'long':
        ball(0, .14, 2.22, .74, hair, sx=1.06, sy=.95, sz=.8)
        for dx in (-.66, .66): ball(dx, .1, 1.75, .26, hair, sz=2.0)
        ball(-.2, -.45, 2.45, .5, hair, sx=1.6, sy=.5, sz=.45)
        tube([(.5, -.2, 1.9), (.42, -.55, 1.65), (.2, -.62, 1.5)], .025, dark()); ball(.2, -.62, 1.5, .07, dark())    # headset
    elif st == 'bun':
        ball(0, .12, 2.2, .7, hair, sx=1.0, sy=.9, sz=.7); ball(0, .2, 2.78, .3, hair)
        for dx in (-.63, .63): ball(dx, -.1, 1.98, .06, mat('#e8b53c', .2, 1.0))
    eyes(2.02, .24, .13, -.6, c.get('iris', '#2a1810'))
    ball(0, -.66, 1.88, .1, skin, sy=.9)
    tube([(-.16, -.6, 1.7), (0, -.63, 1.65), (.16, -.6, 1.7)], .03, mat('#7d3b34', .35))

def hab(c, pose):
    sway = .1 if pose == 'walk' else 0
    cyl(0, 0, .12, .5, .12, mat('#e9e5de', .3, coat=.3)); cyl(0, 0, .6, .14, .8, mat('#b9bcc2', .28, 1.0))
    for side in (-1, 1):
        a = .5 if pose == 'walk' else .15
        tube([(side * .36, 0, 1.0), (side * .62, -a * .5, .82), (side * .6, -a, .6)], .07, mat('#b9bcc2', .28, 1.0)); ball(side * .6, -a, .58, .1, white())
    box(0, 0, 1.25, 1.05, .78, .62, white(), r=.12)
    box(0, 0, 2.05, 1.5, .95, 1.2, white(), r=.2)
    box(0, -.5, 2.05, 1.12, .05, .86, mat('#0b1a33', .1, coat=1), r=.06)
    ring(0, -.54, 2.08, .26, .05, mat('#59d6ff', .2, emit=4), rot=(math.pi / 2, 0, 0)); ball(0, -.54, 2.08, .1, mat('#ffffff', .2, emit=4), sy=.4)
    tube([(.4, 0, 2.62), (.62, 0, 3.0)], .025, mat('#b9bcc2', .3, 1.0)); ball(.62, 0, 3.02, .09, mat('#ff8a3a', .3, emit=3))

def critter(c, pose, body, belly, ant=True, legs=True, cat=False):
    step = .12 if pose == 'walk' else 0
    for side in (-1, 1):
        if legs: ball(side * .22, -step * side, .14, .15, paint(body), sy=1.3, sz=.7)
        a = .5 if pose == 'walk' else .1
        tube([(side * .4, 0, .95), (side * .62, -a * side * .4 - .05, .8), (side * .62, -a * side * .8, .62)], .07, paint(body)); ball(side * .62, -a * side * .8, .6, .1, paint(body))
    ball(0, 0, .72, .52, paint(body), sx=1.0, sy=.85, sz=1.1); ball(0, -.28, .62, .38, paint(belly), sx=.9, sy=.4, sz=1.0)
    ball(0, 0, 1.78, .8, paint(body), sx=1.0, sy=.9, sz=.88)
    for dx in (-.32, .32):
        ball(dx, -.6, 1.82, .27, mat('#f7f7f5', .15, coat=1)); ball(dx, -.8, 1.82, .14, mat('#2a1810', .1, coat=1)); ball(dx + .04, -.9, 1.88, .04, mat('#ffffff', .2, emit=3))
    tube([(-.12, -.82, 1.55), (0, -.85, 1.5), (.12, -.82, 1.55)], .02, dark())
    if ant:
        for dx in (-.34, .34):
            tube([(dx, 0, 2.5), (dx * 1.3, -.05, 2.9)], .03, paint(body)); ball(dx * 1.3, -.05, 2.95, .1, mat(c.get('bulb', '#ffe27a'), .2, emit=3))
    if cat:
        for dx in (-.4, .4): cone_ear(dx)

def cone_ear(dx):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.2, depth=.36, location=(dx, 0, 2.5)); o = bpy.context.object; s.add(o, paint('#e8963a'))

def biscuit(c, pose):
    step = .1 if pose == 'walk' else 0
    for fx in (-.25, .25):
        for y in (-.3, .35): ball(fx, y + step * (1 if fx > 0 else -1) * (1 if y > 0 else -1), .14, .13, paint('#e8963a'), sz=1.2)
    ball(0, 0, .45, .5, paint('#e8963a'), sx=.9, sy=1.5, sz=.9)
    tube([(0, .7, .5), (.1, 1.0, .75), (-.05, 1.2, 1.1)], .06, paint('#e8963a'))
    ball(0, -.6, .8, .38, paint('#e8963a'), sx=1.1, sz=.95)
    for dx in (-.2, .2): cone_ear2(dx)
    for dx in (-.14, .14): ball(dx, -.93, .86, .07, mat('#2a1810', .1, coat=1)); ball(dx, -.86, .88, .1, mat('#7dd05a', .2, coat=1), sy=.5)
    ball(0, -.96, .74, .045, mat('#d86a6a', .4))
def cone_ear2(dx):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.14, depth=.26, location=(dx, -.6, 1.16)); o = bpy.context.object; s.add(o, paint('#e8963a'))

CAST = {
  'okafor': lambda p: person({'skin': '#a8693f', 'hair': '#17110f', 'style': 'short', 'suit': '#c4571f'}, p),
  'marcus': lambda p: person({'skin': '#efd3b4', 'hair': '#b5601f', 'style': 'goggles', 'suit': '#1b9a9a'}, p),
  'jo': lambda p: person({'skin': '#f4ddc8', 'hair': '#6a2f20', 'style': 'bob', 'suit': '#c23c88'}, p),
  'priya': lambda p: person({'skin': '#e0b690', 'hair': '#14110f', 'style': 'long', 'suit': '#7b55ff'}, p),
  'sana': lambda p: person({'skin': '#8a5333', 'hair': '#241712', 'style': 'bun', 'suit': '#2f7d4f'}, p),
  'hab': lambda p: hab({}, p),
  'pim': lambda p: critter({'bulb': '#ffe27a'}, p, '#52c46e', '#b8f0a0'),
  'wick': lambda p: critter({'bulb': '#e9e0ff'}, p, '#8a55e6', '#c9b0ff', legs=False),
  'biscuit': lambda p: biscuit({}, p),
}

def render(name, pose, out, width, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    s.studio(); CAST[name](pose)
    cam = bpy.context.scene.camera; cam.data.dof.use_dof = False; cam.data.lens = 105
    cam.location = (0, -9.5, 2.4); cam.rotation_euler = (Vector((0, 0, 1.5)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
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
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * 1.2)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.15
    sc.render.filepath = os.path.join(out, f'{name}-{pose}.png')
    bpy.ops.render.render(write_still=True)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opts = {'--only': '', '--width': '320', '--samples': '48', '--out': os.path.join(HERE, '..', 'img', 'crew')}
while args:
    a = args.pop(0); opts[a] = args.pop(0)
os.makedirs(opts['--out'], exist_ok=True)
for name in CAST:
    if opts['--only'] and name != opts['--only']: continue
    for pose in ('idle', 'walk'):
        render(name, pose, os.path.abspath(opts['--out']), int(opts['--width']), int(opts['--samples']))
        print('DONE', name, pose, flush=True)
