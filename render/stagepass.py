# The Stage export for one room (see design/STAGE-PLAN.md). Called from rooms.py with --stage. Writes, to img/rooms/<room>/stage/:
#   pass-<group>.png   the room lit by ONE group of lights only (props hidden), Standard view at exposure -3, so linear = 8 * decoded value
#   stage.raw.json     camera, lights, nav footprints, floor bounds, group list (render/stage_pack.py turns it into stage.json + WebP)
#   proxy.glb          boxes of everything in the room, props named prop_<key>, for depth occlusion and shadows
# Light adds linearly, so the page can sum the passes with any weights and get any lighting state.
import bpy, json, math, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

def three(v):                       # Blender is Z up, three.js is Y up
    return [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]

def groups_in_scene():
    lights = [o for o in bpy.data.objects if o.type == 'LIGHT']
    names = ['key', 'fill', 'warm']
    lg = {o.name: (names[i] if i < len(names) else 'lamps') for i, o in enumerate(lights)}
    em = []                                              # (material, strength, group)
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        p = m.node_tree.nodes.get('Principled BSDF')
        if p and p.inputs['Emission Strength'].default_value > 0:
            st = p.inputs['Emission Strength'].default_value
            em.append((p, st, 'ceiling' if abs(st - 3.2) < .01 else 'window' if st in (1.15, .75) or abs(st - 1.15) < .01 or abs(st - .75) < .01 else 'screens'))
    return lights, lg, em

def bbox(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    lo = Vector((min(p[i] for p in pts) for i in range(3))); hi = Vector((max(p[i] for p in pts) for i in range(3)))
    return lo, hi

def box_mesh(name, lo, hi):
    me = bpy.data.meshes.new(name)
    v = [(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me.from_pydata(v, [], f); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def render_stage(name, out, width, samples, PROPS, setup):
    d = os.path.join(out, 'rooms', name, 'stage'); os.makedirs(d, exist_ok=True); sc = bpy.context.scene; cam = sc.camera
    bpy.context.view_layer.update()
    lights, lg, em = groups_in_scene()
    world = sc.world.node_tree.nodes['Background'].inputs['Strength']; w0 = world.default_value
    base = {o.name: o.data.energy for o in lights}
    mine = {o for objs in PROPS.values() for o in objs}
    groups = ['world'] + sorted(set(lg.values()), key=['key', 'fill', 'warm', 'lamps'].index) + sorted({g for _, _, g in em})
    setup(samples, width, width * 9 // 16, os.path.join(d, 'x.png'))
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.image_settings.color_depth = '8'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = -3
    for o in mine: o.hide_render = True
    for g in groups:
        world.default_value = w0 if g == 'world' else 0
        for o in lights: o.data.energy = base[o.name] if lg[o.name] == g else 0
        for p, st, gg in em: p.inputs['Emission Strength'].default_value = st if gg == g else 0
        sc.render.filepath = os.path.join(d, f'pass-{g}.png'); bpy.ops.render.render(write_still=True); print('DONE pass', g, flush=True)
    world.default_value = w0
    for o in lights: o.data.energy = base[o.name]
    for p, st, gg in em: p.inputs['Emission Strength'].default_value = st
    for o in mine: o.hide_render = False

    # --- camera, lights
    q = cam.matrix_world.to_quaternion(); fwd = q @ Vector((0, 0, -1)); up = q @ Vector((0, 1, 0))
    camj = {'pos': three(cam.matrix_world.translation), 'target': three(cam.matrix_world.translation + fwd * 10), 'up': three(up), 'fov': round(math.degrees(cam.data.angle_y), 3), 'aspect': 16 / 9}
    lj = [{'group': lg[o.name], 'pos': three(o.matrix_world.translation), 'color': [round(c, 4) for c in o.data.color], 'power': base[o.name], 'size': o.data.size} for o in lights]

    # --- proxy boxes and nav footprints
    for o in bpy.data.objects:
        if o.type == 'LIGHT' or o.type == 'CAMERA': continue
    meshes = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'SURFACE') and o.name not in ('floor',)]
    owner = {o: k for k, objs in PROPS.items() for o in objs}
    foot, boxes = [], []
    for o in meshes:
        lo, hi = bbox(o); size = hi - lo
        if size.x * size.y * size.z < .004 or hi.y > 2.95 or size.x > 12 or lo.z > 3.2: continue     # bolts, wall panels, the floor, the ceiling
        if lo.z > .001 and hi.z < .05: continue
        boxes.append((owner.get(o), lo, hi))
        if lo.z < 1.3 and size.x * size.y > .03: foot.append({'prop': owner.get(o), 'rect': [round(lo.x, 3), round(hi.x, 3), round(lo.y, 3), round(hi.y, 3)]})
    made = []
    fixed = [b for b in boxes if b[0] is None]; mine_boxes = [b for b in boxes if b[0]]
    for i, (k, lo, hi) in enumerate(mine_boxes): made.append(box_mesh(f'prop_{k}_{i}', lo, hi))
    for i, (k, lo, hi) in enumerate(fixed): made.append(box_mesh(f'fix_{i}', lo, hi))
    fl = box_mesh('floor', Vector((-14, -6, -.02)), Vector((14, 3.1, 0))); made.append(fl)
    for o in bpy.data.objects: o.select_set(False)
    for o in made: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(d, 'proxy.glb'), use_selection=True, export_format='GLB', export_apply=True)
    for o in made: bpy.data.objects.remove(o, do_unlink=True)

    # --- where the floor is visible
    xs, ys = [], []
    for ix in range(-120, 121):
        for iy in range(-60, 31):
            p = Vector((ix / 10, iy / 10, 0)); c = world_to_camera_view(sc, cam, p)
            if .04 < c.x < .96 and .04 < c.y < .96: xs.append(p.x); ys.append(p.y)
    floor = {'x': [min(xs), max(xs)], 'y': [min(ys), max(ys)]} if xs else {}
    json.dump({'room': name, 'size': [width, width * 9 // 16], 'groups': groups, 'cam': camj, 'lights': lj, 'foot': foot, 'floor': floor, 'world': [round(c, 4) for c in sc.world.node_tree.nodes['Background'].inputs['Color'].default_value[:3]]}, open(os.path.join(d, 'stage.raw.json'), 'w'), indent=1)
    print('DONE stage', name, groups, flush=True)
