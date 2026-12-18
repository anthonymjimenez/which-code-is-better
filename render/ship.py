# Pim's ship, which joins the station map when Act 2 opens. It is rendered on its own, with its shadow,
# so the base picture stays as it was. Also writes js/pages/ship-spot.js: where it sits.
#   blender -b -P render/ship.py -- [--width 1600] [--samples 96] [--out img]
import bpy, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import station as st
from station import P, L, s
from scenes import box, cyl, ball, ring, cone, tube, mat, steel, chrome, dark, paint

SKIN, CORAL = '#6fcf8a', '#ff8a5c'

def ship():
    p = P(236, 792)
    hull, trim = mat(SKIN, .3, coat=.7, noise=.03), mat('#2f8f62', .35, coat=.5)
    glow = mat(CORAL, .3, emit=3.2)
    # three feet, because Pim has three
    for i in range(3):
        a = i * math.tau / 3 - math.pi / 2 + .25
        foot = (p.x + math.cos(a) * L(80), p.y + math.sin(a) * L(80), .06)
        tube([(p.x + math.cos(a) * L(42), p.y + math.sin(a) * L(42), L(40)), (foot[0], foot[1], L(30)), foot], L(5), trim)
        ball(*foot, L(11), trim, sz=.45)
    ball(p.x, p.y, L(50), L(70), hull, sz=.42)
    ring(p.x, p.y, L(50), L(71), L(6), trim, rot=(0, 0, 0))
    for i in range(10):
        a = i * math.tau / 10
        ball(p.x + math.cos(a) * L(74), p.y + math.sin(a) * L(74), L(50), L(5.5), glow)
    ball(p.x, p.y, L(72), L(37), mat('#a8f0e4', .06, glass=.6, coat=1), sz=.9)
    ball(p.x, p.y, L(70), L(16), mat(SKIN, .4), sz=1.2)
    # two feelers that glow
    for dx in (-1, 1):
        tip = (p.x + dx * L(34), p.y, L(132))
        tube([(p.x + dx * L(10), p.y, L(102)), (p.x + dx * L(20), p.y, L(130)), tip], L(2.6), trim)
        ball(*tip, L(8), glow)
    # the step down to the path
    box(p.x + L(58), p.y - L(58), L(12), L(34), L(20), L(6), chrome(), r=L(2), rot=(0, 0, -.7))

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--width': '1600', '--samples': '96', '--out': os.path.join(HERE, '..', 'img')}
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
    out = os.path.abspath(opts['--out']); width = int(opts['--width'])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = st.W, st.H
    st.studio(); st.camera(); st.ground()
    floor = bpy.data.objects['ground']
    before = set(bpy.data.objects)
    ship()
    parts = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()

    points = st.outline(parts)
    x0, y0 = math.floor(min(q[0] for q in points)) - 4, math.floor(min(q[1] for q in points)) - 4
    x1, y1 = math.ceil(max(q[0] for q in points)) + 4, math.ceil(max(q[1] for q in points)) + 4
    bx, by = x1 + 70, y1 + 12                     # room for the shadow, which falls to the right

    st.setup(int(opts['--samples']), width)
    sc = bpy.context.scene
    floor.is_shadow_catcher = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.use_border = sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = x0 / st.W, bx / st.W
    sc.render.border_min_y, sc.render.border_max_y = 1 - by / st.H, 1 - y0 / st.H
    sc.render.filepath = os.path.join(out, 'station-ship.png')
    bpy.ops.render.render(write_still=True)

    k = 1000 / st.W
    edge = ' '.join(f'{round(x * k)},{round(y * k)}' for x, y in st.hull(points))
    with open(os.path.join(HERE, '..', 'js', 'pages', 'ship-spot.js'), 'w') as f:
        f.write('// Written by render/ship.py: where Pim\'s ship sits on the station map, in the same space as spots.js.\n')
        f.write(f"export const SHIP = {{ image: 'station-ship.png', x: {x0 * k:.1f}, y: {y0 * k:.1f}, w: {(bx - x0) * k:.1f}, h: {(by - y0) * k:.1f}, "
                f"body: {(x1 - x0) * k:.1f}, hit: '{edge}' }};\n")
    print('DONE ship', flush=True)

main()
