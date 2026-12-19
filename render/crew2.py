# Crew v2 PROTOTYPE: one redesigned character (Okafor) posed from a skeleton, rendered as
#   heading sheets (8 directions), a walk cycle (8 frames per heading) and face frames (neutral, happy, worried, surprised, talk, blink).
# Heading 0 faces right, counter-clockwise, as in render/rover.py. See design/CREW-AND-INTERIORS.md.
#   blender -b -P render/crew2.py -- [--set faces|heads|walk|test] [--width 320] [--samples 48] [--out design/crew-proto]
import bpy, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, tube, light, mat, paint, dark, white, steel

TAU = math.tau
LOOKS = {'okafor': dict(skin='#a8693f', suit='#c4571f', trim='#8a3a12', pants='#7a3417', hair='#17110f', grey='#9a9a9a', iris='#2a1810')}

def seg(a, b, r, m):
    tube([tuple(a), tuple((a + b) / 2), tuple(b)], r, m)

def leg(side, ang, bend, L, hipz, pants, boot):
    H = Vector((side * .2, 0, hipz)); K = H + Vector((0, -math.sin(ang) * .66, -math.cos(ang) * .66))
    b2 = ang - bend; A = K + Vector((0, -math.sin(b2) * .62, -math.cos(b2) * .62))
    seg(H, K, .14, pants); seg(K, A, .108, pants); ball(K.x, K.y, K.z, .125, pants)
    ring(A.x, A.y, A.z + .05, .09, .03, paint(L['trim']), rot=(0, 0, 0))
    ball(A.x, A.y - .1, max(.1, A.z - .02), .14, boot, sy=1.8, sz=.78)
    box(A.x, A.y - .11, max(.03, A.z - .11), .25, .48, .07, dark(), r=.025)

def arm(side, ang, bend, L, shz, suit, glove):
    S = Vector((side * .56, 0, shz)); E = S + Vector((side * .06, -math.sin(ang) * .5, -math.cos(ang) * .5))
    b2 = ang + bend; W = E + Vector((side * .02, -math.sin(b2) * .46, -math.cos(b2) * .46))
    seg(S, E, .11, suit); seg(E, W, .09, suit); ball(E.x, E.y, E.z, .105, suit)
    ring(W.x, W.y, W.z + .03, .095, .03, paint(L['trim']), rot=(0, 0, 0))
    ball(W.x, W.y - .02, W.z - .09, .115, glove, sz=1.15); ball(W.x - side * .09, W.y - .06, W.z - .06, .05, glove)

def head(L, face):
    skin = mat(L['skin'], .55); hair = mat(L['hair'], .7, noise=.4); lipm = mat('#6a2f26', .4)
    cz = 3.0; R = .3
    ball(0, 0, cz, R, skin, sx=.92, sy=.96, sz=1.06)
    cyl(0, 0, 2.7, .11, .2, skin)
    for dx in (-1, 1):                                                       # ears, studs, side hair, brows ridge
        ball(dx * .28, .02, cz - .02, .06, skin, sx=.5, sz=1.3); ball(dx * .3, .0, cz - .07, .018, mat('#d0d3d8', .2, 1.0))
        ball(dx * .2, .1, cz + .12, .17, hair, sx=.8, sy=1.2, sz=.9)
    ball(0, .13, cz + .2, .24, hair, sx=1.0, sy=.7, sz=.5)                  # the hair that is left, round the back
    ball(0, -.19, cz - .2, .17, hair, sx=1.1, sy=.7, sz=.4)                 # stubble
    ball(0, -.255, cz - .115, .075, hair, sx=1.5, sy=.4, sz=.3)                  # moustache
    ball(0, -.29, cz - .06, .05, skin, sy=.9)                                # nose
    ey = {'blink': 0}.get(face, 1)
    for dx in (-1, 1):
        x = dx * .112
        if face == 'blink':
            tube([(x - .045, -.282, 3.05), (x, -.292, 3.035), (x + .045, -.282, 3.05)], .011, dark())
        else:
            sq = .55 if face == 'happy' else 1.0
            ball(x, -.268, 3.06, .052, mat('#f7f7f5', .15, coat=1), sy=.5, sz=sq)
            ball(x, -.303, 3.06, .03, mat(L['iris'], .1, coat=1), sy=.4, sz=sq)
            ball(x + .012, -.318, 3.07, .008, mat('#ffffff', .2, emit=3), sy=.4)
    tilt = {'worried': .38, 'happy': .08, 'surprised': .0, 'neutral': 0, 'talk': .05, 'blink': 0}[face]
    lift = {'surprised': .035, 'happy': .012, 'worried': .008}.get(face, 0)
    for dx in (-1, 1):
        box(dx * .112, -.265, 3.145 + lift, .115, .03, .03, hair, r=.012, rot=(0, dx * -1 * tilt * -1 * -1, 0) if False else (0, -dx * tilt, 0))
    z = 2.855
    if face in ('neutral', 'blink'): tube([(-.07, -.28, z), (0, -.295, z - .005), (.07, -.28, z)], .012, lipm)
    elif face == 'happy': tube([(-.095, -.268, z + .03), (-.05, -.29, z - .01), (.05, -.29, z - .01), (.095, -.268, z + .03)], .014, lipm)
    elif face == 'worried': tube([(-.07, -.28, z - .02), (0, -.295, z + .012), (.07, -.28, z - .02)], .012, lipm)
    elif face == 'surprised': ball(0, -.293, z - .01, .032, dark(), sx=1.0, sy=.4, sz=1.25)
    elif face == 'talk':
        ball(0, -.293, z - .012, .046, dark(), sx=1.2, sy=.4, sz=.8); ring(0, -.292, z - .012, .05, .009, lipm, rot=(math.pi / 2, 0, 0))

