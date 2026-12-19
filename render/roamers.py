# Small things that roam the station's rooms like the rover does: Scrub the mop bot, Trundle the supply cart and Pip the delivery drone.
#   blender -b -P render/roamers.py -- [--only null] [--width 320] [--samples 48] [--out img/roamers]
# One transparent sprite each, three-quarter view facing right (the page mirrors it when they walk left). Sprite is 320 x 384 like the crew.
import bpy, math, os, sys
from mathutils import Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(k, d): return args[args.index(k) + 1] if k in args else d
WHO = [opt('--only', None)] if '--only' in args else ['scrub', 'trundle', 'pip']
SCALE = float(opt('--scale', 1.55))
WIDTH, SAMPLES, OUT = int(opt('--width', 384)), int(opt('--samples', 96)), os.path.abspath(opt('--out', os.path.join(ROOT, 'img', 'roamers')))

def lin(h):
    h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)

def mat(name, hexc, rough=.55, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexc); b.inputs['Roughness'].default_value = rough
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m

def obj(o, m, smooth=True):
    o.data.materials.append(m)
    if smooth: bpy.ops.object.shade_smooth()
    return o

def sph(c, r, sc, m, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=c, segments=seg, ring_count=seg // 2); o = bpy.context.active_object; o.scale = sc; return obj(o, m)
def cyl(c, r, d, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=c, rotation=rot, vertices=48); return obj(bpy.context.active_object, m)
def cone(c, r1, r2, d, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=d, location=c, rotation=rot, vertices=32); return obj(bpy.context.active_object, m)
def tor(c, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=c, rotation=rot, major_segments=48, minor_segments=16); return obj(bpy.context.active_object, m)

def null():
    """Null the generator hamster, running inside a clear ball. Front faces -Y."""
    gold, cream, ink, pink = mat('gold', '#e9a24a', .7), mat('cream', '#fff1d6', .7), mat('ink', '#1a1210', .25), mat('pink', '#ff9aa8', .5)
    sph((0, 0, .5), .22, (1, 1.15, .95), gold); sph((0, -.1, .46), .15, (1, .8, .9), cream)                          # body and belly
    sph((0, -.2, .66), .16, (1.05, 1, .95), gold); sph((0, -.3, .63), .08, (1.2, .8, .8), cream)                        # head, muzzle
    for s in (1, -1):
        sph((s * .1, -.2, .8), .05, (1, .6, 1.2), gold); sph((s * .1, -.225, .8), .03, (1, .5, 1), pink)                # ears
        sph((s * .07, -.32, .7), .022, (1, .6, 1), ink)                                                                    # eyes
        sph((s * .12, -.18, .22 + .12), .07, (.8, 1.1, 1), cream)                                                          # feet running
        sph((s * .17, -.08, .45), .045, (1, 1.2, 1), cream)
    sph((0, -.37, .66), .02, (1, .7, .8), pink)
    glass = mat('ball', '#bfe8ff', .03, Alpha=.2, Specular_IOR_Level=1.0); glass.blend_method = 'BLEND' if hasattr(glass, 'blend_method') else None
    sph((0, 0, .5), .52, (1, 1, 1), glass, seg=64)
    tor((0, 0, .5), .52, .008, mat('rim', '#e8f6ff', .1), rot=(math.pi / 2, 0, 0))
    return .55

def snowman():
    """The snowman nobody built. He does not melt. Front faces -Y."""
    snow, coal, carrot, scarf, wood = mat('snow', '#f4f8ff', .6), mat('coal', '#1b1b22', .4), mat('carrot', '#ff8a2a', .5), mat('scarf', '#d8453a', .7), mat('wood', '#5b3b24', .7)
    sph((0, 0, .26), .27, (1, 1, .95), snow); sph((0, 0, .66), .2, (1, 1, 1), snow); sph((0, 0, .98), .15, (1, 1, 1), snow)
    for s in (1, -1):
        sph((s * .06, -.135, 1.02), .026, (1, .6, 1), coal)
        cyl((s * .3, 0, .78), .012, .38, wood, rot=(0, s * math.radians(55), 0))                                          # stick arms
    cone((0, -.2, .97), .03, .003, .17, carrot, rot=(math.radians(-90), 0, 0)); tor((0, 0, .85), .14, .04, scarf)
    sph((.07, -.15, .85), .05, (1, .8, 1.5), scarf)
    for z in (.62, .52, .42): sph((0, -.19, z), .018, (1, .6, 1), coal)
    for i in range(5): sph((math.cos(i) * .1, -.1 + math.sin(i) * .05, .965 + .09), .014, (1, 1, 1), mat('mouth%d' % i, '#1b1b22', .4))   # smile of coal
    return .62

def box(c, sz, m, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(location=c); o = bpy.context.active_object; o.scale = (sz[0] / 2, sz[1] / 2, sz[2] / 2)
    bpy.ops.object.transform_apply(scale=True); md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 4; bpy.ops.object.modifier_apply(modifier='b'); return obj(o, m)

def lamp(strength=3.0, c='#7fffe0'): return mat('lamp' + c, '#bffff0', .2, Emission_Color=lin(c), Emission_Strength=strength)

def ring(n, R, z, r, m, sc=(1, 1, 1), a0=0):
    for i in range(n):
        t = a0 + i * 2 * math.pi / n; sph((math.cos(t) * R, math.sin(t) * R, z), r, sc, m, seg=12)

def scrub():
    """Scrub the cleaning bot: a low cream dome on a bristle skirt, a dark visor with two lamp eyes, an antenna, a tank on its back. Front faces -Y."""
    cream, teal, dark, bristle, steel = mat('cream2', '#efe7d6', .45), mat('teal', '#2aa6a3', .4), mat('dark2', '#2b2f36', .4), mat('bristle', '#e8892f', .9), mat('steel', '#b9c2c9', .25, Metallic=.8)
    for i in range(44):                                                                                              # bristles, fanned out
        t = i * 2 * math.pi / 44; cyl((math.cos(t) * .335, math.sin(t) * .335, .045), .011, .09, bristle, rot=(math.sin(t) * .35, -math.cos(t) * .35, 0))
    cyl((0, 0, .09), .31, .1, mat('skirt', '#cf6f22', .8)); tor((0, 0, .15), .33, .03, teal)
    sph((0, 0, .2), .31, (1, 1, .64), cream); cyl((0, 0, .165), .315, .045, teal); tor((0, 0, .27), .2, .006, dark)  # dome, band, panel seam
    ring(16, .305, .165, .01, steel, (1, 1, .7))                                                                     # rivets on the band
    sph((0, -.2, .28), .17, (1.05, .5, .6), dark); tor((0, -.185, .28), .165, .008, steel, rot=(math.radians(90 - 28), 0, 0))
    for sd in (1, -1): sph((sd * .065, -.262, .29), .032, (1, .5, 1.1), lamp()); sph((sd * .065, -.27, .3), .01, (1, 1, 1), mat('shine', '#ffffff', .1))
    box((0, -.285, .15), (.26, .04, .04), dark, bevel=.012)                                                          # bumper
    cyl((0, .26, .22), .075, .2, steel, rot=(0, math.pi / 2, 0)); cyl((0, .26, .22), .077, .02, teal, rot=(0, math.pi / 2, 0)); box((0, .3, .13), (.1, .03, .05), dark, bevel=.01)
    cyl((.12, .08, .5), .011, .26, dark); sph((.12, .08, .64), .035, (1, 1, 1), mat('led', '#ffd23a', .3, Emission_Color=lin('#ffcc33'), Emission_Strength=2.0))
    sph((-.14, -.05, .325), .02, (1, 1, .6), mat('ledg', '#9dffb0', .3, Emission_Color=lin('#33ff77'), Emission_Strength=2.0))
    return .38

def trundle():
    """Trundle the supply cart: a low trolley with strapped crates, rubber tyres, a handle and a screen with a worried face. Front faces -Y."""
    cream, teal, dark, orange, wood, steel = mat('cream3', '#efe7d6', .45), mat('teal3', '#2aa6a3', .4), mat('dark3', '#2b2f36', .5), mat('crate', '#d9843a', .7), mat('crate2', '#c06f2a', .7), mat('steel3', '#b9c2c9', .25, Metallic=.8)
    rub, strap, warn = mat('rubber', '#16181c', .9), mat('strap', '#fff1d6', .6), mat('warn', '#f2c230', .6)
    box((0, 0, .17), (.62, .42, .12), cream, bevel=.03); box((0, 0, .245), (.64, .44, .03), teal, bevel=.012)
    for i in range(6): box((-.27 + i * .11, -.22, .17), (.055, .012, .1), warn if i % 2 == 0 else dark, bevel=.003)   # hazard stripe on the front edge
    for sx in (1, -1):
        for sy in (1, -1):
            tor((sx * .24, sy * .2, .085), .055, .028, rub, rot=(0, math.pi / 2, 0)); cyl((sx * .24 + sx * .004, sy * .2, .085), .045, .05, steel, rot=(0, math.pi / 2, 0))
    box((-.1, .02, .4), (.3, .32, .26), orange, bevel=.025); box((.14, -.02, .35), (.2, .26, .16), wood, bevel=.02)
    for x in (-.17, -.03): box((x, .02, .4), (.03, .335, .275), strap, bevel=.004)
    box((-.1, -.15, .43), (.12, .008, .08), mat('label', '#fffaf0', .7), bevel=.002)
    box((0, -.22, .32), (.3, .03, .22), dark, bevel=.015); box((0, -.2175, .32), (.26, .005, .18), mat('scr', '#08181c', .2), bevel=.003)
    for sd in (1, -1): sph((sd * .065, -.228, .34), .03, (1, .35, 1.2), lamp(3.0, '#ffe58a'))
    tor((0, -.23, .285), .05, .006, mat('mouthl', '#ffe58a', .4, Emission_Color=lin('#ffe58a'), Emission_Strength=2.0), rot=(math.pi / 2, 0, 0))
    for x in (-.28, .28): cyl((x, .2, .45), .012, .4, steel)                                                         # push handle
    cyl((0, .2, .65), .012, .56, steel, rot=(0, math.pi / 2, 0))
    cyl((.26, -.18, .5), .01, .3, dark); box((.26, -.18, .66), (.001, .12, .08), mat('flag', '#d8453a', .6), bevel=.0001)
    return .4

def pip():
    """Pip the delivery drone, landed: a round cream body on three legs, one big lens, a parcel on a hook. Front faces -Y."""
    cream, teal, dark, brown, steel = mat('cream4', '#efe7d6', .4), mat('teal4', '#2aa6a3', .4), mat('dark4', '#2b2f36', .35), mat('parcel', '#c89a64', .8), mat('steel4', '#b9c2c9', .25, Metallic=.8)
    sph((0, 0, .38), .22, (1, 1, .95), cream); tor((0, 0, .36), .3, .035, teal); tor((0, 0, .36), .3, .037, teal, rot=(0, 0, 0)); tor((0, 0, .5), .12, .006, dark)
    sph((0, -.17, .4), .11, (1, .5, 1), dark); tor((0, -.19, .4), .105, .01, steel, rot=(math.radians(90), 0, 0)); sph((0, -.215, .405), .055, (1, .45, 1), lamp(4.0, '#8ff0ff'))
    sph((.03, -.235, .425), .012, (1, 1, 1), mat('shine2', '#ffffff', .1))
    for ang in (45, 135, 225, 315):                                                                                  # four rotors, stopped
        a = math.radians(ang); x, y = math.cos(a) * .36, math.sin(a) * .36
        cyl((x, y, .44), .012, .1, dark); cyl((x, y, .495), .12, .006, mat('blade', '#d8f6ff', .2, Alpha=.45)); tor((x, y, .495), .12, .004, steel)
    for ang in (90, 210, 330):                                                                                       # three landing legs, feet on the floor
        a = math.radians(ang); x, y = math.cos(a) * .2, math.sin(a) * .2; fx, fy = math.cos(a) * .3, math.sin(a) * .3
        cyl(((x + fx) / 2, (y + fy) / 2, .18), .012, .34, dark, rot=(math.sin(a) * -.32, math.cos(a) * .32, 0)); sph((fx, fy, .012), .035, (1.2, 1.2, .3), teal)
    cyl((0, 0, .27), .008, .1, dark); box((0, 0, .11), (.2, .16, .13), brown, bevel=.012); box((0, 0, .11), (.205, .03, .135), mat('tape', '#fff1d6', .6), bevel=.003)
    cyl((0, .082, .11), .002, .14, mat('twine', '#5a3b22', .9))
    return .5

BUILD = {'null': null, 'snowman': snowman, 'scrub': scrub, 'trundle': trundle, 'pip': pip}

def shot(who):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mid = BUILD[who]()
    # turn the whole figure a third of the way to the right, like the crew sprites
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: o.select_set(True)
    bpy.ops.object.empty_add(location=(0, 0, 0)); piv = bpy.context.active_object
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: o.parent = piv
    piv.rotation_euler.z = math.radians(-32)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' for c in o.bound_box]
    top, bot = max(p.z for p in pts), min(p.z for p in pts); h = top - bot; cx = sum(p.x for p in pts) / len(pts)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = WIDTH, round(WIDTH * 1.2); sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .8, .78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6; sc.world = w
    bpy.ops.mesh.primitive_plane_add(size=4, location=(cx, 0, bot - .001)); fl = bpy.context.active_object; fl.is_shadow_catcher = True    # the floor takes their shadow, so they sit on it
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = SCALE; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    tgt = Vector((cx, 0, bot + .38 * SCALE / math.cos(math.radians(24)))); d = Vector((0, -math.cos(math.radians(24)), math.sin(math.radians(24)))) * 12
    co.location = tgt + d; co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
    for kind, pos, e, col in (('SUN', (3, -5, 8), 1.9, (1, .93, .85)), ('SUN', (-6, -3, 3), .8, (.8, .88, 1)), ('SUN', (0, 6, 5), .6, (1, .85, .75))):
        L = bpy.data.lights.new(kind, kind); L.energy = e; L.color = col; L.angle = .3; lo = bpy.data.objects.new(kind, L); bpy.context.collection.objects.link(lo); lo.location = pos
        lo.rotation_euler = (Vector((0, 0, 1)) - Vector(pos)).normalized().to_track_quat('-Z', 'Y').to_euler()
    os.makedirs(OUT, exist_ok=True); sc.render.filepath = os.path.join(OUT, f'{who}.png'); bpy.ops.render.render(write_still=True); print('wrote', sc.render.filepath, flush=True)

for who in WHO: shot(who)
