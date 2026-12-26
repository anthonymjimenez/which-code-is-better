"""Studio portraits, one camera per character. Blender 5, Cycles, no external textures.
blender -b -P render/field_portraits.py -- [--proof] [ids ...]
"""

import math
import shutil
import sys
from pathlib import Path

import bpy
from mathutils import Vector

img = Path(__file__).resolve().parents[1] / "img"
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
proof = "--proof" in args
dest = img if not proof else Path("/private/tmp/ares-look")
dest.mkdir(exist_ok=True)
# Lens size, centre, camera angle, colour of the painted cyc and rim.
looks = {
    "jo": (0.68, 1.51, -0.22, "d98877"),
    "marcus": (0.69, 1.64, 0.26, "70b6b4"),
    "okafor": (0.71, 1.64, -0.16, "e4a649"),
    "sana": (0.72, 1.61, 0.2, "aabb84"),
    "wick": (1.12, 1.058, -0.21, "ad96d5"),
    "pim": (1.02, 0.99, 0.26, "eab958"),
    "priya": (0.69, 1.62, 0.2, "9eaeda"),
    "you1": (0.68, 1.58, 0.21, "f2bd65"),
    "you2": (0.67, 1.57, -0.16, "81b9dc"),
    "you3": (0.7, 1.64, 0.21, "ee977b"),
    "you4": (0.68, 1.59, -0.21, "9cbbb9"),
    "hab": (0.82, 1.024, -0.27, "6ba4b6"),
    "biscuit": (0.52, 0.486, 0.28, "609d9b"),
}
moods = {
    "neutral": {},
    "happy": {"smile": 1, "browUp": 0.56, "open": 0.36},
    "thinking": {"glanceL": 1, "browUp": 0.57, "tilt": 0.55, "oh": 0.38},
    "quiet": {"blink": 0.88, "smile": 0.45},
    "tired": {"blink": 0.63, "browDown": 0.5, "frown": 0.42},
    "annoyed": {"browDown": 0.95, "tilt": -0.95, "frown": 0.8, "blink": 0.22},
    "surprised": {"browUp": 1, "oh": 1},
    "worried": {"browUp": 0.18, "tilt": 0.96, "frown": 1, "glanceR": 0.42},
}


def colour(s):
    return tuple((int(s[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def paint(s):
    m = bpy.data.materials.new(s)
    m.use_nodes = True
    n = m.node_tree.nodes
    em = n.new("ShaderNodeEmission")
    em.inputs[0].default_value = colour(s)
    m.node_tree.links.new(em.outputs[0], n.get("Material Output").inputs[0])
    return m


def shoot(who):
    w, h, angle, base = looks[who]
    if who not in ("wick", "pim", "biscuit", "hab"):
        w *= 1.32
        h += 0.066
    else:
        w *= 1.15
        h += 0.018
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(img / "crew3" / (who + ".glb")))
    sc = bpy.context.scene
    for m in bpy.data.materials:
        if m.use_nodes:
            b = m.node_tree.nodes.get("Principled BSDF")
            if b:
                b.inputs["Roughness"].default_value = 0.85
                b.inputs["Coat Weight"].default_value = 0
                b.inputs["Specular IOR Level"].default_value = 0.14
    rig = next(o for o in sc.objects if o.type == "ARMATURE")
    rig.animation_data_clear()
    face = bpy.data.objects.get("mouth")
    if face:
        face.data.shape_keys.animation_data_clear()
    cam = bpy.data.cameras.new("lens")
    co = bpy.data.objects.new("lens", cam)
    sc.collection.objects.link(co)
    cam.type = "ORTHO"
    cam.ortho_scale = w
    sc.camera = co
    target = Vector((0, -0.27 if who == "biscuit" else 0, h))
    co.location = target + Vector((math.sin(angle) * 6, -math.cos(angle) * 6, 0.89))
    co.rotation_euler = (target - co.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("ambient")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs[0].default_value = (
        0.53,
        0.51,
        0.55,
        1,
    )
    for xyz, power, tint in [
        ((-4, -6, 6), 2.3, (1, 0.84, 0.68)),
        ((5, -3, 1.6), 1.15, (0.71, 0.79, 1)),
        ((2, 3, 3), 4, (1, 0.78, 0.5)),
    ]:
        l = bpy.data.lights.new("softbox", "SUN")
        l.energy = power
        l.angle = 0.72
        l.color = tint
        o = bpy.data.objects.new("light", l)
        sc.collection.objects.link(o)
        o.rotation_euler = (-Vector(xyz)).to_track_quat("-Z", "Y").to_euler()

    # Painted portrait backdrop. A rising sun and a low sweep of the ridge.
    def flat(points, d, col):
        mesh = bpy.data.meshes.new("paper")
        mesh.from_pydata(
            [(x * w, y * w, -d) for x, y in points], [], [list(range(len(points)))]
        )
        o = bpy.data.objects.new("plate", mesh)
        sc.collection.objects.link(o)
        o.parent = co
        o.data.materials.append(paint(col))
        o.visible_shadow = o.visible_diffuse = o.visible_glossy = False

    flat([(-1, -1), (1, -1), (1, 1), (-1, 1)], 8, base)
    side = 1 if angle < 0 else -1
    flat(
        [
            (
                side * 0.259 + 0.34 * math.cos(i * 0.062832),
                0.011 + 0.34 * math.sin(i * 0.062832),
            )
            for i in range(100)
        ],
        7.95,
        "ffe5ac",
    )
    flat(
        [
            (-1, -1),
            (1, -1),
            (1, -0.12),
            (0.41, -0.18),
            (0.19, -0.14),
            (-0.3, -0.23),
            (-0.55, -0.16),
            (-1, -0.18),
        ],
        7.92,
        "b56349",
    )
    for i in range(3):
        y = -0.32 - 0.02 * i
        flat(
            [(-0.6, y), (0.6, y + 0.15), (0.6, y + 0.155), (-0.6, y + 0.005)],
            7.91,
            "ec9965",
        )
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8 if proof else 18
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 2
    sc.render.resolution_x = sc.render.resolution_y = 256
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 94
    for mood, weights in moods.items():
        if proof and mood != "neutral":
            continue
        if face:
            for k in face.data.shape_keys.key_blocks:
                if k.name == "Basis":
                    continue
                k.slider_min = -1
                k.value = weights.get(k.name, 0)
        co.rotation_euler.z = angle + {
            "thinking": 0.18,
            "annoyed": -0.1,
            "quiet": -0.14,
            "tired": 0.17,
        }.get(mood, 0)
        co.location.x = math.sin(co.rotation_euler.z) * 6
        co.location.y = target.y - math.cos(co.rotation_euler.z) * 6
        sc.render.filepath = str(dest / f"crew-{who}-{mood}.jpg")
        bpy.ops.render.render(write_still=True)
        if mood == "neutral":
            shutil.copyfile(sc.render.filepath, dest / f"crew-{who}.jpg")


for who in list(filter(lambda x: x in looks, args)) or list(looks):
    shoot(who)