def person(L, heading, phase=None, face='neutral'):
    suit, pants, glove, boot = paint(L['suit']), paint(L['pants']), mat('#d9d2c4', .5), mat('#2b2220', .5)
    before = set(bpy.data.objects)
    walk = phase is not None; p = phase or 0
    ph = TAU * p
    aL = .5 * math.sin(ph) if walk else .02; aR = -aL if walk else -.02
    bL = (.12 + .85 * max(0, math.cos(ph)) ** 1.4) if walk else .05; bR = (.12 + .85 * max(0, -math.cos(ph)) ** 1.4) if walk else .05
    bob = .045 * math.cos(2 * ph) if walk else .012 * math.sin(ph * 2)
    hip = 1.42 + bob
    leg(-1, aL, bL, L, hip, pants, boot); leg(1, aR, bR, L, hip, pants, boot)
    shz = 2.3 + bob
    arm(-1, -aL * .85 if walk else .06, (.35 + .25 * max(0, math.cos(ph))) if walk else .14, L, shz, suit, glove)
    arm(1, aL * .85 if walk else -.06, (.35 + .25 * max(0, -math.cos(ph))) if walk else .14, L, shz, suit, glove)
    ball(0, 0, hip + .1, .42, pants, sx=1.0, sy=.72, sz=.62)                                  # hips
    ball(0, 0, 1.92 + bob, .58, suit, sx=.95, sy=.62, sz=.9)                                 # chest and belly
    for dx in (-1, 1): ball(dx * .5, 0, shz - .02, .18, suit)                               # shoulders
    ring(0, 0, 1.6 + bob, .42, .04, paint(L['trim']), rot=(0, 0, 0))                       # belt
    box(0, -.0, 1.6 + bob, .12, .05, .08, mat('#d4a62a', .3, .9), r=.01).location.y = -.4   # buckle
    ring(0, 0, 2.42 + bob, .2, .06, white(), rot=(0, 0, 0))                                # collar
    box(.24, -.43, 2.1 + bob, .15, .03, .08, mat('#ffd23a', .4), r=.01)                      # badge
    box(-.24, -.42, 2.0 + bob, .17, .03, .22, paint(L['trim']), r=.02)                         # chest pocket
    ball(-.7, 0, shz - .05, .07, mat('#e9e5de', .4), sx=.3, sz=1.2)                           # shoulder patch
    b4 = set(bpy.data.objects); head(L, face)
    hroot = bpy.data.objects.new('head', None); bpy.context.collection.objects.link(hroot)
    for o in set(bpy.data.objects) - b4 - {hroot}:
        if o.parent is None: o.parent = hroot
    hroot.scale = (1.22, 1.22, 1.22); hroot.location = (0, 0, 2.62 + bob - 3.0 * 1.22)
    new = set(bpy.data.objects) - before
    root = bpy.data.objects.new('char', None); bpy.context.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    root.rotation_euler = (0, 0, math.radians(heading - 270))
    return root

def setup(width, samples):
    cam = bpy.context.scene.camera; cam.data.dof.use_dof = False; cam.data.lens = 85
    cam.location = (0, -10.5, 2.5); cam.rotation_euler = (Vector((0, 0, 1.6)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    light(-2.5, -3, 3.8, '#fff3e0', 120, 1.4)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * 1.4)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.15

def shot(path, look, heading, phase=None, face='neutral', width=320, samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); s.MATS.clear(); s.FONT = None
    s.studio(); person(LOOKS[look], heading, phase, face); setup(width, samples)
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); print('DONE', os.path.basename(path), flush=True)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'--set': 'test', '--width': '320', '--samples': '48', '--out': os.path.join(HERE, '..', 'design', 'crew-proto'), '--who': 'okafor'}
    while args: a = args.pop(0); o[a] = args.pop(0)
    out = os.path.abspath(os.path.join(o['--out'], o['--who'])); os.makedirs(out, exist_ok=True); w, n, who = int(o['--width']), int(o['--samples']), o['--who']
    if o['--set'] == 'test':
        shot(f'{out}/t-front.png', who, 270, None, 'happy', w, n); shot(f'{out}/t-right-walk.png', who, 0, .15, 'neutral', w, n)
    if o['--set'] in ('faces', 'all'):
        for f in ('neutral', 'happy', 'worried', 'surprised', 'talk', 'blink'): shot(f'{out}/face-{f}.png', who, 270, None, f, w, n)
    if o['--set'] in ('heads', 'all'):
        for h in range(0, 360, 45): shot(f'{out}/idle-{h}.png', who, h, None, 'neutral', w, n)
    if o['--set'] in ('walk', 'all'):
        for h in (0, 90, 180, 270):
            for i in range(8): shot(f'{out}/walk-{h}-{i}.png', who, h, i / 8, 'neutral', w, n)
main()
