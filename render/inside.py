# The station interior as one place: every room, cut down to waist height and set side by side with corridors between, seen from above.
#   blender -b -P render/inside.py -- [--width 2400] [--samples 40] [--out img]
# Writes img/inside.jpg and js/inside-spots.js (where each room is in the picture). It builds the same rooms as rooms.py, so they match.
import bpy, json, math, os, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'rooms.py')).read()
R = {'__file__': os.path.join(HERE, 'rooms.py'), '__name__': 'rooms'}
exec(compile(src[:src.rindex('\nmain()')], 'rooms.py', 'exec'), R)
box, mat, dark, words = R['box'], R['mat'], R['dark'], R['words']

# (column, row), row 0 at the back. This is the grid you walk in (js/codebase-data.js). Codebase is the round middle of the
# station: its three rooms stand together inside the ring, a way runs out from it to every working room, and the ship is docked above.
PLACES = {'ship': (2, 0),
          'airlock': (0, 1), 'rover-bay': (1, 1), 'pressure': (2, 1), 'life-support': (3, 1), 'oxygen': (4, 1),
          'water': (0, 2), 'meeting': (1, 2), 'office': (2, 2), 'lounge': (3, 2), 'power': (4, 2),
          'quarters': (0, 3), 'kitchen': (1, 3), 'medical': (2, 3), 'cold-store': (3, 3), 'fabrication': (4, 3)}
CW, CD, W, FRONT, BACK = 12.2, 7.4, 11.4, -2.6, 3.0          # cell size, room width, and how far a room reaches from its own middle
RADIUS, ROW = 14.3, 18.2                                    # the round floor, and how far out the rows above and below stand
OURS = {'meeting': (-5.7, 4.0), 'office': (0.0, -4.3), 'lounge': (5.7, 4.0)}
def cell(name):
    if name in OURS: return OURS[name]
    col, row = PLACES[name]
    if name == 'ship': return (0.0, ROW + 7.6)
    return ((col - 2) * CW, (2 - row) * ROW)

# Which sides of each room have a way through: the rows are walked end to end, and the two side rooms join up and down.
DOORS = {'airlock': 'r', 'rover-bay': 'lr', 'pressure': 'lrb', 'life-support': 'lr', 'oxygen': 'l', 'water': 'b', 'power': 'b',
         'quarters': 'rb', 'kitchen': 'lrb', 'medical': 'lrb', 'cold-store': 'lrb', 'fabrication': 'lb'}
LANE = -.5                                                  # where the walkway runs across a room, front to back
SPOKES = ('rover-bay', 'pressure', 'life-support', 'water', 'power', 'kitchen', 'medical', 'cold-store')

def cutaway_shell(wall='#8b6c69', floor='#5d4038', window=None):
    m, open_to = mat(wall, .7, noise=.12), DOORS.get(R['ROOM'], '')
    box(0, (FRONT + BACK) / 2, -.12, W, BACK - FRONT, .24, mat(floor, .45, coat=.15, noise=.12), r=.02)
    for i in range(-3, 4): box(i * 1.6, (FRONT + BACK) / 2, .002, .02, BACK - FRONT, .004, dark(), r=0)
    for y in (-1.6, .4, 2.4): box(0, y, .002, W, .02, .004, dark(), r=0)
    for x0, x1 in (((-W / 2, -1.7), (1.7, W / 2)) if 'b' in open_to else ((-W / 2, W / 2),)):
        box((x0 + x1) / 2, BACK + .12, .85, x1 - x0, .22, 1.7, m, r=.05); box((x0 + x1) / 2, BACK + .12, 1.73, x1 - x0, .26, .08, dark(), r=.02)
    for side, dx in (('l', -W / 2), ('r', W / 2)):
        for y0, y1 in (((FRONT, LANE - 1.1), (LANE + 1.1, BACK)) if side in open_to else ((FRONT, BACK),)):
            box(dx, (y0 + y1) / 2 + .05, .3, .18, y1 - y0, .6, m, r=.05)
R['shell'] = cutaway_shell

