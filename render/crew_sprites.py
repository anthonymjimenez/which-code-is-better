# Map and fallback-room sprites rendered from the Field Guide models (img/crew3/<who>.glb), so the map matches the Stage.
# Two poses each: idle and walk, transparent, feet 88% down the picture, facing the camera from slightly above.
#   blender -b -P render/crew_sprites.py -- [--only jo] [--width 360] [--samples 48] [--out img/crew]
import bpy, math, os, sys
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
WHO = ['you1','you2','you3','you4'] if '--players' in args else [opt('--only', None)] if '--only' in args else ['okafor', 'marcus', 'jo', 'priya', 'sana', 'hab', 'wick', 'pim', 'biscuit']
WIDTH, SAMPLES, OUT = int(opt('--width', 360)), int(opt('--samples', 48)), os.path.abspath(opt('--out', os.path.join(ROOT, 'img', 'crew')))
POSES = [('idle', 'idle', 1), ('walk', 'walk', 7)]

def shot(who, pose, clip, frame):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.abspath(opt('--src', os.path.join(ROOT, 'img', 'crew3'))), f'{who}.glb'))
    sc = bpy.context.scene; sc.render.fps = 24
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    act = bpy.data.actions.get(clip) or next((a for a in bpy.data.actions if clip in a.name), None)
    if act:
        rig.animation_data_create().action = act; sc.frame_set(frame)
    for m in bpy.data.materials:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.use_nodes else None
        if b: b.inputs['Coat Weight'].default_value = 0; b.inputs['Roughness'].default_value = max(.35, b.inputs['Roughness'].default_value); b.inputs['Specular IOR Level'].default_value = .25
    bpy.context.view_layer.update()
    # (the eyes carry their own iris and pupil now that the vertex colours export; the old dark-pupil patch is gone)
    for o in [o for o in bpy.data.objects if o.name == 'screen']:                      # HAB's face is a lit screen in the Stage
        em = bpy.data.materials.new('screenlit'); em.use_nodes = True; b = em.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.05, .16, .2, 1)
        b.inputs['Emission Color'].default_value = (.25, .85, .95, 1); b.inputs['Emission Strength'].default_value = 1.6; o.data.materials.clear(); o.data.materials.append(em)
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' and ((who == 'hab' and o.name != 'Icosphere') or o.name == 'body') for c in o.bound_box]
    top, bot = max(p.z for p in pts), min(p.z for p in pts); cx = sum(p.x for p in pts) / len(pts); cy = sum(p.y for p in pts) / len(pts); h = top - bot
    print('DIM', who, round(h,2), round(bot,2), round(top,2), [o.name for o in bpy.data.objects if o.type=='MESH'], flush=True)
    # front is -Y in the model before the glTF y-up flip; the importer puts it back: the camera looks at the face from slightly above.
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = WIDTH, 329 if who.startswith("you") else round(WIDTH * 1.25); sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .8, .78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6; sc.world = w
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = h * (2.1 if who == 'biscuit' else 1.2); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    tgt = Vector((cx, cy, bot + h * (.62 if who == 'biscuit' else .51))); d = Vector((0, -math.cos(math.radians(11)), math.sin(math.radians(11)))) * 12
    if who == 'biscuit': d = Matrix.Rotation(math.radians(-64), 3, 'Z') @ d       # the cat is long: view her from three-quarters on, not end-on
    co.location = tgt + d; co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
    # put the feet 88% down: shift the camera target up so the feet sit low in the frame
    co.location.z += h * .0
    for kind, pos, e, col in (('SUN', (3, -5, 8), 1.7, (1, .93, .85)), ('SUN', (-6, -3, 3), .7, (.8, .88, 1)), ('SUN', (0, 6, 5), .5, (1, .85, .75))):
        L = bpy.data.lights.new(kind, kind); L.energy = e; L.color = col; L.angle = .3; lo = bpy.data.objects.new(kind, L); bpy.context.collection.objects.link(lo); lo.location = pos
        lo.rotation_euler = (Vector((0, 0, 1)) - Vector(pos)).normalized().to_track_quat('-Z', 'Y').to_euler()
    os.makedirs(OUT, exist_ok=True); sc.render.filepath = os.path.join(OUT, f'{who}.png' if pose == 'badge' else f'{who}-{pose}.png'); bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath, flush=True)

for who in WHO:
    if who.startswith('you'): shot(who, 'badge', 'idle', 1)
    else:
        for pose, clip, frame in POSES: shot(who, pose, clip, frame)
