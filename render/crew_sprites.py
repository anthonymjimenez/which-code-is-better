# Map and fallback-room sprites rendered from the crew v3 models (img/crew3/<who>.glb), so the map matches the Stage.
# Two poses each: idle and walk, transparent, feet 88% down the picture, facing the camera from slightly above.
#   blender -b -P render/crew_sprites.py -- [--only jo] [--width 360] [--samples 48] [--out img/crew]
import bpy, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
WHO = [opt('--only', None)] if '--only' in args else ['okafor', 'marcus', 'jo', 'priya', 'sana', 'hab', 'wick', 'pim', 'biscuit']
WIDTH, SAMPLES, OUT = int(opt('--width', 360)), int(opt('--samples', 48)), os.path.abspath(opt('--out', os.path.join(ROOT, 'img', 'crew')))
POSES = [('idle', 'idle', 1), ('walk', 'walk', 7)]

def shot(who, pose, clip, frame):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'img', 'crew3', f'{who}.glb'))
    sc = bpy.context.scene; sc.render.fps = 24
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    act = bpy.data.actions.get(clip) or next((a for a in bpy.data.actions if clip in a.name), None)
    if act:
        rig.animation_data_create().action = act; sc.frame_set(frame)
    for m in bpy.data.materials:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.use_nodes else None
        if b: b.inputs['Coat Weight'].default_value = 0; b.inputs['Roughness'].default_value = max(.35, b.inputs['Roughness'].default_value); b.inputs['Specular IOR Level'].default_value = .25
    if who == 'biscuit': rig.rotation_euler.z = math.radians(38)       # the cat is long: a three-quarter turn shows more of her
    bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o.name in ('eye_L', 'eye_R')]:         # the eyes carry no iris of their own here: a dark pupil on the front reads at map size
        ps = [o.matrix_world @ Vector(c) for c in o.bound_box]; c = sum(ps, Vector()) / 8; r = (max(p.x for p in ps) - min(p.x for p in ps)) * .27
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(c.x, min(p.y for p in ps) - r * .15, c.z), segments=16, ring_count=8)
        pm = bpy.data.materials.new('pupil'); pm.diffuse_color = (.04, .03, .03, 1); pm.use_nodes = True; pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.04, .03, .03, 1); bpy.context.object.data.materials.append(pm)
    for o in [o for o in bpy.data.objects if o.name == 'screen']:                      # HAB's face is a lit screen in the Stage
        em = bpy.data.materials.new('screenlit'); em.use_nodes = True; b = em.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.05, .16, .2, 1)
        b.inputs['Emission Color'].default_value = (.25, .85, .95, 1); b.inputs['Emission Strength'].default_value = 1.6; o.data.materials.clear(); o.data.materials.append(em)
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' and ((who == 'hab' and o.name != 'Icosphere') or o.name == 'body') for c in o.bound_box]
    top, bot = max(p.z for p in pts), min(p.z for p in pts); cx = sum(p.x for p in pts) / len(pts); cy = sum(p.y for p in pts) / len(pts); h = top - bot
    print('DIM', who, round(h,2), round(bot,2), round(top,2), [o.name for o in bpy.data.objects if o.type=='MESH'], flush=True)
    # front is -Y in the model before the glTF y-up flip; the importer puts it back: the camera looks at the face from slightly above.
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = WIDTH, round(WIDTH * 1.25); sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .8, .78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6; sc.world = w
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = h * (2.1 if who == 'biscuit' else 1.12); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    tgt = Vector((cx, cy, bot + h * (.62 if who == 'biscuit' else .56))); d = Vector((0, -math.cos(math.radians(24)), math.sin(math.radians(24)))) * 12
    co.location = tgt + d; co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
    # put the feet 88% down: shift the camera target up so the feet sit low in the frame
    co.location.z += h * .0
    for kind, pos, e, col in (('SUN', (3, -5, 8), 1.7, (1, .93, .85)), ('SUN', (-6, -3, 3), .7, (.8, .88, 1)), ('SUN', (0, 6, 5), .5, (1, .85, .75))):
        L = bpy.data.lights.new(kind, kind); L.energy = e; L.color = col; L.angle = .3; lo = bpy.data.objects.new(kind, L); bpy.context.collection.objects.link(lo); lo.location = pos
        lo.rotation_euler = (Vector((0, 0, 1)) - Vector(pos)).normalized().to_track_quat('-Z', 'Y').to_euler()
    os.makedirs(OUT, exist_ok=True); sc.render.filepath = os.path.join(OUT, f'{who}-{pose}.png'); bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath, flush=True)

for who in WHO:
    for pose, clip, frame in POSES: shot(who, pose, clip, frame)