def in_a_doorway(name, lo, hi):
    """Whether something standing in a room would block one of its ways through."""
    cx, cy, open_to = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2, DOORS.get(name, '')
    if hi.z - lo.z < .1: return False                                       # floor paint
    side = abs(cx) > W / 2 - 1.3 and abs(cy - LANE) < 1.15 and ('l' if cx < 0 else 'r') in open_to
    return side or ('b' in open_to and abs(cx) < 1.6 and cy > 1.9 and hi.x - lo.x < 3)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--width': '2400', '--samples': '40', '--out': os.path.join(HERE, '..', 'img')}
    while args:
        a = args.pop(0); opts[a] = args.pop(0)
    width, samples, out = int(opts['--width']), int(opts['--samples']), os.path.abspath(opts['--out'])
    R['SKIP'] = {'hamster', 'snowman'}
    R['fresh'](); R['studio']()
    sc = bpy.context.scene
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o, do_unlink=True)
    centres = {}
    for name in PLACES:
            ox, oy = cell(name)
            before = set(bpy.data.objects); R['ROOM'] = name
            R['shell'] = (lambda *a, **k: None) if name in OURS else cutaway_shell      # Codebase is one floor with no walls between
            R['ROOMS'][name](); bpy.context.view_layer.update()
            for o in set(bpy.data.objects) - before:
                if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o, do_unlink=True); continue
                pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
                lo = Vector(min(p[i] for p in pts) for i in range(3)); hi = Vector(max(p[i] for p in pts) for i in range(3))
                # whatever hung high up, or ran past the walls, goes with the top of the room
                if lo.z > 1.6 or hi.x - lo.x > W + .5 or abs(lo.x + hi.x) / 2 > W / 2 or lo.y > BACK + .3: bpy.data.objects.remove(o, do_unlink=True); continue
                if in_a_doorway(name, lo, hi) or (name in OURS and (lo.y > 2.5 or lo.x < -W / 2)): bpy.data.objects.remove(o, do_unlink=True); continue
                o.location.x += ox; o.location.y += oy
                if name == 'ship': o.scale.z *= .3; o.location.z *= .3                    # its arches are tall enough to hide the room behind
            centres[name] = (ox, oy)
    # the dark under it all, the round floor in the middle, and the ways out of it
    box(0, 0, -.8, 160, 130, .2, mat('#121013', .9), r=0)
    deck, path = mat('#1d1a1c', .6, noise=.2), mat('#8a8078', .5, noise=.15)
    gold, floor = mat('#ffb21f', .35, emit=.25), mat('#8a5a3a', .45, coat=.15, noise=.14)
    def disc(x, y, z, radius, depth, m):
        bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=(x, y, z), vertices=160)
        bpy.context.object.data.materials.append(m)
    def hoop(radius, z, thick, m):
        bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thick, location=(0, 0, z), major_segments=180, minor_segments=12)
        bpy.context.object.data.materials.append(m)
    lit = mat('#ffc94d', .4, emit=.9)
    def way(a, b, width, z=0.0):
        """A walkway: a dark bed under it, paving, and a lit line down the middle that the eye can follow."""
        dx, dy = b[0] - a[0], b[1] - a[1]
        length, turn, mx, my = math.hypot(dx, dy), math.atan2(dy, dx), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        box(mx, my, -.4 + z, length, width + .7, .3, deck, r=.1, rot=(0, 0, turn))
        box(mx, my, .001 + z, length, width, .012, path, r=.004, rot=(0, 0, turn))
        box(mx, my, .012 + z, length, .14, .006, lit, r=0, rot=(0, 0, turn))
    for name, (ox, oy) in centres.items():
        if name not in OURS: box(ox, oy + (BACK + FRONT) / 2, -.46, W + .9, BACK - FRONT + .9, .4, deck, r=.2)
    end = centres['oxygen'][0]
    for row in (ROW, -ROW): way((-end, row + LANE), (end, row + LANE), 1.7)
    for x in (-end, end): way((x, -ROW + LANE), (x, ROW + LANE), 1.7, -.002)
    way((0, ROW), centres['ship'], 3.0, .002)
    disc(0, 0, -.42, RADIUS + .7, .4, deck)
    disc(0, 0, -.052, RADIUS, .1, floor)
    hoop(RADIUS, -.02, .2, gold)
    # inside: a promenade round the edge, the station's own table in the middle, and a lane from it to every way out
    PROM = 12.3
    def band(r0, r1, z, m, n=180):
        turn = [2 * math.pi * i / n for i in range(n)]
        verts = [(r * math.cos(t), r * math.sin(t), z) for r in (r0, r1) for t in turn]
        mesh = bpy.data.meshes.new('band'); mesh.from_pydata(verts, [], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])
        mesh.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('band', mesh))
    band(PROM - .85, PROM + .85, .004, path); band(PROM - .07, PROM + .07, .012, lit)
    ways_out = []
    for name in SPOKES:
        ox, oy = centres[name]; to = (ox, oy + (LANE if oy else 0)); d = math.hypot(*to); unit = (to[0] / d, to[1] / d)
        ways_out.append(math.atan2(to[1], to[0]))
        way((unit[0] * PROM, unit[1] * PROM), to, 2.2, .004)
    shell_wall, cap = mat('#a4523a', .6, noise=.12), mat('#ffb21f', .35, emit=.2)
    for i in range(180):
        t = 2 * math.pi * (i + .5) / 180
        if any(abs(math.atan2(math.sin(t - w), math.cos(t - w))) < 1.7 / RADIUS for w in ways_out): continue
        tall = 1.35 if math.sin(t) > .25 else .55                              # the near side stays low, so you see in
        x, y, step = (RADIUS + .25) * math.cos(t), (RADIUS + .25) * math.sin(t), 2 * math.pi * (RADIUS + .5) / 180 + .03
        box(x, y, tall / 2, .34, step, tall, shell_wall, r=0, rot=(0, 0, t))
        box(x, y, tall + .04, .46, step, .08, cap, r=0, rot=(0, 0, t))
    # the table in the middle: the station in miniature, a light for every room
    disc(0, .9, .35, .55, .7, dark()); disc(0, .9, .76, 1.75, .14, mat('#2c2430', .3, .4)); disc(0, .9, .84, 1.55, .03, mat('#0d2233', .15, coat=1))
    for name, (ox, oy) in centres.items():
        px, py = ox / CW * .5, oy / ROW * .72
        if name not in OURS: box(px, .9 + py, .93, .3, .24, .15, mat('#7fd8ff', .3, emit=1.6), r=.03)
    disc(0, .9, 1.0, .24, .3, mat('#ffb21f', .3, emit=2.0))
    for t in (.62, 1.57, 2.52, 3.5, 4.3, 5.12, 5.92):
        R['leaf_plant'](11.0 * math.cos(t), 11.0 * math.sin(t), True)
    for x, y in ((0, 9.4), (-10.2, -2.6), (10.2, -2.6)):
        disc(x, y, .006, 1.5, .012, mat('#2f4a55', .95, noise=.9))
        disc(x, y, .34, .62, .08, mat('#7a5236', .32, coat=.35, noise=.2)); disc(x, y, .16, .08, .32, dark())
        for dx in (-1.0, 1.0): R['chair'](x + dx, y, -int(dx))
    cam = sc.camera; cam.data.type = 'ORTHO'; cam.data.ortho_scale = CW * 5 + 9.5; cam.data.dof.use_dof = False
    tilt = math.radians(40); aim = Vector((0, (ROW + 7.6 + BACK - ROW + FRONT) / 2, 0)); cam.location = aim + Vector((0, -math.sin(tilt), math.cos(tilt))) * 80
    cam.rotation_euler = (aim - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 300
    for rot, energy, col in (((.75, .35, 0), 2.6, (1, .93, .84)), ((.5, -.7, 0), 1.0, (.8, .87, 1))):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = energy; l.color = col; l.angle = .2
        o = bpy.data.objects.new('sun', l); sc.collection.objects.link(o); o.rotation_euler = rot
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .75
    height = width * 9 // 16
    R['setup'](samples, width, height, os.path.join(out, 'inside.jpg')); sc.view_settings.exposure = .25
    bpy.context.view_layer.update()
    def at(p):
        c = world_to_camera_view(sc, cam, Vector(p)); return [round(c.x * 100, 2), round((1 - c.y) * 100, 2)]
    spots = {}
    for name, (ox, oy) in centres.items():
        a, b = at((ox - W / 2, oy + BACK, 1.7)), at((ox + W / 2, oy + FRONT, 0))
        spots[name] = {'box': [a[0], a[1], round(b[0] - a[0], 2), round(b[1] - a[1], 2)],
                       'stand': [at((ox + dx, oy + dy, 0)) for dx, dy in ((-3.2, -1.5), (-1.0, -1.9), (1.2, -1.5), (3.3, -1.9), (0, -.6), (-4.4, -.4))]}
    with open(os.path.join(HERE, '..', 'js', 'inside-spots.js'), 'w') as f:
        f.write('// Written by render/inside.py: each room\'s box (left, top, width, height) and places to stand, in percent of img/inside.jpg.\n')
        f.write('export const INSIDE = ' + json.dumps(spots) + ';\n')
        a, b, c, d = at((-RADIUS, 0, 0)), at((0, RADIUS, 0)), at((RADIUS, 0, 0)), at((0, -RADIUS, 0))
        f.write('export const RING = ' + json.dumps([a[0], b[1], round(c[0] - a[0], 2), round(d[1] - b[1], 2)]) + ';   // the round floor of Codebase\n')
    bpy.ops.render.render(write_still=True)
    print('DONE inside', flush=True)

main()
