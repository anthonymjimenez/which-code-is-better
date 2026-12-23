# Renders the inside of every station area, and the profile pictures you can find there.
# It also writes js/room-spots.js: where each clickable thing sits in its picture.
#   blender -b -P render/rooms.py -- [room ids | avatars] [--width 1600] [--samples 48] [--out img]
import bpy, json, math, os, random, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import box, cyl, ball, ring, cone, tube, words, light, mat, screen, lamp, astronaut, crate, slab, mug, cross, cat, leaf_plant, bolt, FRONT, SIDE, paint, steel, chrome, dark, rubber, white, steam

SPOTS = {}       # key -> (world point, half width, half height)
import os as _os
SKIP = set(filter(None, _os.environ.get('SKIP', '').split(',')))      # things that are live models in the Stage now (snowman, hamster): left out of the picture, their spot stays
def spot(key, x, y, z, w=.35, h=.35):
    SPOTS[key] = (Vector((x, y, z)), w, h)

PROPS = {}       # key -> the objects that make up that thing, so it can be rendered on its own layer (see --layers)
class prop:
    """with prop('valve'): ...  everything built inside becomes one movable, highlightable thing in the page."""
    def __init__(self, key): self.key = key
    def __enter__(self): self.before = set(bpy.data.objects)
    def __exit__(self, *a): PROPS[self.key] = [o for o in set(bpy.data.objects) - self.before]

# ---------------------------------------------------------------- the shell of a room
def shell(wall='#8b6c69', floor='#5d4038', window=None):
    m = mat(wall, .7, noise=.12)
    for i in range(-4, 5):
        cx = i * 2.4
        box(cx, 3.2, 2.6, 2.36, .2, 5.6, m, r=.04)
        for dx in (-1.05, 1.05):
            for z in (.35, 2.1, 4.0): bolt(cx + dx, 3.08, z, .03)
    box(0, 3.35, 2.6, 24, .1, 7, dark(), r=0)
    box(0, 0, -.2, 24, 7.4, .4, mat(floor, .38, coat=.2, noise=.12), r=.02)
    for i in range(-6, 7): box(i * 1.6, 0, .002, .02, 7.2, .004, dark(), r=0)
    for y in (-1.8, .2, 2.2): box(0, y, .002, 20, .02, .004, dark(), r=0)
    box(0, 3.02, .14, 24, .16, .24, mat('#4b3a39', .5, .5), r=.03)
    cyl(0, 2.9, 4.45, .1, 24, mat('#a9623f', .3, .9, noise=.05), r=0, rot=SIDE)
    for x in (-6, -3, 0, 3, 6):
        ring(x, 2.9, 4.45, .115, .03, dark(), rot=SIDE)
        box(x + 1.4, 1.2, 4.9, 1.5, .28, .06, mat('#fff1da', .4, emit=3.2), r=.02)
    if window:
        px, pz = window
        cyl(px, 3.07, pz, .72, .08, mat('#e8b99a', .9, emit=1.15), rot=FRONT)
        for dx, dz, sx in ((-.22, -.4, 2.1), (.28, -.46, 1.7)):
            ball(px + dx, 3.03, pz + dz, .22, mat('#b4603a', .9, emit=.75), sx=sx, sy=.06, sz=.55)
        ring(px, 3.0, pz, .76, .11, mat('#4a3733', .25, .9))
        for i in range(8):
            a = i * math.tau / 8 + .39; bolt(px + .76 * math.cos(a), 2.87, pz + .76 * math.sin(a), .035)

def studio():
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*s.rgb('#8a7d80'), 1); bg.inputs['Strength'].default_value = .55
    light(-5, -5, 6, '#fff0dc', 600, 3.5)
    light(6, -3, 3, '#cfe0ff', 160, 3)
    light(0, 1.0, 4.3, '#ffd2a6', 150, 2.0)
    cam = bpy.data.cameras.new('c'); cam.lens = 34
    o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
    o.location = (0, -8.6, 3.5)
    o.rotation_euler = (Vector((0, .6, 1.45)) - o.location).to_track_quat('-Z', 'Y').to_euler()

# ---------------------------------------------------------------- furniture
def table(x, y, w=1.8, d=.9, h=.85, top='#8a5f43'):
    box(x, y, h, w, d, .1, mat(top, .4, coat=.2, noise=.2), r=.03)
    for dx in (-w / 2 + .1, w / 2 - .1):
        for dy in (-d / 2 + .1, d / 2 - .1): box(x + dx, y + dy, h / 2, .09, .09, h, dark(), r=.02)

def shelf(x, z, w=1.8):
    box(x, 2.85, z, w, .45, .07, steel(), r=.015)
    for dx in (-w / 2 + .12, w / 2 - .12): box(x + dx, 3.02, z - .18, .06, .1, .32, dark(), r=.01)

def book(x, y, z, c, h=.4, t=.11):
    box(x, y, z + h / 2, t, .28, h, paint(c), r=.012)
    box(x, y - .145, z + h * .72, t * .7, .005, .035, white(), r=0)

def locker(x, y, c, name):
    box(x, y, 1.1, .85, .6, 2.2, paint(c), r=.05)
    for k in range(4): box(x, y - .31, 1.9 - k * .08, .5, .02, .03, dark(), r=.005)
    box(x + .28, y - .33, 1.1, .06, .06, .24, chrome(), r=.02)
    words(x, y - .31, 1.5, name, .13, white())

def barrel(x, y, c, h=1.1, r=.4):
    cyl(x, y, h / 2, r, h, paint(c), r=.08)
    for z in (h * .25, h * .75): ring(x, y, z, r + .01, .03, chrome(), rot=(0, 0, 0))

def valve(x, y, z, r=.28, c='#c4442c'):
    ring(x, y, z, r, .045, paint(c))
    for a in (0, 1.05, 2.1): box(x, y, z, r * 1.9, .045, .05, paint(c), r=.015, rot=(0, a, 0))
    cyl(x, y + .08, z, .06, .18, chrome(), rot=FRONT)

def note(x, y, z, body, tilt=.08):
    box(x, y, z, .55, .02, .42, mat('#f3e9cf', .9, noise=.1), r=.01, rot=(0, tilt, 0))
    words(x, y - .016, z, body, .085, mat('#3a2a20', .8), rot=(math.pi / 2, tilt, 0))
    ball(x, y - .02, z + .17, .03, paint('#c4442c'))

def toaster(x, y, z, k=1.0):
    box(x, y, z + .22 * k, .7 * k, .4 * k, .44 * k, chrome(), r=.14 * k)
    for dx in (-.16, .16): box(x + dx * k, y, z + .443 * k, .22 * k, .09 * k, .015, dark(), r=.005)
    box(x + .28 * k, y - .22 * k, z + .26 * k, .1 * k, .06 * k, .07 * k, paint('#d8402a'), r=.02)

def glove(x, y, z):
    red = mat('#c23a2a', .9, noise=.8)
    box(x, y, z, .34, .12, .44, red, r=.1, rot=(0, .5, 0))
    ball(x - .2, y, z - .04, .1, red, sz=1.5, rot=(0, -.5, 0))
    box(x - .12, y, z - .24, .3, .13, .12, mat('#efe4cf', .9, noise=.5), r=.03, rot=(0, .5, 0))

def duck(x, y, z, k=1.0):
    y_ = mat('#f5c518', .25, coat=.6)
    ball(x, y, z + .14 * k, .17 * k, y_, sx=1.25, sz=.9)
    ball(x + .1 * k, y, z + .36 * k, .11 * k, y_)
    cone(x + .23 * k, y, z + .35 * k, .045 * k, .005, .1 * k, paint('#e8702a'), rot=SIDE)
    for dy in (-.06, .06): ball(x + .16 * k, y + dy * k, z + .4 * k, .018 * k, dark())

def rocket(x, y, z, k=1.0):
    cyl(x, y, z + .3 * k, .11 * k, .45 * k, white(), r=.03)
    cone(x, y, z + .62 * k, .11 * k, .004, .22 * k, paint('#d8402a'))
    for dx in (-.14, .14): box(x + dx * k, y, z + .12 * k, .09 * k, .03, .2 * k, paint('#d8402a'), r=.01)

# ---------------------------------------------------------------- the twelve areas
def kitchen():
    shell(window=(3.6, 2.9))
    box(-1.2, 2.6, .5, 5.2, .9, 1.0, paint('#b9856a'), r=.05); box(-1.2, 2.55, 1.04, 5.3, 1.0, .09, mat('#e9e2d6', .25, coat=.5, noise=.05), r=.02)
    for i in range(6): box(-3.35 + i * .86, 2.12, .5, .78, .04, .8, paint('#c99678'), r=.02); box(-3.35 + i * .86, 2.08, .78, .3, .04, .05, chrome(), r=.015)
    toaster(-2.7, 2.3, 1.09); spot('toaster', -2.7, 2.3, 1.35, .45, .32)
    for i, c in enumerate(('#e9e5de', '#27a9bd', '#e3b21f')): cyl(-.6 + i * .45, 2.6, 1.35, .17, .5, paint(c)); cyl(-.6 + i * .45, 2.6, 1.64, .12, .08, dark())
    shelf(-1.2, 2.3, 3.6)
    for i in range(8): cyl(-2.7 + i * .42, 2.85, 2.55, .13, .4, mat('#d6ecf4', .1, glass=.85), r=.04); cyl(-2.7 + i * .42, 2.85, 2.5, .11, .24, mat(('#c98a2e', '#7a4a2a', '#8fae4a', '#d8bfa0')[i % 4], .8, noise=.8))
    box(1.0, 2.3, 1.22, .6, .4, .3, paint('#4a6a8a'), r=.08); words(1.0, 2.09, 1.22, 'BUTTER?', .09, white()); spot('tin', 1.0, 2.3, 1.22, .34, .24)
    table(1.4, .1, 2.4, 1.2)
    for dx in (-.6, .1, .7): cyl(1.4 + dx, .05, .93, .27, .04, white());
    mug(2.3, .1) if False else None
    cyl(2.35, .1, 1.1, .13, .3, paint('#2f9fb5')); spot('mug', 2.35, .1, 1.1, .2, .24)
    for x in (.5, 2.3): cyl(x, -.9, .28, .24, .56, paint('#c4442c'), r=.08)
    box(3.9, 2.4, 1.3, 1.3, .8, 2.6, paint('#dfe3e6'), r=.14); box(3.5, 1.96, 1.5, .07, .06, .9, chrome(), r=.02)
    note(4.05, 1.97, 1.7, 'COFFEE\nIS A\nPRIVILEGE'); spot('fridge', 4.05, 1.97, 1.7, .34, .28)
    leaf_plant(-4.1, 1.2, True); spot('plant', -4.1, 1.2, 1.0, .5, .7)
    kitchen_more()

def quarters():
    shell(wall='#6f6a85', floor='#4a3a42', window=(-.2, 3.0))
    for x, c in ((-3.5, '#b8417a'), (3.4, '#0d7a7a')):
        for z in (.55, 2.0):
            box(x, 2.2, z, 2.3, 1.4, .22, dark(), r=.04); box(x, 2.2, z + .2, 2.15, 1.3, .2, mat(c, .95, noise=.6), r=.09)
            box(x - .75, 2.2, z + .38, .55, .9, .2, mat('#f1e9dd', .95, noise=.4), r=.09)
        for dx in (-1.15, 1.15): box(x + dx, 1.52, 1.4, .1, .1, 2.8, steel(), r=.02)
    # a plush Biscuit on the lower bunk: small enough to sit under the bunk above (the model is built at twice that)
    before, at, k = set(bpy.data.objects), Vector((3.55, 1.75, .85)), .52
    cat(*at, 'happy')
    for o in set(bpy.data.objects) - before: o.location = at + (o.location - at) * k; o.scale = o.scale * k
    spot('cat', 3.55, 1.6, 1.2, .34, .42)
    locker(-1.45, 2.7, '#7d8791', 'MARCUS'); locker(-.5, 2.7, '#7d8791', 'JO'); locker(.45, 2.7, '#8a7a9a', 'PRIYA')
    spot('locker', .45, 2.4, 1.3, .42, .9)
    table(1.45, 1.0, 1.0, .8, .7)
    box(1.3, 1.0, .79, .5, .35, .07, paint('#2b6cb0'), r=.02); box(1.32, 1.0, .86, .46, .33, .06, paint('#c4442c'), r=.02); spot('diary', 1.31, 1.0, .84, .32, .18)
    cyl(1.75, 1.05, .9, .04, .34, chrome()); cone(1.75, 1.05, 1.13, .17, .07, .18, mat('#ffd9a0', .5, emit=2.5))
    cyl(-.6, .1, .03, 1.5, .03, mat('#a4481f', .95, noise=.9), r=.01)
    box(-1.7, -.2, .2, .9, .6, .34, paint('#8a6a42'), r=.09); box(-1.7, -.2, .4, .92, .2, .05, dark(), r=.01); spot('trunk', -1.7, -.2, .28, .5, .3)
    for i, c in enumerate(('#d8d2c8', '#4a4048')): ball(.3 + i * .35, -.5 - i * .1, .09, .13, mat(c, .95, noise=.9), sx=1.6, sz=.65)
    spot('socks', .48, -.55, .09, .4, .2)
    quarters_more()

def water():
    shell(wall='#5f7f88', floor='#3d4a4e')
    for x, h in ((-3.6, 2.8), (-2.0, 3.3)):
        cyl(x, 2.2, h / 2, .72, h, paint('#2f9fb5'), r=.25)
        for z in (h * .3, h * .7): ring(x, 2.2, z, .735, .05, chrome(), rot=(0, 0, 0))
        screen(x, 1.42, h * .55, .7, .26, 'OK', '#63ff9d')
    tube([(-2.0, 2.2, 3.3), (-1.0, 2.3, 3.9), (1.2, 2.5, 3.6), (1.8, 2.7, 2.4), (1.8, 2.7, .2)], .13, chrome())
    tube([(-3.6, 1.5, .5), (-1.8, .9, .3), (.4, 1.6, .5), (1.8, 2.6, .9)], .1, mat('#a9623f', .3, .9))
    with prop('valve'): valve(-.45, 1.25, .75, .34); tube([(-.45, 1.45, .1), (-.45, 1.45, .75)], .08, chrome())
    spot('valve', -.45, 1.25, .75, .4, .4)
    with prop('glove'): glove(.75, 1.55, .72)
    spot('glove', .72, 1.55, .72, .36, .34)
    screen(.3, 2.95, 2.1, 1.3, .8, 'PRESSURE\nNOMINAL\ndo not touch', '#6fe3ff')
    box(3.4, 1.5, .25, 2.2, 1.6, .5, mat('#7c8a8f', .5, .6, noise=.2), r=.06); box(3.4, 1.5, .48, 1.95, 1.35, .05, mat('#2f9fe0', .05, coat=1, emit=.25), r=.02)
    with prop('duck'): duck(3.7, 1.2, .5, 1.3)
    spot('duck', 3.75, 1.2, .75, .36, .34)
    barrel(4.5, 2.6, '#4a6a8a'); barrel(-4.6, .8, '#4a6a8a', .9)
    with prop('toolbox'): box(-2.9, -.2, .2, .7, .45, .36, paint('#c4442c'), r=.06); tube([(-3.15, -.2, .38), (-2.9, -.2, .55), (-2.65, -.2, .38)], .03, dark())
    spot('toolbox', -2.9, -.2, .28, .42, .32)
    water_more()

def medical():
    shell(wall='#9aa9ab', floor='#6a7274', window=(-3.9, 2.9))
    box(-2.2, 1.6, .55, 2.4, 1.0, .2, steel(), r=.05); box(-2.2, 1.6, .75, 2.3, .95, .22, white(), r=.1); box(-3.0, 1.6, .95, .55, .8, .18, mat('#cfe3ea', .9), r=.09)
    for dx in (-1.05, 1.05): cyl(-2.2 + dx, 1.2, .24, .07, .5, chrome())
    screen(-.4, 2.6, 2.1, 1.1, .75, 'VITALS\n~/\\~~/\\~\n72 bpm', '#63ff9d'); cyl(-.4, 2.7, .85, .07, 1.7, steel()); spot('monitor', -.4, 2.6, 2.1, .65, .48)
    box(1.7, 2.85, 1.7, 1.6, .4, 1.9, white(), r=.1); cross(1.7, 2.62, 2.0, .7, paint('#d32f20'))
    spot('cabinet', 1.7, 2.65, 1.7, .8, .9)
    cyl(3.3, 2.4, .9, .06, 1.8, dark()); ball(3.3, 2.4, 2.0, .2, white());
    for dx in (-.07, .07): ball(3.3 + dx, 2.21, 2.03, .045, dark())
    for k in range(4): ring(3.3, 2.4, 1.55 - k * .14, .2 - k * .015, .025, white(), rot=(0, 0, 0))
    spot('skeleton', 3.3, 2.4, 1.6, .34, .7)
    table(1.2, .2, 1.8, .9, .8, '#dfe3e6')
    box(.75, .2, .9, .42, .32, .06, paint('#3f9a6a'), r=.02); words(.75, .2, .935, 'LOG', .1, white(), rot=(0, 0, 0)); spot('clipboard', .75, .2, .92, .3, .2)
    cyl(1.6, .2, 1.0, .12, .3, mat('#d6ecf4', .08, glass=.9));
    for i in range(10):
        random.seed(i); ball(1.6 + random.uniform(-.07, .07), .2 + random.uniform(-.06, .06), .9 + i * .018, .035, paint(('#d8402a', '#e3b21f', '#3f9a6a', '#2b6cb0')[i % 4]))
    spot('sweets', 1.6, .2, 1.0, .2, .24)
    leaf_plant(4.2, .9, True)
    medical_more()

def life_support():
    shell(wall='#7c7488', floor='#46404a')
    for i, x in enumerate((-3.6, -2.0)):
        box(x, 2.6, 1.6, 1.4, .8, 3.2, paint('#55585e'), r=.12)
        for k in range(14): box(x, 2.16, .7 + k * .14, 1.0, .08, .08, mat('#dfe8ea', .8, noise=.5), r=.012, rot=(.5, 0, 0))
        screen(x, 2.14, 2.85, .9, .26, f'FILTER {i + 1}', '#63ff9d')
    cyl(.4, 2.9, 2.2, .95, .2, dark(), rot=FRONT); ring(.4, 2.75, 2.2, .98, .08, chrome())
    for i in range(6):
        a = i * math.tau / 6 + .2; box(.4 + math.cos(a) * .46, 2.72, 2.2 + math.sin(a) * .46, .82, .04, .3, steel(), r=.02, rot=(0, -a - .35, 0))
    cyl(.4, 2.65, 2.2, .2, .14, chrome(), rot=FRONT); spot('fan', .4, 2.7, 2.2, .8, .8)
    box(2.9, 2.95, 2.1, 1.9, .08, 1.4, mat('#a67c52', .8, noise=.5), r=.02)
    note(2.55, 2.86, 2.4, 'CHECK\nTWICE', -.1); note(3.25, 2.86, 2.35, 'if it beeps\nit is fine', .12)
    note(2.9, 2.86, 1.75, 'For whoever\nis senior now\n- P.', .03); spot('priyanote', 2.9, 2.86, 1.75, .34, .28)
    table(2.4, .9, 1.7, .9, .8)
    screen(2.1, 1.0, 1.25, .8, .55, '> _', '#63ff9d'); spot('terminal', 2.1, 1.0, 1.25, .48, .36)
    toaster(2.95, .85, .85, .55)
    for i in range(3): barrel(-4.4 + i * .55, .5 - i * .25, '#3f9a6a', 1.3 - i * .15, .22)
    spot('tanks', -3.85, .25, .65, .7, .7)
    duck(-.9, .2, .0, .8) if False else None
    box(-.9, .3, .22, .8, .6, .42, paint('#8a6a42'), r=.06); words(-.9, -.01, .24, 'SPARE FILTERS', .075, white()); spot('box', -.9, .3, .25, .45, .3)
    life_support_more()

def oxygen():
    shell(wall='#6d8578', floor='#44504a', window=(3.6, 3.0))
    for i in range(7):
        x = -4.3 + i * .55
        cyl(x, 2.6, .95, .22, 1.8, paint('#3f9a6a' if i != 3 else '#c98a00'), r=.18); cyl(x, 2.6, 1.93, .07, .16, chrome()); ring(x, 2.6, 2.04, .1, .022, chrome(), rot=(0, 0, 0))
    box(-2.65, 2.3, 1.2, 4.0, .08, .08, dark(), r=.02); spot('yellow', -2.65, 2.4, 1.0, .3, .9)
    for x in (.2, 1.5):
        cyl(x, 2.3, .25, .6, .5, dark()); cyl(x, 2.3, 1.7, .52, 2.4, mat('#d6ecf4', .06, glass=.93, coat=1), r=.2)
        for i in range(36):
            random.seed(int(i + x * 10)); ball(x + random.uniform(-.32, .32), 2.3 + random.uniform(-.25, .25), .65 + i * .056, random.uniform(.03, .08), mat('#4f9a3f', .5, emit=.5))
        cyl(x, 2.3, 2.98, .56, .14, chrome())
    spot('algae', .85, 2.3, 1.7, 1.1, 1.1)
    screen(3.1, 2.95, 1.5, 1.2, .7, 'O2 20.9%\nbreathe\nnormally', '#63ff9d')
    valve(-.3, .6, .6, .3, '#2b6cb0'); cyl(-.3, .68, .3, .07, .6, chrome()); spot('wheel', -.3, .6, .6, .34, .34)
    astronaut(3.85, .5, '#e9e5de', .95, -.45); spot('suit', 3.85, .4, 1.1, .45, .9)
    for i in range(3): box(-2.6 + i * .12, .2, .08 + i * .09, .7, .5, .08, paint(('#c4442c', '#e3b21f', '#2b6cb0')[i]), r=.02)
    spot('manuals', -2.48, .2, .18, .42, .24)
    oxygen_more()

def pressure():
    shell(wall='#85756a', floor='#4f453d')
    for i, x in enumerate((-3.4, -1.9, -.4)):
        z = 2.5 if i != 1 else 1.9
        cyl(x, 2.95, z, .6, .2, chrome(), rot=FRONT); cyl(x, 2.82, z, .52, .03, white(), rot=FRONT)
        for k in range(11):
            a = math.radians(225 - k * 27); box(x + math.cos(a) * .41, 2.78, z + math.sin(a) * .41, .09, .01, .02, dark(), r=.003, rot=(0, -a, 0))
        a = math.radians(70 + i * 55); box(x + math.cos(a) * .17, 2.76, z + math.sin(a) * .17, .42, .015, .035, paint('#d8402a'), r=.006, rot=(0, -a, 0))
        tube([(x, 3.0, z - .6), (x, 3.0, .2)], .07, mat('#a9623f', .3, .9))
    spot('gauge', -1.9, 2.8, 1.9, .55, .55)
    cyl(2.6, 2.2, 1.1, .9, 1.9, paint('#8d949c'), r=.5); ring(2.6, 2.2, 1.1, .91, .06, chrome(), rot=(0, 0, 0))
    cyl(2.6, 1.34, 1.3, .28, .1, mat('#24404f', .03, .5, coat=1), rot=FRONT); ring(2.6, 1.3, 1.3, .3, .05, chrome()); spot('chamber', 2.6, 1.3, 1.3, .36, .36)
    table(-.75, .5, 2.4, .9, .8)
    box(-1.3, .5, .93, .7, .45, .14, paint('#5a3c28'), r=.02); words(-1.3, .5, 1.005, 'SAFETY\nRECORD', .085, mat('#f3e9cf', .8), rot=(0, 0, 0)); spot('record', -1.3, .5, .95, .42, .2)
    cyl(-.35, .45, 1.0, .12, .3, paint('#d9d2c4')); spot('pencup', -.35, .45, 1.05, .2, .26)
    for i in range(3): box(-.4 + i * .05, .45 + i * .03, 1.25, .025, .025, .34, paint(('#e3b21f', '#2b6cb0', '#c4442c')[i]), r=.008, rot=(0, (i - 1) * .25, 0))
    lamp(4.2, 2.95, 3.2, '#ffc14d', .12, 30); spot('beacon', 4.2, 2.95, 3.2, .26, .26)
    barrel(-4.5, 1.2, '#c98a00', 1.0); rocket(-4.5, 1.2, 1.0, .9); spot('rocket', -4.5, 1.2, 1.35, .28, .45)
    pressure_more()

def cold_store():
    shell(wall='#7f9bb0', floor='#56707e')
    frost = mat('#e6f4fc', .5, noise=.7)
    for x in (-3.3, 1.9):
        for z in (.7, 1.75, 2.8):
            box(x, 2.6, z, 2.9, .8, .07, steel(), r=.015)
        for dx in (-1.42, 1.42): box(x + dx, 2.25, 1.5, .09, .09, 3.0, steel(), r=.015)
    for i in range(5): crate(-4.3 + i * .55, 2.6, .98, .46, '#4f8f6a', tag='SOUP')
    for i in range(4): crate(-4.1 + i * .62, 2.6, 2.03, .48, '#4a6a8a')
    for i in range(7): cyl(.75 + i * .36, 2.6, 2.02, .09, .42, mat('#dff4ff', .05, glass=.85)); cyl(.75 + i * .36, 2.6, 2.27, .085, .08, paint('#d8402a'))
    spot('vials', 1.9, 2.6, 2.05, 1.1, .26)
    for i in range(4): crate(.85 + i * .68, 2.6, 1.0, .5, '#c98a2e')
    box(3.55, 2.45, 1.95, .55, .35, .3, paint('#f2d36a'), r=.06); words(3.55, 2.26, 1.95, 'BUTTER', .09, mat('#5a3c10', .7)); spot('butter', 3.55, 2.45, 1.95, .34, .24)
    box(0, 2.95, 3.88, 11, .3, .16, frost, r=.07)
    for i in range(110):
        random.seed(i); fx = random.uniform(-5.4, 5.4); size = random.random()
        if i % 2: cone(fx, 2.95, 3.85 - (.12 + size * .42) / 2, .004, .035 + size * .035, .12 + size * .42, mat('#dff3ff', .08, glass=.7, coat=1))
        else: ball(fx, 2.9, .03, .1 + size * .2, frost, sx=1.8, sz=.3)
    # a snowman nobody owns up to
    x, y = -.55, 1.1
    if 'snowman' not in SKIP:
        ball(x, y, .34, .36, frost); ball(x, y, .82, .25, frost); ball(x, y, 1.17, .17, frost)
        cone(x, y - .2, 1.18, .035, .004, .2, paint('#e8702a'), rot=(math.pi / 2, 0, 0))
        for dx in (-.06, .06): ball(x + dx, y - .15, 1.23, .022, dark())
    spot('snowman', x, y, .75, .42, .7)
    box(-2.6, .2, .3, 1.0, .7, .55, paint('#dfe3e6'), r=.1); screen(-2.6, -.17, .32, .6, .24, '0°', '#6fe3ff'); spot('probe', -2.6, -.15, .32, .4, .26)
    for i in range(5): ball(2.6 + (i % 3) * .2, .2 - (i // 3) * .18, .09, .1, mat('#c4442c', .4, coat=.5))
    spot('tomato', 2.8, .15, .1, .4, .2)
    cold_store_more()

def airlock():
    shell(wall='#6c7078', floor='#45474d')
    cyl(-1.0, 3.0, 1.85, 1.75, .3, paint('#8d949c'), r=.1, rot=FRONT); cyl(-1.0, 2.82, 1.85, 1.38, .16, paint('#5d666f'), r=.06, rot=FRONT)
    ring(-1.0, 2.72, 1.85, 1.42, .11, chrome())
    for i in range(14):
        a = i * math.tau / 14; bolt(-1.0 + math.cos(a) * 1.6, 2.82, 1.85 + math.sin(a) * 1.6, .06)
    cyl(-1.0, 2.68, 1.95, .46, .1, mat('#e8b99a', .9, emit=1.1), rot=FRONT); ring(-1.0, 2.62, 1.95, .48, .07, chrome()); spot('window', -1.0, 2.6, 1.95, .5, .5)
    valve(-1.0, 2.55, .9, .3, '#d8a02a'); spot('wheel', -1.0, 2.55, .9, .34, .34)
    for i, (x, c) in enumerate(((1.9, '#e08a2c'), (3.0, '#3f7fd1'))):
        astronaut(x, 2.35, c, 1.05, 0)
    spot('suits', 2.45, 2.2, 1.2, 1.0, .9)
    screen(-3.9, 2.95, 2.2, 1.3, .8, 'EVENTS\n03:00 snack\n03:00 snack', '#ffc14d'); spot('log', -3.9, 2.95, 2.2, .72, .5)
    box(-3.7, .9, .3, 1.5, .5, .1, mat('#8a5f43', .4, noise=.2), r=.02)
    for dx in (-.6, .6): box(-3.7 + dx, .9, .13, .1, .4, .26, dark(), r=.02)
    cyl(-4.0, .9, .46, .18, .22, paint('#e3b21f')); words(-4.0, .71, .46, 'NOODLES', .06, dark()); spot('noodles', -4.0, .9, .48, .24, .24)
    leather = mat('#7a5236', .6, noise=.4)
    for dx in (-.23, .23):
        x = 3.9 + dx
        box(x, .42, .05, .34, .66, .09, rubber(), r=.035)
        box(x, .42, .19, .32, .62, .22, leather, r=.1)
        cyl(x, .6, .46, .15, .46, leather, r=.04); ring(x, .6, .7, .14, .035, mat('#d9d4ca', .5), rot=(0, 0, 0))
        for k in range(3): box(x, .44, .31 + k * .09, .15, .03, .025, mat('#e9e5de', .5), r=.008)
        ball(x + .02, .2, .26, .12, mat('#8f8a80', .4, .6), sz=.4)
    spot('boots', 3.9, .5, .3, .4, .34)
    for x in (-2.95, .95): box(x, 2.9, 1.8, .14, .1, 2.6, mat('#e3b21f', .5), r=.02);
    airlock_more()

def power():
    shell(wall='#6b6258', floor='#3f3a34')
    for i, x in enumerate((-3.8, -2.55, -1.3)):
        box(x, 2.6, 1.4, 1.1, .7, 2.8, paint('#4d5560'), r=.08)
        for k in range(3):
            for j in (-.25, .25): box(x + j, 2.22, 2.2 - k * .5, .2, .08, .3, dark(), r=.03); box(x + j, 2.17, 2.24 - k * .5, .09, .09, .13, paint('#d9d4ca'), r=.02)
        screen(x, 2.22, 2.62, .6, .2, f'BUS {i + 1}', '#63ff9d')
    spot('breaker', -2.55, 2.2, 1.7, .55, .8)
    cyl(.9, 2.4, 1.2, .85, 1.9, paint('#c98a00'), r=.2);
    for k in range(9): ring(.9, 2.4, .5 + k * .18, .87, .04, mat('#a9623f', .3, .9), rot=(0, 0, 0))
    ball(.9, 2.4, 2.4, .3, mat('#7fd8ff', .2, emit=4)); light(.9, 1.5, 2.6, '#7fd8ff', 40); spot('core', .9, 2.4, 2.4, .38, .38)
    for x in (2.9, 4.1):
        box(x, 2.4, .6, 1.0, .6, 1.2, dark(), r=.08)
        for k in range(4): box(x - .33 + k * .22, 2.08, .62, .14, .03, .9, mat('#63ff9d', .4, emit=2 if k < 3 or x < 3 else 0), r=.02)
    spot('cells', 3.5, 2.1, .65, 1.1, .6)
    tube([(.9, 1.6, .3), (-.6, .4, .08), (-2.0, .9, .08), (-3.0, 1.9, .5)], .08, dark())
    tube([(1.6, 1.8, .4), (2.4, .7, .08), (3.6, 1.2, .08), (4.1, 2.0, .3)], .07, paint('#c4442c'))
    # hamster wheel: the backup generator
    ring(-.7, .3, .65, .55, .045, chrome()); ring(-.7, .55, .65, .55, .045, chrome())
    for i in range(14):
        a = i * math.tau / 14; box(-.7 + math.cos(a) * .55, .42, .65 + math.sin(a) * .55, .03, .25, .03, steel(), r=.005)
    if 'hamster' not in SKIP:
        fur = mat('#d98a3a', .9, noise=.9); cream = mat('#f6e4c4', .9, noise=.8); pink = mat('#e8908a', .6)
        ball(-.78, .4, .34, .2, fur, sx=1.2); ball(-.74, .3, .29, .14, cream, sx=1.2)
        ball(-.52, .33, .46, .16, fur); ball(-.47, .22, .42, .09, cream, sx=1.1)
        for dx in (-.64, -.42):
            ball(dx, .33, .62, .055, fur, sy=.5); ball(dx, .3, .62, .03, pink, sy=.4)
        for dx in (-.55, -.42): ball(dx, .18, .49, .027, mat('#100b09', .05, coat=1))
        ball(-.47, .13, .43, .02, pink)
        for dx in (-.88, -.62): ball(dx, .3, .16, .055, pink, sx=1.4, sz=.7)
    box(-.7, .42, .07, .9, .5, .1, dark(), r=.02); spot('hamster', -.7, .35, .6, .6, .6)
    screen(3.5, 2.95, 2.3, 1.5, .7, 'DRAW 105 W\nSUPPLY OK', '#63ff9d'); spot('board', 3.5, 2.95, 2.3, .8, .45)
    power_more()

def fabrication():
    shell(wall='#8a7060', floor='#4c3b32', window=(4.0, 3.0))
    box(-2.8, 2.0, .2, 2.0, 1.3, .4, paint('#3a3f47'), r=.08)
    for dx in (-.9, .9):
        for y in (1.45, 2.55): box(-2.8 + dx, y, 1.3, .12, .12, 1.9, steel(), r=.03)
    box(-2.8, 2.0, 2.3, 2.0, 1.3, .2, paint('#3a3f47'), r=.08)
    box(-2.8, 2.0, 1.9, .26, .26, .22, paint('#d8702a'), r=.05); cone(-2.8, 2.0, 1.72, .02, .08, .13, mat('#c8a14a', .2, 1))
    duck(-2.85, 2.0, .42, 2.0); spot('print', -2.8, 2.0, .8, .65, .5)
    box(.3, 2.95, 2.2, 2.8, .08, 1.5, mat('#a67c52', .8, noise=.5), r=.02)
    for i in range(6):
        x = -.75 + i * .42; box(x, 2.86, 2.25, .07, .05, .6, steel(), r=.02); box(x, 2.86, 2.62, .24 if i % 2 else .14, .07, .16, paint('#c4442c' if i % 2 else '#2b6cb0'), r=.03)
    spot('tools', .3, 2.86, 2.3, 1.35, .6)
    table(.4, 1.3, 2.6, 1.0, .9)
    box(-.25, 1.3, 1.02, .5, .35, .14, mat('#8d949c', .3, 1), r=.03); ring(-.25, 1.3, 1.16, .12, .03, chrome(), rot=(0, 0, 0)); spot('vise', -.25, 1.3, 1.08, .32, .24)
    for i in range(5): ring(.55 + i * .06, 1.15 + i * .03, .98 + i * .05, .2, .035, mat('#e6832c', .45), rot=(0, 0, 0))
    spot('seals', .7, 1.2, 1.08, .3, .24)
    box(1.3, 1.35, 1.0, .34, .26, .1, paint('#2f2a2c'), r=.03); screen(1.3, 1.2, 1.12, .24, .12, '♪', '#ff6aa8'); spot('radio', 1.3, 1.25, 1.08, .24, .2)
    for i, c in enumerate(('#d8402a', '#e3b21f', '#27a9bd', '#3f9a6a', '#8a4ac8')):
        x = 2.2 + (i % 3) * .7; z = .75 + (i // 3) * .75
        cyl(x, 2.75, z, .3, .24, paint(c), r=.05, rot=FRONT); cyl(x, 2.62, z, .08, .02, dark(), rot=FRONT)
    spot('spools', 2.9, 2.7, 1.1, 1.0, .6)
    for i in range(14):
        random.seed(i + 40); ring(random.uniform(-4.5, -1.6), random.uniform(-.6, .6), .05, random.uniform(.1, .22), .035, mat(('#e6832c', '#4bb3a5')[i % 2], .45), rot=(random.random() * .2, random.random() * .2, 0))
    spot('rejects', -3.0, 0, .05, 1.0, .3)
    fabrication_more()

def rover_wheel(x, y, z, r=.42):
    s.wheel(x, y, z, r)

def rover_bay():
    shell(wall='#8c6a52', floor='#5a4436')
    box(-.9, 1.7, .72, 3.4, 1.2, .32, white(), r=.12); box(.45, 1.7, 1.45, 1.0, 1.1, 1.15, white(), r=.28)
    box(.52, 1.12, 1.58, .62, .03, .46, mat('#2b5d77', .03, .4, coat=1), r=.08)
    for dx in (-2.1, -.9, .35): rover_wheel(dx, 1.02, .43)
    spot('cab', .52, 1.1, 1.55, .4, .36)
    for i in range(3): crate(-2.0 + i * .55, 1.6, 1.14, .46)
    spot('crates', -1.45, 1.4, 1.15, .85, .32)
    box(3.0, 2.9, 2.3, 2.0, .08, 1.35, mat('#e9dfc9', .8, noise=.2), r=.02)
    tube([(2.2, 2.82, 1.9), (2.7, 2.82, 2.5), (3.3, 2.82, 2.1), (3.8, 2.82, 2.7)], .022, paint('#c4442c'))
    cross(3.8, 2.8, 2.7, .2, paint('#c4442c')); words(2.6, 2.84, 2.82, 'FAR DOME', .13, mat('#3a2a20', .8)); spot('map', 3.0, 2.82, 2.3, 1.0, .65)
    for k in range(3): cyl(3.4, 1.0, .18 + k * .3, .46, .28, rubber(), r=.11); cyl(3.4, 1.0, .18 + k * .3, .2, .29, dark())
    spot('tyres', 3.4, 1.0, .5, .5, .5)
    ball(-3.9, 1.8, .42, .42, mat('#b4603a', .95, noise=1), sz=.85); ball(-3.55, 1.55, .2, .2, mat('#8f4a2e', .95, noise=1))
    ball(-4.02, 1.42, .55, .05, dark()); ball(-3.8, 1.41, .55, .05, dark()); spot('rock', -3.9, 1.7, .4, .45, .45)
    box(1.9, .2, .25, .6, .4, .46, paint('#3f9a6a'), r=.08); cross(1.9, -.01, .26, .24, white()); spot('kit', 1.9, .2, .27, .34, .3)
    barrel(-4.6, .2, '#c4442c', .9, .3)
    rover_bay_more()

def ship_shell():
    """Round and grown, not bolted: nothing in Pim's ship has a corner."""
    wall = mat('#3f7f68', .45, coat=.5, noise=.06)
    for i in range(-6, 7):
        cx = i * .95; back = 3.2 - (i * .13) ** 2 * 1.6
        ball(cx, back + .5, 2.0, 1.0, wall, sx=.72, sy=.55, sz=3.4)
        tube([(cx + .47, back - .05, 0), (cx + .47, back + .15, 2.6), (cx * .82, back - .5, 4.6)], .05, mat('#6fcf8a', .3, coat=.8))
    box(0, 0, -.2, 24, 7.4, .4, mat('#2c4b44', .3, coat=.5, noise=.08), r=.02)
    for r in (1.3, 2.5, 3.8): ring(0, .2, .004, r, .018, mat('#6fcf8a', .4, emit=.9), rot=(0, 0, 0))
    for x in (-3.4, -1.1, 1.1, 3.4): ball(x, 2.0, 4.55, .17, mat('#ffb08a', .3, emit=4), sz=.55)

def ship():
    ship_shell()
    glow = mat('#ff8a5c', .3, emit=2.6)
    # the window, with home in it
    cyl(0, 3.0, 2.6, 1.05, .1, mat('#150f2a', .9), rot=FRONT); ring(0, 2.9, 2.6, 1.08, .13, mat('#6fcf8a', .25, coat=.8))
    for i in range(60):
        random.seed(i + 7); a, r = random.uniform(0, math.tau), random.random() ** .5 * .95
        ball(math.cos(a) * r, 2.93, 2.6 + math.sin(a) * r, random.uniform(.006, .022), mat('#ffffff', .3, emit=3))
    ball(.35, 2.9, 2.85, .2, mat('#c4603a', .8, emit=.6, noise=.6), sy=.2)
    spot('window', 0, 2.9, 2.6, 1.0, 1.0)
    # a nest, which is a bed if you have three feet
    ring(-3.0, 1.5, .32, .85, .3, mat('#c2410c', .9, noise=.8), rot=(0, 0, 0))
    ball(-3.0, 1.5, .24, .72, mat('#f1c9a8', .95, noise=.6), sz=.3)
    for dx in (-.3, .1): ball(-3.0 + dx, 1.4, .52, .2, mat('#fff0dc', .95, noise=.5), sx=1.5, sz=.7)
    spot('nest', -3.0, 1.4, .4, 1.0, .45)
    # the helm: a mushroom of glass with three handprints
    cone(1.9, 1.2, .45, .32, .16, .9, mat('#2f8f62', .35, coat=.5))
    ball(1.9, 1.2, .98, .55, mat('#a8f0e4', .06, glass=.45, coat=1, emit=.35), sz=.32)
    for dx, dy in ((-.26, -.1), (0, -.22), (.26, -.1)): ball(1.9 + dx, 1.2 + dy, 1.15, .07, glow, sz=.4)
    spot('helm', 1.9, 1.2, 1.0, .55, .34)
    # relatives, framed
    box(-2.35, 2.45, 2.35, 1.15, .1, .85, mat('#e8b99a', .5), r=.1); box(-2.35, 2.38, 2.35, .98, .03, .7, mat('#241a3a', .8), r=.04)
    for k, (dx, z, sc_) in enumerate(((-.3, 2.24, .13), (0, 2.34, .17), (.3, 2.2, .11))):
        ball(-2.35 + dx, 2.3, z, sc_, mat('#6fcf8a', .5, emit=.35), sy=.4)
        for ex in (-.05, .05): ball(-2.35 + dx + ex, 2.22, z + .03, .028, dark())
        for ex in (-.07, .07): ball(-2.35 + dx + ex, 2.26, z + sc_ + .07, .022, glow)
    spot('album', -2.35, 2.35, 2.35, .62, .48)
    # jars of things Earth left lying about
    box(2.9, 2.35, 1.75, 1.9, .5, .09, mat('#6fcf8a', .3, coat=.8), r=.04)
    for i, c in enumerate(('#c4603a', '#e3b21f', '#d8d2c8')):
        x = 2.3 + i * .6
        cyl(x, 2.35, 2.1, .2, .55, mat('#d6ecf4', .08, glass=.9), r=.08); cyl(x, 2.35, 1.96, .17, .26, mat(c, .9, noise=.9)); cyl(x, 2.35, 2.42, .15, .08, dark())
    spot('jars', 2.9, 2.35, 2.1, .95, .4)
    # a pot of something that is still deciding
    cyl(.25, .5, .2, .34, .4, mat('#8a4ac8', .4, coat=.6), r=.1)
    for i in range(14):
        random.seed(i + 90); ball(.25 + random.uniform(-.2, .2), .5 + random.uniform(-.15, .15), .42 + random.random() * .16, random.uniform(.06, .11), mat('#b8e05a', .4, emit=.5))
    spot('stew', .25, .5, .4, .4, .36)
    # spare feelers on a stand
    cyl(3.75, .7, .45, .05, .9, chrome()); ball(3.75, .7, .95, .18, mat('#f1c9a8', .7))
    for dx in (-1, 1):
        tube([(3.75 + dx * .08, .7, 1.08), (3.75 + dx * .16, .7, 1.4), (3.75 + dx * .3, .7, 1.46)], .022, mat('#6fcf8a', .4))
        ball(3.75 + dx * .3, .7, 1.46, .08, glow)
    spot('feelers', 3.75, .7, 1.25, .45, .4)
    ship_more()

# ---------------------------------------------------------------- Codebase: where the team meets and works (js/codebase-data.js has the same seat numbers)
SEAT = .36          # top of a chair seat: the crew's sit clip is lifted onto this
def chair(x, y, face=0, c='#38566b'):
    """face 0: whoever sits looks at the camera. 1: looks toward +x. -1: toward -x."""
    box(x, y, SEAT - .045, .56, .52, .09, mat(c, .85, noise=.5), r=.035)
    cyl(x, y, (SEAT - .09) / 2, .05, SEAT - .09, chrome()); cyl(x, y, .025, .27, .05, dark())
    bx, by, w, d = (x, y + .3, .52, .09) if face == 0 else (x - face * .32, y, .09, .5)
    box(bx, by, SEAT + .38, w, d, .5, mat(c, .85, noise=.5), r=.04)
    box(bx if face == 0 else bx + face * .02, by - .02 if face == 0 else by, SEAT + .06, .08, .08, .22, dark(), r=.02)

def monitor(x, y, z, turn=0.0, sticker='#e3b21f'):
    """Seen from behind: the person at the desk sits beyond it, looking back at the camera."""
    box(x, y, z + .02, .24, .16, .03, dark(), r=.012); box(x, y + .02, z + .12, .05, .04, .2, dark(), r=.012)
    box(x, y, z + .34, .56, .045, .36, mat('#2c3036', .35, .3), r=.022, rot=(0, 0, turn))
    box(x, y - .028, z + .35, .14, .006, .1, paint(sticker), r=.01, rot=(0, 0, turn))
    box(x + .2, y - .028, z + .21, .025, .006, .012, mat('#63ff9d', .4, emit=3), r=0, rot=(0, 0, turn))

def desk(x, y, key, c='#8a5f43', sticker='#e3b21f', side=1, extra=None):
    """A desk 1.4 wide with its chair behind (at y + .66). The monitor stands to one side so the face stays clear."""
    top = mat(c, .38, coat=.25, noise=.18)
    box(x, y, .62, 1.4, .72, .06, top, r=.022)
    for dx in (-.64, .64): box(x + dx, y, .295, .07, .62, .59, dark(), r=.02)
    box(x, y - .3, .38, 1.22, .035, .36, mat('#4d5a66', .6, noise=.15), r=.012)                # modesty panel: the nameplate goes here
    monitor(x + side * .46, y + .02, .65, side * -.28, sticker)
    box(x - side * .02, y + .2, .657, .42, .16, .018, mat('#d9d4ca', .5), r=.008)                 # keyboard
    ball(x - side * .3, y + .18, .668, .035, mat('#d9d4ca', .4), sz=.55)                          # mouse
    chair(x, y + .66)
    if extra: extra(x - side * .48, y - .05)
    spot(key, x, y, .95, .7, .42)

def door(x, label, c='#4d5a66'):
    """A doorway in the back wall; the page puts a button over it."""
    box(x, 3.04, 1.24, 1.5, .12, 2.52, dark(), r=.05)
    box(x, 2.97, 1.2, 1.26, .08, 2.34, paint(c), r=.05)
    box(x, 2.915, 1.62, .62, .02, .5, mat('#ffd9a0', .3, emit=.75), r=.08)                 # light from next door
    box(x + .42, 2.9, 1.05, .08, .08, .26, chrome(), r=.02)
    words(x, 2.88, 2.62, label, .17, mat('#63ff9d', .5, emit=2.4))
    box(x, 2.95, 2.62, max(1.0, len(label) * .14), .04, .28, dark(), r=.02)
    spot('door-' + label.lower().replace(' ', '-'), x, 2.95, 1.3, .66, 1.2)

def vista(x, z, w=2.3, h=1.35):
    """A wide window onto Mars."""
    box(x, 3.07, z, w + .2, .1, h + .2, mat('#4a3733', .25, .9), r=.1)
    box(x, 3.02, z, w, .02, h, mat('#e8b99a', .9, emit=1.15), r=.06)
    for dx, rr, sx in ((-w * .28, .26, 2.3), (w * .22, .2, 2.0), (w * .02, .14, 3.4)):
        ball(x + dx, 3.0, z - h * .36, rr, mat('#b4603a', .9, emit=.75), sx=sx, sy=.05, sz=.6)
    box(x, 3.0, z - h * .43, w - .06, .02, h * .12, mat('#9c4f30', .9, emit=.75), r=.01)
    ball(x + w * .28, 2.99, z + h * .24, .08, mat('#fff3d8', .5, emit=2.5), sy=.1)
    box(x, 2.97, z, .05, .04, h, mat('#4a3733', .3, .9), r=.01)

def rack(x, y):
    box(x, y, 1.15, .9, .7, 2.3, mat('#22262c', .4, .5), r=.06)
    for k in range(9):
        box(x, y - .36, .3 + k * .22, .74, .02, .15, mat('#3a414b', .35, .6), r=.012)
        box(x - .27 + (k % 3) * .06, y - .375, .3 + k * .22, .035, .01, .035, mat(('#63ff9d', '#63ff9d', '#ffc14d')[k % 3], .4, emit=3), r=0)

def sign(x, z, body, w=2.2, c='#ffd23a'):
    box(x, 3.0, z, w, .08, .42, dark(), r=.04); words(x, 2.95, z, body, .2, mat(c, .5, emit=2.2))

def coffee_point(x, y):
    box(x, y, .42, 1.2, .62, .84, paint('#5d666f'), r=.06); box(x, y, .87, 1.3, .68, .06, white(), r=.02)
    box(x - .25, y + .05, 1.12, .36, .3, .44, paint('#c4442c'), r=.08); box(x - .25, y - .12, 1.04, .12, .06, .1, chrome(), r=.02)
    lamp(x - .25, y - .1, 1.24, '#63ff9d', .025, 2)
    for i, c in enumerate(('#d9d2c4', '#2f9fb5', '#e3b21f')): cyl(x + .12 + i * .17, y - .08, .97, .06, .13, paint(c))
    spot('coffee', x, y, 1.1, .7, .5)

def meeting():
    shell(wall='#5f6f86', floor='#3b3f4c')
    # the wall screen: the page draws what is on it (js/pages/codebase.js), so it stays dark here
    box(0, 3.0, 2.62, 3.5, .1, 1.62, dark(), r=.07); box(0, 2.94, 2.62, 3.3, .02, 1.44, mat('#0a1420', .12, coat=1), r=.01)
    for dx in (-1.62, 1.62): lamp(dx, 2.93, 1.9, '#63ff9d', .022, 1)
    spot('screen', 0, 2.94, 2.62, 1.65, .72)
    # whiteboard: how a review goes
    box(-3.95, 3.02, 2.35, 2.1, .06, 1.35, mat('#eef0ea', .25, coat=.6), r=.03)
    for dz in (-.72, .72): box(-3.95, 2.99, 2.35 + dz, 2.18, .08, .07, chrome(), r=.015)
    words(-3.95, 2.97, 2.72, 'HOW WE SHIP', .17, mat('#24404f', .7))
    for i, t in enumerate(('1  read it', '2  run it', '3  then decide')): words(-4.0, 2.97, 2.36 - i * .25, t, .15, mat(('#2b6cb0', '#2e8b57', '#c4442c')[i], .7))
    for i in range(3): box(-4.5 + i * .28, 2.96, 1.6, .18, .06, .05, paint(('#2b6cb0', '#2e8b57', '#c4442c')[i]), r=.012)
    spot('board', -3.95, 2.97, 2.35, 1.05, .68)
    sign(3.0, 3.35, 'CODEBASE', 2.0)
    note(2.55, 3.0, 2.35, 'NO DEPLOYS\nON FRIDAY', -.07); note(3.3, 3.0, 2.3, 'who took\nthe HDMI', .09); spot('notes', 2.9, 3.0, 2.32, .75, .28)
    door(4.7, 'OFFICE')
    # the table and six chairs
    box(0, .45, .64, 4.5, 1.1, .09, mat('#7a5236', .32, coat=.35, noise=.2), r=.3)
    for dx in (-1.6, 1.6):
        cyl(dx, .45, .31, .13, .6, dark()); cyl(dx, .45, .03, .42, .06, dark())
    for x in (-1.65, -.55, .55, 1.65): chair(x, 1.28)
    chair(-2.62, .45, 1); chair(2.62, .45, -1)
    # on the table
    cyl(0, .4, .71, .17, .05, dark()); ball(0, .4, .75, .045, mat('#63ff9d', .3, emit=2.5)); spot('puck', 0, .4, .73, .28, .18)
    for x, y, c in ((-1.25, .2, '#e3b21f'), (.95, .28, '#2f9fb5'), (1.9, .55, '#d9d2c4')): cyl(x, y, .76, .065, .15, paint(c))
    for x, t in ((-1.75, .18), (-.6, -.12), (.6, .08), (1.6, -.2)):
        box(x, .2, .695, .34, .26, .012, mat('#f1ecdd', .9), r=.004, rot=(0, 0, t))
    box(.35, .68, .705, .46, .3, .025, mat('#9aa3ad', .3, .8), r=.008, rot=(0, 0, .15))
    coffee_point(-4.55, .9)
    leaf_plant(3.55, 2.3, True); leaf_plant(-3.25, 2.35, True)
    barrel(4.75, .3, '#4a6a8a', .8, .3)

def office():
    shell(wall='#7d7668', floor='#4c443c')
    cam = bpy.context.scene.camera; cam.data.lens = 30; cam.location = (0, -10.0, 4.2)
    cam.rotation_euler = (Vector((0, .5, 1.35)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    # the ship board on the back wall: the page draws the day's state on it
    box(0, 3.0, 2.72, 3.1, .1, 1.45, dark(), r=.07); box(0, 2.94, 2.72, 2.92, .02, 1.28, mat('#0a1420', .12, coat=1), r=.01)
    spot('board', 0, 2.94, 2.72, 1.46, .64)
    sign(0, 3.75, 'CODEBASE', 2.0)
    vista(-3.25, 2.55); vista(3.25, 2.55)
    door(-5.45, 'MEETING'); door(5.45, 'BREAK ROOM', '#6a5a4d')
    for i, c in enumerate(('#c4442c', '#2b6cb0', '#e3b21f', '#3f9a6a', '#8a7a9a', '#d9d2c4')): book(-2.75 + i * .14, 2.85, 1.18, c, .3, .11)
    box(-2.4, 2.88, 1.15, 1.2, .34, .05, steel(), r=.012); duck(-1.95, 2.82, 1.18, .55); spot('shelf', -2.4, 2.85, 1.35, .6, .28)
    box(2.4, 3.04, 1.45, 1.4, .04, .8, mat('#a67c52', .85, noise=.5), r=.02)
    note(2.1, 3.0, 1.5, 'STAND UP\n09:00 sharp-ish', -.06); note(2.75, 3.0, 1.35, 'it works on\nmy rover', .1); spot('corkboard', 2.4, 3.0, 1.45, .72, .42)
    # the team: two desks at the back, two in the middle, two up front beside yours
    mugs = lambda c: (lambda x, y: cyl(x, y, .715, .055, .13, paint(c)))
    def papers(x, y):
        for i in range(5): box(x, y, .66 + i * .014, .28, .34, .012, mat('#f1ecdd', .9), r=.003, rot=(0, 0, i * .09 - .2))
    def plantlet(x, y): cone(x, y, .72, .07, .095, .13, mat('#9c5a3c', .6, noise=.2)); ball(x, y, .87, .1, mat('#4f9a3f', .6, noise=.8), sz=1.1)
    def wrench(x, y): box(x, y, .66, .3, .06, .02, chrome(), r=.008, rot=(0, 0, .5)); ring(x + .15, y + .08, .66, .055, .02, chrome(), rot=(0, 0, 0))
    def toast(x, y): toaster(x, y, .65, .48)
    desk(-1.4, 1.45, 'desk1', sticker='#c4571f', side=-1, extra=papers)
    desk(1.4, 1.45, 'desk2', sticker='#17898a', side=1, extra=wrench)
    desk(-4.05, .7, 'desk3', sticker='#b8417a', side=-1, extra=toast)
    desk(4.05, .7, 'desk4', sticker='#8a4fe0', side=1, extra=mugs('#8a4fe0'))
    desk(-4.6, -1.0, 'desk5', sticker='#2e8b57', side=-1, extra=plantlet)
    desk(4.6, -1.0, 'desk6', sticker='#3fb83c', side=1, extra=mugs('#3fb83c'))
    # yours, in the foreground: the screen faces the player and the page draws your queue on it
    top = mat('#8a5f43', .38, coat=.25, noise=.18)
    box(0, -1.65, .5, 2.3, .66, .06, top, r=.022)
    for dx in (-1.06, 1.06): box(dx, -1.65, .235, .08, .58, .47, dark(), r=.02)
    box(0, -1.52, .545, .3, .2, .03, dark(), r=.012); box(0, -1.5, .62, .06, .05, .14, dark(), r=.012)
    box(0, -1.52, .98, 1.16, .06, .68, mat('#2c3036', .35, .3), r=.025); box(0, -1.555, .98, 1.08, .012, .6, mat('#0a1420', .12, coat=1), r=.006)
    spot('mine', 0, -1.56, .98, .54, .3)
    box(0, -1.86, .542, .52, .17, .018, mat('#d9d4ca', .5), r=.008); ball(.4, -1.86, .556, .038, mat('#d9d4ca', .4), sz=.55)
    cyl(-.82, -1.65, .6, .065, .14, paint('#ffd23a')); duck(.82, -1.62, .53, .55)
    spot('duck', .82, -1.62, .66, .16, .18)
    box(0, .5, .004, 9.6, 3.2, .006, mat('#2f4a55', .95, noise=.9), r=0)
    rack(-6.75, 2.45); rack(6.75, 2.45)
    coffee_point(-6.25, .5)
    leaf_plant(6.2, .2, True); leaf_plant(-4.55, 2.55, True); leaf_plant(4.55, 2.55, True)
    barrel(6.3, -.9, '#c98a00', .7, .26)

def lounge():
    shell(wall='#8a6f62', floor='#4a3f3a')
    vista(.2, 2.55, 4.2, 1.6)
    door(-4.6, 'OFFICE')
    sign(3.9, 3.35, 'BREAK ROOM', 2.3)
    cork = mat('#a67c52', .85, noise=.5)
    box(3.75, 3.04, 2.2, 1.6, .04, 1.0, cork, r=.02); note(3.4, 3.0, 2.25, 'whose mug\nis this', -.07); note(4.1, 3.0, 2.1, 'ping pong\nladder\n1. HAB', .08); spot('ladder', 3.75, 3.0, 2.2, .82, .52)
    # the sofa: three places, facing you
    sofa = mat('#b5532a', .9, noise=.6)
    box(-1.2, 1.75, .2, 3.0, .85, .3, sofa, r=.1); box(-1.2, 2.2, .68, 3.0, .24, .75, sofa, r=.12)
    for dx in (-1.62, 1.62): box(-1.2 + dx, 1.8, .4, .3, .95, .5, sofa, r=.12)
    for i, c in enumerate(('#e3b21f', '#2f9fb5')): box(-2.25 + i * 2.1, 1.98, .6, .42, .18, .36, mat(c, .9, noise=.5), r=.09, rot=(0, .15 - i * .3, 0))
    spot('sofa', -1.2, 1.9, .6, 1.5, .5)
    cyl(-1.2, .5, .42, .62, .07, mat('#7a5236', .32, coat=.35, noise=.2)); cyl(-1.2, .5, .2, .07, .4, dark()); cyl(-1.2, .5, .02, .34, .04, dark())
    cyl(-1.45, .45, .52, .06, .13, paint('#2f9fb5')); cyl(-.95, .6, .52, .06, .13, paint('#e3b21f')); box(-1.15, .3, .47, .34, .24, .025, mat('#f1ecdd', .9), r=.004, rot=(0, 0, .2))
    spot('table', -1.2, .5, .5, .6, .24)
    # ping pong
    box(2.7, .5, .62, 2.1, 1.15, .07, mat('#1f6b52', .35, coat=.3), r=.02); box(2.7, .5, .66, .03, 1.15, .006, white(), r=0)
    box(2.7, .5, .73, .02, 1.22, .13, mat('#dfe3e6', .6, noise=.8), r=.004)
    for dx in (-.85, .85):
        for dy in (-.4, .4): box(2.7 + dx, .5 + dy, .3, .07, .07, .58, dark(), r=.015)
    ball(2.2, .2, .69, .035, white()); cyl(3.35, .75, .67, .13, .025, paint('#c4442c')); box(3.55, .75, .67, .2, .05, .025, mat('#8a5f43', .5), r=.008)
    spot('pingpong', 2.7, .5, .7, 1.1, .4)
    for x, y, c in ((-4.0, -.5, '#6a4fd0'), (.9, -1.0, '#2e8b57')):
        ball(x, y, .2, .46, mat(c, .9, noise=.7), sz=.52); ball(x, y + .2, .4, .28, mat(c, .9, noise=.7), sz=.9)
    cyl(-1.2, .4, .006, 2.1, .006, mat('#2f4a55', .95, noise=.9), r=0)
    coffee_point(-4.55, 1.3)
    leaf_plant(1.0, 2.45, True); leaf_plant(4.6, 1.9, True); leaf_plant(-3.0, 2.45, True)

# ---------------------------------------------------------------- dressing: the small stuff that makes a room lived in (none of it is clickable)
# Wall things keep their back at y 3.1 and their front behind y 2.95, so the Stage does not treat them as furniture; floor paint and floor
# cables stay under 5 cm, so nobody walks round them.
def ink(c='#2a1d16'): return mat(c, .75)
def glow(c, e=2.4): return mat(c, .4, emit=e)
def brass(): return mat('#c8a14a', .22, 1.0, noise=.04)
def copper(): return mat('#a9623f', .3, .9, noise=.05)

def pipe(z, x0, x1, m=None, r=.05, y=2.99):
    m = m or copper()
    cyl((x0 + x1) / 2, y, z, r, x1 - x0, m, r=0, rot=SIDE)
    n = max(2, int((x1 - x0) / 1.5) + 1)
    for i in range(n):
        x = x0 + .12 + (x1 - x0 - .24) * i / (n - 1)
        ring(x, y, z, r + .012, .018, dark(), rot=SIDE); box(x, 3.06, z, .06, .1, r * 2 + .08, dark(), r=.01)

def conduit(points, r=.026, c='#8f9499'):
    """A run of thin pipe along the back wall through (x, z) corners, with a fitting at each corner."""
    m = mat(c, .35, .8)
    for (ax, az), (bx, bz) in zip(points, points[1:]):
        if abs(bx - ax) > abs(bz - az): cyl((ax + bx) / 2, 3.04, az, r, abs(bx - ax), m, r=0, rot=SIDE)
        else: cyl(ax, 3.04, (az + bz) / 2, r, abs(bz - az), m, r=0)
    for x, z in points: box(x, 3.05, z, r * 3.6, .08, r * 3.6, dark(), r=.015)

def jbox(x, z, c='#8d949c'):
    box(x, 3.05, z, .24, .1, .3, paint(c), r=.025)
    for dz in (-.09, .09): bolt(x, 2.99, z + dz, .018)

def plate(x, z, body, w=.8, h=.34, face='#f0e6cc', col='#2a1d16', size=None, y=3.06):
    box(x, y, z, w, .04, h, mat(face, .6, noise=.05), r=.015)
    lines = body.split('\n')
    size = size or min(h / (len(lines) * 1.45), w / (max(map(len, lines)) * .7))
    words(x, y - .027, z, body, size, mat(col, .7))
    for dx in (-1, 1): bolt(x + dx * (w / 2 - .035), y - .03, z + h / 2 - .035, .014)

def vent(x, z, w=.8, h=.4):
    box(x, 3.07, z, w, .06, h, mat('#3a3f45', .4, .6), r=.025)
    for i in range(int((h - .08) / .07)):
        box(x, 3.02, z - h / 2 + .07 + i * .07, w - .1, .04, .03, steel(), r=.006, rot=(.5, 0, 0))

def hazard(x0, x1, y, d=.16):
    box((x0 + x1) / 2, y, .006, x1 - x0, d, .004, mat('#e3b21f', .5), r=0)
    n = int((x1 - x0) / .26)
    for i in range(n):
        x = x0 + .13 + i * (x1 - x0) / n
        box(x, y, .0095, .09, d * 1.25, .003, dark(), r=0, rot=(0, 0, -.62))

def cord(points, c='#1d1a19', r=.022):
    tube([(x, y, r + .003) for x, y in points], r, mat(c, .6))

def wheel_flat(x, y, z, r, m):
    ring(x, y, z, r, r * .2, m, rot=FRONT)
    for a in (0, 1.05, 2.1): box(x, y, z, r * 1.9, .035, .04, m, r=.012, rot=(0, a, 0))
    ball(x, y - .03, z, r * .2, chrome())

def dial(x, y, z, r, needle, rim=None, label=None):
    cyl(x, y, z, r, .1, rim or chrome(), rot=FRONT); cyl(x, y - .055, z, r * .86, .012, white(), r=0, rot=FRONT)
    for k in range(9):
        a = math.radians(225 - k * 33.75); box(x + math.cos(a) * r * .68, y - .066, z + math.sin(a) * r * .68, r * .15, .006, r * .035, dark(), r=0, rot=(0, -a, 0))
    a = math.radians(needle); box(x + math.cos(a) * r * .3, y - .072, z + math.sin(a) * r * .3, r * .66, .008, r * .07, paint('#d8402a'), r=0, rot=(0, -a, 0))
    ball(x, y - .072, z, r * .09, dark())
    if label: words(x, y - .068, z - r * .42, label, r * .2, ink())

def side_table(x, y, w, h, d=.6, c='#8a5f43'):
    box(x, y, h, w, d, .08, mat(c, .4, coat=.2, noise=.2), r=.025)
    for dx in (-w / 2 + .07, w / 2 - .07):
        for dy in (-d / 2 + .07, d / 2 - .07): box(x + dx, y + dy, (h - .04) / 2, .06, .06, h - .04, dark(), r=.012)

# ---------------------------------------------------------------- five more things to look at in each room, and the dressing round them
def kitchen_more():
    # kettle
    x, y = -1.93, 2.4
    cyl(x, y, 1.12, .22, .06, dark()); cyl(x, y, 1.34, .2, .38, paint('#d8402a'), r=.11); ball(x, y, 1.52, .15, paint('#d8402a'), sz=.55)
    ball(x, y, 1.63, .045, dark())
    tube([(x - .15, y, 1.3), (x - .3, y, 1.42), (x - .36, y, 1.56)], .037, paint('#d8402a'))
    tube([(x - .02, y, 1.6), (x + .2, y, 1.7), (x + .31, y, 1.48), (x + .18, y, 1.26)], .03, dark())
    lamp(x, y - .2, 1.22, '#63ff9d', .016, 1)
    spot('kettle', x, y, 1.38, .34, .3)
    # kitchen scales
    x, y = -1.24, 2.32
    box(x, y, 1.19, .46, .36, .2, paint('#3f9a6a'), r=.06); dial(x, y - .17, 1.2, .11, 120)
    cyl(x, y, 1.32, .035, .08, chrome()); cyl(x, y, 1.38, .24, .04, chrome())
    for dx, dz, c in ((-.07, 1.45, '#d8402a'), (.08, 1.44, '#e3b21f')): ball(x + dx, y, dz, .075, mat(c, .35, coat=.5))
    spot('scales', x, y, 1.3, .26, .24)
    # recipe book, open on a stand
    x, y = -3.6, 2.3
    box(x, y + .06, 1.13, .5, .22, .05, mat('#6d4a2a', .5), r=.015)
    for s_ in (-1, 1):
        box(x + s_ * .17, y, 1.38, .34, .05, .46, paint('#8a3b2a'), r=.012, rot=(-.22, 0, s_ * .1))
        box(x + s_ * .165, y - .036, 1.385, .3, .012, .41, mat('#f6efdc', .9), r=.004, rot=(-.22, 0, s_ * .1))
    words(x - .165, y - .05, 1.52, 'SOUP', .07, ink('#a03a20'), rot=(math.pi / 2 - .22, 0, -.1))
    for i in range(4):
        box(x - .165, y - .062 - .012 * (3 - i), 1.43 - i * .06, .22, .004, .014, ink('#6a5a4a'), r=0, rot=(-.22, 0, -.1))
        box(x + .165, y - .062 - .012 * (3 - i), 1.43 - i * .06, .22, .004, .014, ink('#6a5a4a'), r=0, rot=(-.22, 0, .1))
    ball(x + .165, y - .05, 1.52, .045, paint('#c4442c'), sy=.2)
    spot('recipebook', x, y, 1.36, .35, .3)
    # wall calendar
    x, z = 1.4, 2.32
    box(x, 3.06, z, .86, .04, 1.0, mat('#f6efdc', .85, noise=.05), r=.02)
    box(x, 3.035, z + .36, .86, .02, .26, paint('#c4442c'), r=.008); words(x, 3.02, z + .36, 'SOL 214', .12, white())
    for i in range(5):
        for j in range(4):
            cx, cz = x - .3 + i * .15, z + .12 - j * .15
            box(cx, 3.035, cz, .12, .006, .12, mat('#d9cfba', .8), r=.004)
            if j * 5 + i < 11: words(cx, 3.028, cz, 'x', .11, ink('#2b6cb0'))
    ring(x + .15, 3.025, z - .18, .075, .012, paint('#d8402a'))
    for dx in (-.28, .28): ring(x + dx, 3.02, z + .53, .045, .012, chrome())
    spot('calendar', x, 3.0, z, .46, .53)
    # sorting bins
    x, y = 4.85, 1.45
    for dx, c, tag in ((-.22, '#3f9a6a', 'FOOD'), (.24, '#2b6cb0', 'CANS')):
        box(x + dx, y, .34, .42, .42, .68, paint(c), r=.07); box(x + dx, y, .72, .46, .46, .09, dark(), r=.035)
        words(x + dx, y - .215, .42, tag, .09, white()); box(x + dx, y - .24, .04, .18, .1, .03, chrome(), r=.008)
    box(x - .22, y, .79, .16, .1, .05, mat('#e3b21f', .5), r=.02)
    spot('bins', x, y, .42, .46, .42)

    # tiles behind the counter
    for i in range(20):
        for j in range(3):
            box(-3.72 + i * .262, 3.08, 1.24 + j * .22, .245, .03, .205, mat('#e8d9c4' if (i * 3 + j) % 7 else '#c4785a', .18, coat=.6), r=.012)
    # pans on a rail
    box(-1.5, 2.98, 3.5, 2.9, .05, .05, chrome(), r=.012)
    for x in (-2.9, -.1): box(x, 3.05, 3.5, .08, .12, .08, dark(), r=.01)
    for x, r in ((-2.6, .24), (-1.95, .18)):
        box(x, 2.96, 3.36, .05, .03, .26, dark(), r=.012); cyl(x, 2.95, 3.2 - r + .03, r, .1, mat('#3a3d42', .3, .9), r=.03, rot=FRONT)
        cyl(x, 2.89, 3.2 - r + .03, r * .72, .02, mat('#55595f', .25, .9), r=0, rot=FRONT)
    for x, kind in ((-1.35, 0), (-.95, 1), (-.55, 2)):
        box(x, 2.96, 3.27, .035, .025, .42, chrome(), r=.008)
        if kind == 0: ball(x, 2.95, 3.02, .09, chrome(), sy=.5)
        elif kind == 1: box(x, 2.95, 3.01, .14, .03, .18, chrome(), r=.03)
        else:
            for dx in (-.05, 0, .05): box(x + dx, 2.95, 3.0, .022, .025, .2, chrome(), r=.008)
    # a jar of spoons, a chopping board, a tea towel
    cyl(.55, 2.75, 1.21, .1, .24, paint('#e9e5de'), r=.03)
    for dx, t in ((-.05, -.25), (.02, .05), (.07, .3)): box(.55 + dx, 2.75, 1.42, .025, .025, .3, mat('#a0724a', .5), r=.008, rot=(0, t, 0)); ball(.55 + dx * 2.6, 2.75, 1.57, .04, mat('#a0724a', .5), sy=.5)
    box(-.55, 2.12, 1.11, .6, .34, .03, mat('#b98a5a', .5, noise=.2), r=.02)
    for i, dx in enumerate((-.14, -.03, .1)): ball(-.55 + dx, 2.12, 1.16, .048, mat(('#e8702a', '#e8702a', '#4f9a3f')[i], .45))
    box(-1.67, 2.04, .5, .34, .03, .5, mat('#e9e5de', .95, noise=.6), r=.012)
    for dz in (-.14, -.08): box(-1.67, 2.02, .5 + dz, .342, .006, .025, mat('#2f9fb5', .9), r=0)
    # clock, signs, pipes, a vent
    dial(-4.75, 2.98, 3.05, .34, 30, rim=paint('#4a6a8a'))
    plate(-4.75, 2.25, 'WASH YOUR\nOWN MUG', .9, .42)
    plate(2.45, 1.9, 'HOT WATER\n2 CUPS EACH', .72, .34)
    pipe(3.98, -6.6, 6.6, mat('#8f9499', .3, .9), .045)
    conduit([(2.05, 3.98), (2.05, 1.35), (1.75, 1.35)]); jbox(2.05, 1.35)
    vent(-3.62, 3.45, .7, .34)
    for i in range(3): tube([(4.95 + i * .12, 3.0, 3.98), (4.97 + i * .12, 2.98, 3.3), (4.95 + i * .12, 3.02, 2.9)], .02, mat(('#c4442c', '#e3b21f', '#2b6cb0')[i], .5))
    jbox(5.07, 2.82, '#5d666f')
    # a sack and a crate of potatoes by the counter
    ball(-5.1, 2.45, .28, .3, mat('#b89a6a', .95, noise=.9), sz=1.05); ring(-5.1, 2.45, .57, .11, .035, mat('#6d4a22', .7), rot=(0, 0, 0)); words(-5.1, 2.14, .3, 'RICE', .12, ink('#5a3c10'))
    hazard(3.2, 4.6, 1.55)
    cord([(1.6, 2.9), (2.4, 2.55), (3.1, 2.8)])

def quarters_more():
    # alarm clock on Marcus's locker: two bells and a hammer
    x, y, z = -1.45, 2.45, 2.46
    for dx in (-.11, .11): box(x + dx, y, 2.23, .06, .1, .1, chrome(), r=.02, rot=(0, -dx * 3, 0))
    dial(x, y, z, .21, 60, rim=paint('#d8402a'))
    for dx in (-.15, .15): ball(x + dx, y, z + .21, .095, brass(), sz=.75, rot=(0, dx * 3, 0)); ball(x + dx * 1.15, y, z + .3, .022, dark())
    box(x, y, z + .28, .04, .04, .11, chrome(), r=.01); ball(x, y, z + .34, .03, dark())
    spot('alarmclock', x, y, z + .05, .3, .34)
    # chore chart
    x, z = -1.72, 3.28
    box(x, 3.06, z, 1.12, .04, .84, mat('#f6efdc', .85, noise=.05), r=.02)
    box(x, 3.035, z + .31, 1.12, .02, .2, paint('#2b6cb0'), r=.008); words(x, 3.02, z + .31, 'CHORES', .13, white())
    for j, (n, c) in enumerate((('JO', '#e08a2c'), ('MARCUS', '#3f9a6a'), ('PRIYA', '#8a4ac8'), ('YOU', '#c4442c'))):
        cz = z + .1 - j * .15
        words(x - .32, 3.03, cz, n, .09, ink(c))
        box(x, 3.035, cz - .072, 1.0, .006, .008, ink('#b0a48c'), r=0)
        for i in range(3):
            box(x + .05 + i * .17, 3.035, cz, .09, .006, .09, mat('#d9cfba', .8), r=.004)
            if (i + j * 2) % 4 and j < 3: ball(x + .05 + i * .17, 3.028, cz, .035, paint(c), sy=.25)
    ball(x, 3.0, z + .46, .035, paint('#c4442c'))
    spot('chorechart', x, 3.0, z, .6, .45)
    # headphones hung on the bunk post
    x, y, z = -2.35, 1.38, 2.34
    box(x, y + .08, z + .22, .07, .14, .05, chrome(), r=.012)
    tube([(x - .2, y, z - .08), (x - .19, y, z + .14), (x, y, z + .25), (x + .19, y, z + .14), (x + .2, y, z - .08)], .036, dark())
    for dx in (-.2, .2):
        cyl(x + dx, y, z - .15, .12, .11, paint('#e3b21f'), r=.035, rot=SIDE); cyl(x + dx - dx * .36, y, z - .15, .1, .05, rubber(), r=.02, rot=SIDE)
    tube([(x + .22, y, z - .24), (x + .27, y, z - .55), (x + .12, y + .02, z - .7)], .013, dark())
    spot('headphones', x, y, z - .02, .3, .32)
    # laundry basket, overflowing
    x, y = -3.95, .35
    cyl(x, y, .25, .34, .46, mat('#d9c9a4', .7, noise=.5), r=.06)
    for zz in (.1, .22, .34, .46): ring(x, y, zz, .345, .014, mat('#a67c52', .6), rot=(0, 0, 0))
    ring(x, y, .49, .35, .03, mat('#a67c52', .6), rot=(0, 0, 0))
    for dx, dy, dz, rr, c in ((-.14, 0, .52, .17, '#2f9fb5'), (.13, -.05, .54, .18, '#f1e9dd'), (0, .1, .62, .16, '#b8417a'), (.02, -.13, .5, .13, '#e3b21f')):
        ball(x + dx, y + dy, dz, rr, mat(c, .95, noise=.9), sz=.6)
    box(x + .22, y - .33, .37, .17, .05, .34, mat('#2f9fb5', .95, noise=.8), r=.02, rot=(0, -.25, 0))
    spot('laundry', x, y, .37, .42, .38)
    # mirror
    x, z = 1.6, 2.2
    ring(x, 3.02, z, .4, .05, brass()).scale = (.82, 1.3, 1)
    o = cyl(x, 3.06, z, .4, .03, mat('#cfe0e8', .04, 1.0), r=0, rot=FRONT); o.scale = (.82, 1.3, 1)
    for dx, dz, l in ((-.08, .12, .4), (.02, .02, .26)): box(x + dx, 3.035, z + dz, .035, .004, l, glow('#ffffff', .9), r=0, rot=(0, .65, 0))
    plate(x + .02, z - .66, 'LOOKING GOOD', .62, .14, '#e3b21f')
    spot('mirror', x, 3.0, z, .4, .55)

    # a string of little lights
    pts = [(-4.9, 3.95), (-3.6, 3.68), (-2.2, 3.93), (-.9, 3.72), (.5, 3.95), (1.9, 3.7), (3.3, 3.93), (4.9, 3.7)]
    tube([(x, 2.96, z) for x, z in pts], .011, dark())
    for i, (ax, az) in enumerate(pts[:-1]):
        bx, bz = pts[i + 1]
        for t in (.25, .75): ball(ax + (bx - ax) * t, 2.93, az + (bz - az) * t - .07, .045, glow(('#ffd9a0', '#ff9a6a', '#8fe8ff', '#b8e05a')[(i * 2 + int(t * 2)) % 4], 2.6))
    # posters and photos by the bunks
    plate(-3.9, 3.1, 'EARTH\nvisit soon', .82, .56, '#2b5d77', '#f1e9dd')
    ball(-4.14, 3.0, 3.25, .07, glow('#63a84a', .5), sy=.2)
    for i, (dx, dz, c) in enumerate(((0, 0, '#e8b99a'), (.34, .06, '#9fd0e0'), (.67, -.03, '#cfe0a0'))):
        box(2.95 + dx, 3.06, 3.12 + dz, .28, .02, .32, white(), r=.006, rot=(0, (i - 1) * .09, 0))
        box(2.95 + dx, 3.045, 3.15 + dz, .22, .008, .2, mat(c, .6), r=0, rot=(0, (i - 1) * .09, 0))
        ball(2.95 + dx, 3.03, 3.29 + dz, .025, paint('#c4442c'))
    plate(.0, 1.45, '', .01, .01) if False else None
    plate(4.3, 3.12, 'QUIET\nnight shift', .78, .42)
    # ladder on the right bunk, a blanket over the rail, boots and slippers
    for dx in (-.16, .16): box(2.72 + dx, 1.46, 1.12, .05, .05, 2.24, steel(), r=.012)
    for zz in (.42, .84, 1.26, 1.68): box(2.72, 1.46, zz, .34, .05, .04, steel(), r=.01)
    box(-4.2, 1.49, 1.93, .62, .05, .62, mat('#e3b21f', .95, noise=.9), r=.02)
    for dz in (-.2, -.1): box(-4.2, 1.455, 1.93 + dz, .622, .008, .035, mat('#8a5f20', .9), r=0)
    for x, c in ((-2.9, '#5a3c28'), (-2.6, '#5a3c28')):
        cyl(x, 1.5, .2, .09, .3, mat(c, .6, noise=.4), r=.03); box(x, 1.4, .07, .18, .32, .13, mat(c, .6, noise=.4), r=.05)
    for x in (3.55, 3.85): box(x, 1.25, .045, .18, .34, .08, mat('#b8417a', .95, noise=.9), r=.04, rot=(0, 0, (x - 3.7) * .8))
    # a little shelf of books under the mirror side, pipes, vent
    box(-2.85, 2.96, 3.0, .9, .26, .04, mat('#8a5f43', .5), r=.01)
    for i, c in enumerate(('#c4442c', '#2b6cb0', '#e3b21f', '#3f9a6a', '#8a7a9a', '#d9d2c4')): book(-3.21 + i * .12, 2.94, 3.02, c, .2 + (i * 7 % 3) * .035, .095)
    pipe(4.15, -6.6, 6.6, mat('#8f9499', .3, .9), .04)
    vent(5.15, 2.4, .5, .6); conduit([(5.15, 4.15), (5.15, 2.75)])
    conduit([(-5.25, 4.15), (-5.25, 1.6)]); jbox(-5.25, 1.55)

def water_more():
    # flow meter in the line: a glass rota-meter and a totaliser
    x, z = 2.75, 2.45
    for dz in (-.62, .62): box(x, 3.02, z + dz, .3, .2, .14, brass(), r=.03)
    cyl(x, 2.96, z, .11, 1.1, mat('#d6ecf4', .05, glass=.9, coat=1), r=0)
    cyl(x, 2.96, z - .2, .085, .66, mat('#2f9fe0', .2, emit=.8), r=.01); ball(x, 2.9, z + .17, .08, paint('#d8402a'), sz=.6)
    for i in range(9): box(x + .17, 2.93, z - .44 + i * .11, .09 if i % 2 == 0 else .055, .01, .016, white(), r=0)
    tube([(x, 3.02, z + .66), (x, 3.02, 3.35), (2.2, 3.02, 3.6), (1.75, 2.9, 3.5)], .055, chrome())
    tube([(x, 3.02, z - .66), (x, 3.02, 1.45), (2.4, 3.02, 1.25), (1.8, 2.8, 1.2)], .055, chrome())
    plate(x + .5, z + .05, 'L/min\n  12', .48, .36, '#1e2a30', '#6fe3ff')
    spot('flowmeter', x + .1, 2.95, z, .35, .7)
    # hose coiled on its reel
    x, z = 4.35, 2.15
    cyl(x, 3.02, z, .16, .26, paint('#c4442c'), rot=FRONT)
    for r_, y_ in ((.46, 2.96), (.37, 2.93), (.28, 2.9), (.42, 2.88)): ring(x, y_, z, r_, .045, mat('#3f9a6a', .5, coat=.3))
    for a in (.5, 2.6, 4.7): box(x + math.cos(a) * .24, 2.86, z + math.sin(a) * .24, .52, .04, .06, chrome(), r=.012, rot=(0, -a, 0))
    cyl(x, 2.83, z, .07, .08, chrome(), rot=FRONT)
    tube([(x + .43, 2.88, z), (x + .5, 2.86, z - .45), (x + .38, 2.82, z - .72)], .045, mat('#3f9a6a', .5, coat=.3))
    cone(x + .36, 2.82, z - .84, .035, .07, .22, brass(), rot=(0, .35, 0))
    spot('hose', x + .02, 2.9, z - .12, .58, .7)
    # water test kit on a shelf
    x, z = .55, 1.22
    box(x, 2.82, z, .9, .42, .05, steel(), r=.012)
    for dx in (-.36, .36): box(x + dx, 3.0, z - .14, .05, .12, .24, dark(), r=.01)
    box(x, 2.78, z + .09, .72, .26, .13, paint('#e9e5de'), r=.03); box(x, 2.94, z + .34, .72, .05, .34, paint('#e9e5de'), r=.02)
    words(x, 2.905, z + .4, 'pH  Cl', .1, ink('#2b6cb0'))
    for i, c in enumerate(('#e3b21f', '#e8702a', '#c4442c', '#8a4ac8', '#2b6cb0')):
        cx = x - .26 + i * .13
        cyl(cx, 2.72, z + .28, .04, .26, mat('#eef8ff', .05, glass=.9), r=.015); cyl(cx, 2.72, z + .23, .03, .15, glow(c, .5), r=.008); cyl(cx, 2.72, z + .43, .045, .05, dark())
    spot('testkit', x, 2.75, z + .24, .45, .32)
    # a label for tank B
    x, z = -2.0, 2.74
    box(x, 1.45, z, .92, .04, .5, mat('#f6e27a', .5), r=.02)
    words(x, 1.42, z + .1, 'TANK B', .15, ink()); words(x, 1.42, z - .1, 'GREY WATER', .1, ink('#8a2a1a'))
    for dx in (-.41, .41):
        for dz in (-.2, .2): bolt(x + dx, 1.41, z + dz, .018)
    spot('tanklabel', x, 1.45, z, .48, .27)
    # the bucket under the drip
    x, y = 1.68, 1.25
    cone(x, y, .24, .21, .29, .46, paint('#e3b21f')); ring(x, y, .47, .29, .022, chrome(), rot=(0, 0, 0))
    cyl(x, y, .465, .265, .012, mat('#2f9fe0', .04, coat=1, emit=.2), r=0)
    tube([(x - .29, y, .45), (x - .22, y - .12, .72), (x, y - .18, .8), (x + .22, y - .12, .72), (x + .29, y, .45)], .016, chrome())
    for zz, r_ in ((.95, .03), (1.35, .022)): ball(x + .06, y + .05, zz, r_, mat('#8fd8ff', .05, emit=.6), sz=1.5)
    spot('bucket', x, y, .42, .34, .42)
    o = cyl(x + .1, y - .45, .006, .3, .004, mat('#4fa8d8', .03, coat=1), r=0); o.scale = (1.4, .6, 1)

    # pipework, gauges, signs
    pipe(4.15, -6.6, 6.6, mat('#8f9499', .3, .9), .06)
    pipe(3.82, -.9, 6.6, copper(), .045)
    for x in (.9, 3.7, 5.2): wheel_flat(x, 2.9, 3.82, .14, paint('#c4442c' if x != 3.7 else '#2b6cb0'))
    for x, a in ((-.78, 150), (-.25, 60)): dial(x, 3.0, 1.55, .2, a, rim=brass()); conduit([(x, 1.35), (x, 1.0)], .03, '#a9623f')
    plate(-5.12, 2.35, 'BOIL IT\nANYWAY', .8, .42)
    plate(5.15, 3.2, 'DEEP END\n0.3 m', .76, .34, '#2b5d77', '#f1e9dd')
    plate(.0, 3.12, '>> TO HAB', .7, .2, '#e3b21f')
    hazard(2.25, 4.55, .56)
    for i in range(9): box(.0 + i * .075, .6, .008, .032, .5, .006, dark(), r=0)
    box(.3, .6, .0035, .82, .62, .003, mat('#2c3438', .4, .6), r=0)
    cord([(-4.5, 2.3), (-3.8, 1.3), (-2.9, 1.0), (-2.2, 1.25)], '#2f6f8f', .026)

def medical_more():
    # drawers, each one labelled, with the centrifuge on top
    x, y = -4.45, 2.4
    box(x, y, .66, 1.12, .7, 1.24, white(), r=.06)
    for k, tag in enumerate(('GAUZE', 'MEDS', 'ODD SOCKS')):
        z = 1.02 - k * .36
        box(x, y - .36, z, .98, .03, .31, paint('#cfe3ea'), r=.015); box(x, y - .39, z + .07, .36, .04, .04, chrome(), r=.012); words(x, y - .385, z - .06, tag, .115, ink())
    spot('drawers', x, y - .2, .66, .58, .6)
    x, z = -4.45, 1.3
    cyl(x, 2.3, z + .12, .34, .24, paint('#4a6a8a'), r=.08); ring(x, 2.3, z + .25, .3, .03, chrome(), rot=(0, 0, 0))
    cyl(x, 2.3, z + .27, .28, .03, mat('#24404f', .05, coat=1), r=0)
    for i in range(6):
        a = i * math.tau / 6 + .3
        cyl(x + math.cos(a) * .17, 2.3 + math.sin(a) * .15, z + .36, .035, .2, mat('#eef8ff', .05, glass=.85), r=.012, rot=(math.sin(a) * .45, -math.cos(a) * .45, 0))
        ball(x + math.cos(a) * .215, 2.3 + math.sin(a) * .19, z + .46, .04, paint(('#d8402a', '#e3b21f')[i % 2]))
        cyl(x + math.cos(a) * .155, 2.3 + math.sin(a) * .137, z + .32, .028, .09, glow('#c4302a', .4), r=0, rot=(math.sin(a) * .45, -math.cos(a) * .45, 0))
    cyl(x, 2.3, z + .34, .05, .16, chrome())
    lamp(x + .2, 1.96, z + .12, '#63ff9d', .018, 1)
    spot('centrifuge', x, 2.3, z + .3, .4, .28)
    # eye chart
    x, z = -1.9, 2.6
    box(x, 3.05, z, .8, .06, 1.3, mat('#fbf7ec', .7), r=.02)
    for body, size, dz in (('E', .42, .38), ('F P', .26, .03), ('T O Z', .17, -.22), ('L P E D', .11, -.4), ('n u l l', .07, -.53)):
        words(x, 3.015, z + dz, body, size, ink('#141010'))
    ball(x, 3.0, z + .69, .03, paint('#c4442c'))
    spot('eyechart', x, 3.0, z, .43, .68)
    # a big wall thermometer
    x, z = 2.84, 2.82
    box(x, 3.05, z, .34, .06, 1.12, mat('#8a5f43', .45, noise=.2), r=.09)
    box(x, 3.015, z + .03, .22, .02, .98, mat('#fbf7ec', .7), r=.04)
    cyl(x, 2.99, z + .03, .042, .8, mat('#eef8ff', .05, glass=.9), r=.01); ball(x, 2.98, z - .39, .085, glow('#d8302a', .7))
    cyl(x, 2.985, z - .14, .027, .48, glow('#d8302a', .7), r=0)
    for i in range(9): box(x + .075, 2.995, z - .24 + i * .085, .05 if i % 2 == 0 else .032, .006, .012, ink(), r=0)
    words(x - .065, 2.995, z + .46, '°C', .07, ink())
    spot('thermometer', x, 3.0, z, .22, .58)
    # standing scales with a beam
    x, y = 4.65, 2.3
    box(x, y - .1, .08, .72, .62, .14, paint('#55595f'), r=.05); box(x, y - .1, .16, .58, .46, .03, rubber(), r=.01)
    box(x, y + .18, 1.0, .1, .1, 1.74, white(), r=.03)
    box(x, y + .08, 1.86, .84, .08, .1, chrome(), r=.02); box(x, y + .08, 1.98, .8, .04, .05, chrome(), r=.012)
    for i in range(11): box(x - .35 + i * .07, y + .035, 1.86, .008, .006, .05, ink(), r=0)
    box(x - .12, y + .03, 1.91, .1, .07, .16, dark(), r=.02); box(x + .24, y + .03, 1.98, .07, .06, .12, paint('#c4442c'), r=.015)
    spot('scales', x, y, 1.1, .42, 1.0)

    # curtain rail and curtain, drip stand, dispenser, posters
    box(-5.4, 2.9, 3.6, .08, .08, .08, dark(), r=.01)
    cyl(-4.2, 2.95, 3.7, .022, 2.5, chrome(), r=0, rot=SIDE)
    for i in range(5):
        cyl(-5.35 + i * .13, 2.95, 2.5, .08, 2.3, mat('#7fb8b0', .95, noise=.5), r=.03); ring(-5.35 + i * .13, 2.95, 3.7, .04, .01, chrome(), rot=SIDE)
    cyl(-.98, 2.2, 1.0, .022, 1.9, chrome()); cyl(-.98, 2.2, .04, .2, .04, chrome()); box(-.98, 2.2, 1.95, .3, .03, .03, chrome(), r=.008)
    box(-1.11, 2.18, 1.7, .18, .08, .34, mat('#bfe8f0', .05, glass=.7, emit=.15), r=.05)
    tube([(-1.11, 2.18, 1.52), (-1.3, 2.0, 1.05), (-1.6, 1.65, .92)], .01, mat('#d6ecf4', .1, glass=.6))
    pipe(4.1, -6.6, 6.6, mat('#dfe3e6', .3, .7), .05)
    conduit([(.55, 4.1), (.55, 2.55)]); jbox(.55, 2.5)
    plate(4.3, 3.0, 'WASH\nHANDS', .66, .46, '#2b6cb0', '#f1f6f8')
    box(-3.2, 2.99, 1.72, .24, .2, .4, white(), r=.05); box(-3.2, 2.86, 1.5, .07, .1, .05, chrome(), r=.012)
    box(.35, 2.98, 1.25, .46, .18, .3, paint('#c4442c'), r=.04); cross(.35, 2.87, 1.25, .18, white())
    box(3.95, 2.75, .34, .38, .34, .66, paint('#e3b21f'), r=.07); box(3.95, 2.75, .7, .42, .38, .08, paint('#c4442c'), r=.03); words(3.95, 2.57, .4, 'SHARPS', .07, ink())
    cord([(-.4, 2.75), (-.1, 2.3), (.5, 2.1), (.6, 2.8)])

def life_support_more():
    # CO2 meter
    x, z = 4.55, 2.8
    box(x, 3.02, z, .9, .14, .9, paint('#e3b21f'), r=.08)
    screen(x, 2.93, z + .14, .66, .34, 'CO2 %\n0.04', '#63ff9d')
    for i, c in enumerate(('#63ff9d', '#63ff9d', '#63ff9d', '#ffc14d', '#ff5a3d')):
        box(x - .26 + i * .13, 2.94, z - .2, .09, .02, .13, glow(c, 2.2 if i < 2 else .25), r=.01)
    words(x, 2.945, z - .36, 'SNIFFER', .08, ink())
    spot('co2meter', x, 2.95, z, .48, .48)
    # fire extinguisher
    x, y = 4.5, 2.7
    cyl(x, y, .97, .2, .92, paint('#d8281a'), r=.09); ball(x, y, 1.43, .13, paint('#d8281a'), sz=.7)
    cyl(x, y, 1.54, .06, .12, chrome()); box(x, y, 1.64, .26, .07, .05, dark(), r=.012); box(x + .03, y, 1.7, .22, .06, .04, dark(), r=.012, rot=(0, .22, 0))
    tube([(x - .06, y - .05, 1.55), (x - .26, y - .12, 1.4), (x - .24, y - .18, 1.05), (x - .1, y - .22, .9)], .028, rubber())
    box(x, y - .205, 1.01, .24, .02, .34, white(), r=.008); words(x, y - .222, 1.07, 'FIRE', .085, ink('#a01a10')); words(x, y - .222, .93, 'CO2', .07, ink())
    for zz in (.75, 1.27): ring(x, y, zz, .205, .016, dark(), rot=(0, 0, 0))
    box(x, 2.96, .46, .34, .28, .07, dark(), r=.015)
    plate(x, 2.05, 'PULL PIN', .5, .15, '#c4442c', '#fff4e0')
    spot('extinguisher', x, y, 1.13, .3, .66)
    # intercom
    x, z = -.72, 1.0
    box(x, 3.0, z, .52, .16, .74, mat('#d9d4ca', .45, coat=.2), r=.06)
    for i in range(5): box(x, 2.915, z + .26 - i * .06, .32, .012, .026, dark(), r=.006)
    cyl(x - .1, 2.9, z - .17, .07, .06, paint('#c4442c'), rot=FRONT); lamp(x + .12, 2.91, z - .17, '#63ff9d', .025, 1)
    words(x, 2.91, z - .31, 'TALK', .07, ink())
    spot('intercom', x, 2.95, z, .28, .4)
    # switch panel
    x, z = 1.05, .78
    box(x, 3.02, z, .72, .12, .66, paint('#55585e'), r=.04)
    for j in range(2):
        for i in range(3):
            cx, cz = x - .22 + i * .22, z + .15 - j * .3
            box(cx, 2.955, cz, .13, .02, .2, dark(), r=.01)
            up = (i + j * 2) % 3 != 0
            box(cx, 2.92, cz + (.04 if up else -.04), .055, .08, .09, chrome(), r=.018)
            ball(cx, 2.95, cz + .125, .022, glow('#63ff9d' if up else '#ff5a3d', 2.5))
    spot('switches', x, 2.95, z, .38, .36)
    # cable reel
    x, y = 3.7, .6
    for dy in (-.2, .2):
        cyl(x, y + dy, .4, .4, .07, mat('#a67c52', .7, noise=.5), rot=FRONT)
        cyl(x, y + dy - .04, .4, .09, .02, dark(), rot=FRONT)
    for k in range(7): ring(x, y - .14 + k * .047, .4, .27, .03, mat('#e8702a', .5), rot=FRONT)
    for i in range(6):
        a = i * math.tau / 6; bolt(x + math.cos(a) * .3, y - .245, .4 + math.sin(a) * .3, .025)
    tube([(x - .24, y - .1, .28), (x - .5, y - .15, .03), (x - .9, y + .1, .025)], .025, mat('#e8702a', .5))
    spot('reel', x, y, .4, .42, .4)

    # ducts and pipes
    cyl(-.6, 2.88, 3.95, .24, 9.6, mat('#9aa0a6', .32, .9, noise=.05), r=0, rot=SIDE)
    for x in (-4.8, -3.6, -2.0, -.8, .4, 1.8, 3.2, 4.2): ring(x, 2.88, 3.95, .25, .025, chrome(), rot=SIDE)
    for x in (-3.6, -2.0): cyl(x, 2.85, 3.5, .17, .7, mat('#9aa0a6', .32, .9), r=0); ring(x, 2.85, 3.24, .19, .03, dark(), rot=(0, 0, 0))
    cyl(.4, 2.95, 3.5, .14, .7, mat('#9aa0a6', .32, .9), r=0)
    vent(5.25, 3.45, .5, .4)
    conduit([(1.6, .65), (1.6, 3.2), (3.95, 3.2), (3.95, 2.9)]); jbox(1.6, 1.75)
    plate(-.93, 1.68, 'AIR\nDECK 1', .5, .34)
    plate(2.9, 3.0, 'SCRUB ROTA', .9, .2, '#2b6cb0', '#f1e9dd') if False else None
    plate(-5.2, 2.4, 'EARS\nON', .5, .42, '#e3b21f')
    box(-5.2, 2.95, 1.75, .06, .06, .1, dark(), r=.01)
    tube([(-5.36, 2.92, 1.55), (-5.34, 2.92, 1.8), (-5.2, 2.92, 1.88), (-5.06, 2.92, 1.8), (-5.04, 2.92, 1.55)], .03, dark())
    for dx in (-.17, .17): cyl(-5.2 + dx, 2.92, 1.48, .1, .1, paint('#e3b21f'), r=.035, rot=SIDE)
    hazard(-.2, 1.5, 2.25)
    cord([(-1.6, 2.1), (-.6, 1.6), (.7, 2.0), (1.9, 1.6)])
    cord([(-3.3, 2.0), (-2.4, 1.35), (-1.3, 2.2)], '#2b6cb0', .024)

def oxygen_more():
    # masks on their pegs
    for i, x in enumerate((-3.85, -3.15, -2.45)):
        z = 2.82
        box(x, 3.04, z + .3, .07, .12, .06, chrome(), r=.012)
        for dx in (-.15, .15): tube([(x, 2.97, z + .3), (x + dx * 1.4, 2.95, z + .14), (x + dx, 2.93, z)], .012, dark())
        ball(x, 2.93, z - .04, .2, mat('#e8c23a', .3, coat=.6), sy=.55, sz=1.1)
        ball(x, 2.84, z + .01, .13, mat('#bfe8f0', .05, glass=.75, coat=1), sy=.55, sz=.85)
        cyl(x, 2.81, z - .17, .075, .1, dark(), rot=FRONT)
        tube([(x, 2.82, z - .23), (x + .06, 2.86, z - .45), (x - .05, 2.92, z - .56)], .032, mat('#4a4f55', .6))
    plate(-3.15, 3.47, 'MASKS  x3', .8, .18, '#c4442c', '#fff4e0')
    spot('masks', -3.15, 2.95, 2.78, 1.0, .46)
    # regulator with two gauges
    x, z = -1.15, 2.55
    box(x, 3.02, z, .34, .14, .3, brass(), r=.05)
    dial(x - .22, 2.94, z + .24, .17, 140, rim=brass()); dial(x + .22, 2.94, z + .24, .17, 45, rim=brass())
    wheel_flat(x, 2.86, z - .05, .13, paint('#2e8b57'))
    tube([(x, 3.0, z - .14), (x - .1, 2.95, z - .45), (x - .3, 2.6, z - .55), (x - .23, 2.6, 2.05)], .035, mat('#2e8b57', .5))
    tube([(x + .15, 3.0, z), (x + .45, 2.95, z - .1), (x + .55, 2.9, z - .7), (.0, 2.55, .9)], .035, mat('#2e8b57', .5))
    spot('regulator', x, 2.95, z + .13, .42, .34)
    # grow lamp over the algae
    x, z = .85, 3.42
    box(x, 2.35, z, 2.3, .5, .12, mat('#3a3f47', .35, .7), r=.05)
    box(x, 2.3, z - .075, 2.1, .34, .03, glow('#d86aff', 2.6), r=.008)
    for dx in (-.9, .9): box(x + dx, 2.5, (z + 4.3) / 2, .025, .025, 4.3 - z, dark(), r=0)
    words(x, 2.09, z, 'GROW 16h', .08, white())
    light(x, 2.0, z - .2, '#d86aff', 9)
    spot('growlamp', x, 2.3, z - .02, 1.15, .16)
    # the timer
    x, z = 2.72, .68
    box(x, 3.0, z, .6, .18, .56, paint('#e9e5de'), r=.08)
    dial(x, 2.9, z + .02, .2, 190, rim=paint('#c4442c'))
    for dx in (-.2, .2): box(x + dx, 3.0, z + .31, .12, .1, .07, paint('#c4442c'), r=.025)
    spot('timer', x, 2.95, z + .03, .32, .33)
    # nutrient jug
    x, y = -3.75, .85
    box(x, y, .34, .5, .36, .62, mat('#cfe8d8', .15, glass=.55, coat=.5), r=.1); box(x, y, .26, .44, .3, .4, glow('#4f9a3f', .25), r=.08)
    cyl(x - .12, y, .71, .08, .12, paint('#2b6cb0'))
    tube([(x + .02, y, .64), (x + .08, y, .78), (x + .2, y, .76), (x + .22, y, .62)], .032, mat('#cfe8d8', .2, coat=.5))
    box(x, y - .19, .42, .32, .012, .18, white(), r=.004); words(x, y - .2, .42, 'FEED', .09, ink('#2e6b37'))
    spot('jug', x, y, .42, .32, .42)

    pipe(4.12, -6.6, 6.6, mat('#3f9a6a', .35, .6), .06)
    pipe(3.82, -6.6, -1.4, mat('#8f9499', .3, .9), .035)
    conduit([(-1.55, 3.82), (-1.55, 2.6), (-1.32, 2.6)], .03, '#a9623f')
    for x in (.2, 1.5):
        cyl(x, 2.55, 3.72, .045, 1.35, mat('#d6ecf4', .1, glass=.6), r=0) if False else None
        tube([(x, 2.55, 3.0), (x, 2.95, 3.2), (x, 3.0, 4.12)], .045, mat('#d6ecf4', .1, glass=.5))
    tube([(.2, 1.85, .25), (.85, 1.6, .06), (1.5, 1.85, .25)], .045, mat('#2e8b57', .5))
    plate(-5.05, 2.6, 'NO\nSPARKS', .66, .46, '#e3b21f')
    plate(2.35, 2.2, 'O2', .34, .3, '#2b6cb0', '#f1f6f8')
    vent(-.95, 3.45, .5, .34); vent(5.2, 2.0, .55, .7)
    conduit([(2.45, 4.12), (2.45, 2.65)]); jbox(2.45, 2.62)
    for i, c in enumerate(('#c4442c', '#8f9499')):
        cyl(-5.22 + i * .34, 2.75, .46, .14, .9, paint(c), r=.1); cyl(-5.22 + i * .34, 2.75, .97, .05, .12, chrome())
    hazard(-4.55, -.85, 2.12)
    for x in (.2, 1.5): ring(x, 2.3, .012, .72, .008, mat('#63ff9d', .4, emit=.6), rot=(0, 0, 0))
    cord([(2.0, 2.3), (2.6, 1.7), (3.2, 2.2), (3.5, 2.9)])

def pressure_more():
    # barometer: a wooden banjo case
    x, z = 1.02, 2.72
    wood = mat('#6d3f22', .3, coat=.6, noise=.15)
    cyl(x, 3.04, z, .42, .1, wood, r=.04, rot=FRONT)
    box(x, 3.04, z - .62, .2, .09, .5, wood, r=.06); ball(x, 3.02, z - .9, .14, wood, sy=.4); box(x, 3.04, z + .47, .18, .09, .16, wood, r=.05)
    dial(x, 2.96, z, .3, 105, rim=brass())
    words(x, 2.89, z + .12, 'RAIN?', .065, ink())
    cyl(x, 2.98, z - .62, .028, .34, mat('#d6ecf4', .05, glass=.85), r=0); cyl(x, 2.975, z - .7, .018, .18, glow('#c8c8d0', .3), r=0)
    spot('barometer', x, 2.95, z - .2, .45, .75)
    # seal chart
    x, z = 4.35, 2.05
    box(x, 3.05, z, 1.1, .05, 1.2, mat('#f6efdc', .85, noise=.05), r=.02)
    words(x, 3.015, z + .48, 'SEAL CHECKS', .115, ink())
    box(x, 3.02, z + .38, .96, .006, .012, ink(), r=0)
    for j in range(4):
        cz = z + .22 - j * .22
        ring(x - .36, 3.01, cz, .065, .022, mat('#e8702a', .5))
        words(x - .12, 3.015, cz, f'S{j + 1}', .1, ink())
        for i in range(3):
            bad = (j == 2 and i == 2)
            words(x + .14 + i * .16, 3.015, cz, 'x' if bad else '✓', .12, ink('#c4281a' if bad else '#2e8b57'))
    for dx in (-.48, .48): ball(x + dx, 3.01, z + .54, .028, paint('#c4442c'))
    spot('sealchart', x, 3.0, z, .58, .62)
    # brass bell with a pull
    x, z = .82, 1.3
    box(x, 3.06, z + .3, .3, .05, .16, mat('#6d3f22', .4), r=.02); tube([(x, 3.04, z + .3), (x, 2.82, z + .36), (x, 2.78, z + .24)], .022, brass())
    cone(x, 2.78, z + .02, .22, .09, .32, brass()); ball(x, 2.78, z + .18, .095, brass(), sz=.75); ring(x, 2.78, z - .14, .215, .026, brass(), rot=(0, 0, 0))
    ball(x, 2.74, z - .2, .055, dark())
    tube([(x, 2.74, z - .24), (x + .02, 2.74, z - .5)], .013, mat('#d8c8a0', .9)); ball(x + .02, 2.74, z - .54, .05, paint('#c4442c'))
    spot('bell', x, 2.8, z - .1, .28, .48)
    # the red valve
    x, z = 4.45, .78
    cyl(x, 2.75, z, .2, 1.5, mat('#8f9499', .3, .9), rot=SIDE)
    for dx in (-.55, .55): ring(x + dx, 2.75, z, .22, .05, dark(), rot=SIDE); box(x + dx, 2.8, z / 2 - .1, .12, .18, z - .2, dark(), r=.02)
    cyl(x, 2.55, z, .09, .3, chrome(), rot=FRONT)
    wheel_flat(x, 2.38, z, .37, paint('#d8281a'))
    spot('redvalve', x, 2.4, z, .42, .42)
    # calculator
    x, y = .2, .35
    box(x, y, .885, .34, .46, .06, mat('#2c3036', .35, .3), r=.02)
    box(x, y + .14, .92, .26, .11, .012, mat('#a8d8b0', .15, emit=.6), r=.004); words(x, y + .14, .93, '101.3', .07, ink(), rot=(0, 0, 0))
    for i in range(3):
        for j in range(3): box(x - .09 + i * .09, y + .01 - j * .085, .925, .06, .055, .025, paint('#e8702a' if i == 2 and j == 2 else '#d9d4ca'), r=.01)
    spot('calculator', x, y, .91, .19, .2)

    pipe(3.95, -6.6, 6.6, copper(), .06)
    pipe(3.66, -6.6, 6.6, mat('#8f9499', .3, .9), .035)
    for x in (-3.4, -.4): tube([(x, 3.0, 3.1), (x, 3.02, 3.95)], .045, copper())
    tube([(2.6, 2.4, 2.0), (2.6, 2.7, 2.7), (2.2, 2.95, 3.2), (1.9, 3.0, 3.95)], .09, mat('#8f9499', .3, .9))
    wheel_flat(-4.55, 2.93, 3.2, .22, paint('#2b6cb0')); conduit([(-4.55, 3.95), (-4.55, 3.2)], .05, '#a9623f')
    plate(3.36, 2.72, 'HOLD\n101 kPa', .7, .38, '#e3b21f')
    plate(-4.6, 2.3, 'EARS POP?\nSAY SO', .86, .4)
    vent(5.2, 3.3, .6, .4)
    ring(2.6, 2.2, .012, 1.25, .035, mat('#e3b21f', .5), rot=(0, 0, 0))
    hazard(3.6, 5.0, 1.75)
    cyl(-2.35, .95, .46, .24, .08, mat('#8a5f43', .4), r=.02); cyl(-2.35, .95, .22, .05, .44, chrome()); cyl(-2.35, .95, .025, .2, .04, dark())
    cord([(-3.6, 2.6), (-2.9, 2.0), (-2.1, 2.5)])

def cold_store_more():
    frost = mat('#e6f4fc', .5, noise=.7)
    # thermostat
    x, z = -.7, 2.45
    box(x, 3.02, z, .72, .14, .96, mat('#dfe3e6', .35, coat=.3), r=.1)
    screen(x, 2.93, z + .24, .48, .22, '-18°', '#6fe3ff')
    cyl(x, 2.9, z - .17, .2, .1, chrome(), rot=FRONT); box(x, 2.84, z - .07, .035, .02, .12, paint('#d8402a'), r=.006)
    for k in range(7):
        a = math.radians(210 - k * 40); ball(x + math.cos(a) * .27, 2.94, z - .17 + math.sin(a) * .27, .018, ink('#2b6cb0'))
    spot('thermostat', x, 2.95, z, .38, .5)
    # inventory board
    x, z = 4.66, 2.45
    box(x, 3.05, z, 1.05, .06, 1.2, mat('#eef0ea', .25, coat=.6), r=.03)
    for dz in (-.63, .63): box(x, 3.02, z + dz, 1.11, .08, .07, chrome(), r=.012)
    words(x, 3.005, z + .45, 'INVENTORY', .14, ink('#24404f'))
    for j, t in enumerate(('soup    41', 'butter   1', 'vials    7', 'snowman  ?')):
        words(x, 3.005, z + .18 - j * .21, t, .12, ink('#c4281a' if j == 1 else '#2b6cb0'))
    spot('inventory', x, 3.0, z, .56, .68)
    # chest freezer
    x, y = 4.55, 1.55
    box(x, y, .42, 1.15, .72, .8, white(), r=.09); box(x, y, .86, 1.2, .77, .12, mat('#dfe3e6', .3, coat=.4), r=.05)
    box(x, y - .4, .86, .42, .05, .05, chrome(), r=.015)
    for i in range(12):
        random.seed(i + 300); ball(x - .55 + i * .1, y - .37, .8 - random.random() * .02, .03 + random.random() * .03, frost, sy=.5, sz=.7)
    for i in range(4): box(x + .2 + i * .07, y - .365, .22, .03, .015, .2, dark(), r=.004)
    words(x - .2, y - .37, .5, 'DEEP', .13, ink('#2b5d77'))
    lamp(x - .42, y - .38, .2, '#63ff9d', .02, 1)
    spot('chest', x, y, .5, .6, .46)
    # hand truck with a box on it
    x, y = -4.45, .75
    red = paint('#c4442c')
    for dx in (-.23, .23):
        box(x + dx, y + .2, .74, .06, .06, 1.34, red, r=.02); cyl(x + dx * 1.35, y + .22, .14, .14, .1, rubber(), r=.04, rot=SIDE)
    tube([(x - .23, y + .2, 1.4), (x, y + .2, 1.52), (x + .23, y + .2, 1.4)], .036, red)
    for zz in (.55, 1.05): box(x, y + .2, zz, .46, .04, .05, red, r=.012)
    box(x, y - .04, .07, .56, .46, .05, steel(), r=.012)
    crate(x, y - .03, .34, .44, '#4f8f6a', tag='PEAS'); crate(x, y - .03, .79, .4, '#4a6a8a', rot=.12)
    spot('trolley', x, y, .72, .42, .76)
    # label maker on the top shelf
    x, y, z = -2.6, 2.4, 2.84
    box(x, y, z + .14, .5, .3, .24, paint('#e3b21f'), r=.08); box(x + .16, y, z + .27, .2, .22, .1, dark(), r=.04)
    box(x - .08, y - .155, z + .17, .2, .012, .09, mat('#a8d8b0', .15, emit=.7), r=.004)
    for i in range(4): box(x - .16 + i * .065, y - .155, z + .07, .04, .012, .035, dark(), r=.006)
    box(x - .44, y - .05, z + .18, .42, .015, .11, white(), r=.004, rot=(0, -.18, 0)); words(x - .46, y - .062, z + .183, 'SOUP?', .075, ink(), rot=(math.pi / 2, -.18, 0))
    spot('labeler', x - .14, y, z + .16, .48, .22)

    # more stock, pipes, frost, a sign, a grate
    for i, c in enumerate(('#8a7a9a', '#8a7a9a')): crate(-4.3 + i * .5, 2.6, 3.06, .42, c)
    for i in range(3):
        x = 1.0 + i * .5; cyl(x, 2.6, 3.02, .19, .36, chrome(), r=.05); cyl(x, 2.6, 3.21, .17, .04, dark()); box(x, 2.405, 3.02, .2, .01, .16, white(), r=.003)
    ball(2.85, 2.55, 3.02, .22, mat('#b89a6a', .95, noise=.9), sz=.9)
    pipe(3.55, -6.6, -1.15, mat('#8fb8cc', .3, .9), .05); pipe(3.55, -.25, 6.6, mat('#8fb8cc', .3, .9), .05)
    conduit([(-1.3, 3.55), (-1.3, 2.45), (-1.08, 2.45)], .03)
    for x in (-4.9, -2.0, .2, 2.7, 5.0): ball(x, 2.95, 3.53, .09, frost, sx=1.7, sz=.6)
    plate(-.7, 3.2, 'SHUT THE DOOR', 1.1, .24, '#2b5d77', '#f1f6f8')
    vent(5.2, 1.4, .55, .5)
    box(0, 1.9, .005, 1.5, .5, .004, mat('#3a4a55', .4, .6), r=0)
    for i in range(14): box(-.66 + i * .1, 1.9, .01, .035, .42, .006, dark(), r=0)
    hazard(3.9, 5.2, .92)
    for i in range(16):
        random.seed(i + 500); o = cyl(random.uniform(-5.2, 5.2), random.uniform(1.7, 2.8), .006, random.uniform(.06, .2), .004, frost, r=0); o.scale = (1.6, .7, 1)

def airlock_more():
    # a spare helmet on its shelf
    x, z = 4.45, 2.05
    box(x, 2.82, z, .9, .56, .07, steel(), r=.02)
    for dx in (-.32, .32): box(x + dx, 2.98, z - .2, .06, .22, .34, dark(), r=.015)
    ring(x, 2.75, z + .11, .24, .06, chrome(), rot=(0, 0, 0))
    ball(x, 2.75, z + .44, .36, white())
    ball(x, 2.61, z + .46, .29, mat('#d9a441', .05, 1.0), sy=.9, sz=.82)
    cyl(x - .35, 2.75, z + .43, .09, .08, paint('#e08a2c'), rot=SIDE); cyl(x + .35, 2.75, z + .43, .09, .08, paint('#e08a2c'), rot=SIDE)
    lamp(x, 2.66, z + .77, '#6fe3ff', .03, 2)
    spot('helmet', x, 2.75, z + .4, .46, .46)
    # checklist
    x, z = 2.4, 2.92
    box(x, 3.05, z, 1.2, .05, 1.0, mat('#8a5f43', .45, noise=.2), r=.03)
    box(x, 3.015, z - .03, 1.06, .012, .86, mat('#f6efdc', .9), r=.006)
    box(x, 2.99, z + .46, .34, .05, .1, chrome(), r=.02)
    words(x, 3.002, z + .27, 'BEFORE YOU GO', .1, ink())
    for j, t in enumerate(('suit sealed', 'air > 80%', 'tether on', 'told someone')):
        cz = z + .08 - j * .15
        box(x - .42, 3.004, cz, .09, .006, .09, ink('#8a8070'), r=.004); box(x - .42, 3.0, cz, .065, .006, .065, mat('#f6efdc', .9), r=0)
        words(x + .08, 3.002, cz, t, .095, ink())
        if j < 3: words(x - .42, 2.992, cz + .01, '✓', .13, ink('#2e8b57'))
    spot('checklist', x, 3.0, z, .62, .52)
    # keypad
    x, z = 1.14, 1.72
    box(x, 3.02, z, .36, .14, .66, mat('#3a3f47', .35, .7), r=.05)
    box(x, 2.94, z + .21, .27, .02, .13, mat('#08130f', .08, coat=1), r=.008); words(x, 2.927, z + .21, '* * * _', .06, glow('#63ff9d'))
    for i in range(3):
        for j in range(4): box(x - .085 + i * .085, 2.935, z + .06 - j * .09, .064, .03, .064, mat('#d9d4ca', .5), r=.012)
    lamp(x, 2.93, z + .39, '#ff5a3d', .025, 1)
    spot('keypad', x, 2.95, z + .03, .23, .42)
    # a spare air tank in a floor cradle
    x, y = 5.06, 2.45
    cyl(x, y, .66, .25, 1.02, paint('#2e8b57'), r=.18); cyl(x, y, 1.23, .07, .14, chrome()); wheel_flat(x, y - .02, 1.36, .12, paint('#c4442c'))
    ring(x, y, .1, .27, .04, dark(), rot=(0, 0, 0)); ring(x, y, .72, .258, .028, dark(), rot=(0, 0, 0))
    box(x, y - .25, .85, .3, .02, .22, white(), r=.006); words(x, y - .265, .85, 'O2', .14, ink('#2e6b37'))
    dial(x + .02, y - .28, 1.13, .1, 60)
    spot('tank', x, y, 1.04, .3, .46)
    # tether, coiled on its hook
    x, z = -3.55, 1.12
    box(x, 3.03, z + .4, .1, .14, .08, chrome(), r=.02)
    orange = mat('#e8702a', .7, noise=.6)
    for i, (dx, dz, r_) in enumerate(((0, 0, .34), (.04, -.02, .31), (-.03, .02, .28), (.01, -.04, .36))):
        ring(x + dx, 2.98 - i * .022, z + dz, r_, .028, orange)
    box(x, 2.88, z + .33, .2, .05, .09, dark(), r=.02)
    tube([(x + .28, 2.9, z - .2), (x + .5, 2.9, z - .42), (x + .58, 2.9, z - .3)], .028, orange)
    ring(x + .62, 2.9, z - .18, .1, .026, chrome()).scale = (.7, 1.25, 1)
    spot('tether', x + .1, 2.9, z - .02, .56, .46)

    pipe(4.1, -6.6, 6.6, mat('#8f9499', .3, .9), .06)
    pipe(3.86, -6.6, -2.4, paint('#c4442c'), .035)
    for x in (-2.95, .95): box(x, 2.88, 3.2, .26, .2, .14, dark(), r=.03); lamp(x, 2.8, 3.36, '#ffc14d', .08, 4)
    plate(-1.0, 3.9, 'AIRLOCK 1', 1.5, .3, '#e3b21f')
    plate(-5.14, 2.35, 'DUST\nBOOTS\nHERE', .5, .62)
    conduit([(1.14, 4.1), (1.14, 2.1)]); jbox(1.14, 2.28)
    box(4.15, 2.98, 1.45, .5, .18, .4, paint('#c4442c'), r=.04); cross(4.15, 2.87, 1.45, .22, white())
    vent(-4.6, 3.35, .8, .4); vent(4.9, 3.5, .7, .34)
    hazard(-2.7, .7, 2.3, .26)
    for x in (-2.75, .75): box(x, 1.6, .006, .08, 1.25, .004, mat('#e3b21f', .5), r=0)
    words(-1.0, 1.55, .007, 'STAND CLEAR', .24, mat('#e3b21f', .6), rot=(0, 0, 0), depth=.001)

def power_more():
    # the old meter with its spinning disc
    x, z = 2.2, 2.45
    box(x, 3.03, z, .74, .14, 1.0, mat('#55595f', .35, .5), r=.1)
    dial(x, 2.92, z + .16, .27, 150, rim=brass(), label='kWh')
    box(x, 2.94, z - .26, .52, .03, .16, dark(), r=.012); words(x, 2.918, z - .26, '004182', .095, white())
    box(x, 2.93, z - .41, .34, .02, .05, mat('#08130f', .1), r=.006); box(x - .05, 2.918, z - .41, .09, .01, .035, paint('#c4442c'), r=0)
    spot('meter', x, 2.95, z, .38, .52)
    # fuse box, door open
    x, z = 4.95, 2.35
    box(x, 3.04, z, .76, .12, .94, paint('#8d949c'), r=.04); box(x, 2.97, z, .64, .02, .82, dark(), r=.01)
    for j in range(3):
        for i in range(4):
            cx, cz = x - .22 + i * .147, z + .26 - j * .26
            cyl(cx, 2.93, cz, .052, .07, white(), rot=FRONT); ball(cx, 2.89, cz, .028, paint('#c4442c' if (i, j) == (2, 1) else '#2b6cb0'))
    box(x + .55, 2.9, z, .3, .05, .92, paint('#8d949c'), r=.02, rot=(0, 0, .9))
    plate(x, z + .62, 'FUSES', .6, .18, '#e3b21f')
    spot('fuses', x + .08, 2.95, z + .08, .5, .62)
    # capacitor bank on top of the cells
    x, y = 3.5, 2.3
    box(x, y, 1.25, 1.5, .42, .08, mat('#2a2f36', .35, .7), r=.02)
    for i in range(4):
        cx = x - .54 + i * .36
        cyl(cx, y, 1.5, .13, .44, paint('#2b6cb0'), r=.04); cyl(cx, y, 1.73, .115, .03, chrome()); box(cx, y - .13, 1.5, .03, .006, .36, white(), r=0)
        for dx in (-.05, .05): cyl(cx + dx, y, 1.78, .016, .09, brass(), r=0)
    tube([(x - .59, y, 1.82), (x - .1, y, 1.88), (x + .59, y, 1.82)], .018, paint('#c4442c'))
    spot('capacitors', x, y, 1.57, .76, .3)
    # solar log on a clipboard screen
    x, z = -5.2, 2.0
    box(x, 3.04, z, .86, .1, 1.1, mat('#8a5f43', .45, noise=.2), r=.04)
    box(x, 2.98, z - .04, .72, .02, .9, mat('#f6efdc', .9), r=.008); box(x, 2.95, z + .52, .3, .06, .09, chrome(), r=.018)
    words(x, 2.96, z + .29, 'SOLAR LOG', .1, ink())
    cyl(x - .2, 2.96, z + .1, .065, .01, mat('#f2a81f', .5), r=0, rot=FRONT)
    for i in range(8):
        a = i * math.tau / 8; box(x - .2 + math.cos(a) * .11, 2.96, z + .1 + math.sin(a) * .11, .045, .008, .014, mat('#f2a81f', .5), r=0, rot=(0, -a, 0))
    for i, h_ in enumerate((.3, .26, .22, .1, .06)): box(x - .24 + i * .12, 2.96, z - .4 + h_ / 2, .08, .008, h_, paint('#2b6cb0' if i < 3 else '#c4442c'), r=0)
    box(x, 2.96, z - .41, .62, .008, .012, ink(), r=0)
    spot('solarlog', x, 2.95, z, .46, .6)
    # a torch, standing by on a crate
    x, y = -4.75, .8
    crate(x, y, .24, .48, '#5d666f', tag='DARK')
    cyl(x - .06, y - .02, .6, .11, .46, paint('#e3b21f'), r=.035, rot=SIDE)
    for dx in (-.2, -.1, .0): ring(x + dx, y - .02, .6, .112, .012, dark(), rot=SIDE)
    cone(x + .26, y - .02, .6, .11, .19, .2, dark(), rot=SIDE)
    cyl(x + .365, y - .02, .6, .16, .02, glow('#fff3c0', 3), r=0, rot=SIDE)
    box(x - .06, y - .02, .72, .12, .08, .04, paint('#c4442c'), r=.012)
    light(x + .6, y - .1, .6, '#fff3c0', 6)
    spot('torch', x + .06, y, .55, .42, .3)

    # trays, conduit, warnings, a mat
    box(0, 2.94, 3.55, 12.4, .3, .05, steel(), r=.012)
    for i in range(-20, 21): box(i * .3, 2.8, 3.6, .03, .03, .1, steel(), r=.006)
    box(0, 2.8, 3.66, 12.4, .03, .03, steel(), r=.006)
    for i, c in enumerate(('#1d1a19', '#c4442c', '#e3b21f', '#2b6cb0')):
        tube([(-6.2, 2.88 + i * .05, 3.62), (-3.0, 2.9 + i * .05, 3.6 + i * .012), (0, 2.88 + i * .05, 3.63), (3.0, 2.9 + i * .05, 3.6), (6.2, 2.88 + i * .05, 3.62)], .03, mat(c, .6))
    for x in (-3.8, -2.55, -1.3): tube([(x, 2.75, 2.8), (x, 2.8, 3.2), (x + .1, 2.9, 3.6)], .045, dark())
    tube([(.9, 2.7, 2.5), (1.5, 2.95, 2.9), (1.7, 2.95, 3.55)], .05, dark())
    conduit([(2.2, 3.55), (2.2, 2.98)], .035); conduit([(4.95, 3.55), (4.95, 3.1)], .035)
    for x, z in ((-.35, 2.75),):
        o = cyl(x, 3.05, z, .24, .04, mat('#f6c81f', .4), r=.01, rot=FRONT, verts=3); o.rotation_euler = (math.pi / 2, math.pi, 0)
        for dx, dz, t in ((.012, .045, .5), (-.012, -.04, .5)): box(x + dx, 3.022, z - .02 + dz, .03, .008, .1, dark(), r=0, rot=(0, t, 0))
        box(x, 3.02, z - .015, .075, .008, .022, dark(), r=0)
    plate(1.55, 1.45, '400 V', .56, .2, '#e3b21f')
    box(-2.55, 1.72, .004, 3.7, .55, .004, mat('#25282c', .9, noise=.8), r=0)
    hazard(-4.4, -.7, 1.36, .13)
    hazard(2.4, 4.65, 1.78, .14)

def fabrication_more():
    # order board
    x, z = -4.75, 2.3
    box(x, 3.05, z, 1.1, .06, 1.2, mat('#a67c52', .85, noise=.5), r=.03)
    words(x, 3.01, z + .46, 'ORDERS', .15, ink())
    for i, (dx, dz, t, c, tilt) in enumerate(((-.25, .13, 'seals\nx 40', '#f6efdc', -.08), (.25, .15, 'duck\nrush!', '#f6e27a', .1), (-.23, -.32, 'hinge\nx 2', '#bfe0f0', .06), (.26, -.3, 'ducks\nno more', '#f4c0c0', -.1))):
        box(x + dx, 3.005, z + dz, .42, .015, .38, mat(c, .9), r=.006, rot=(0, tilt, 0))
        words(x + dx, 2.993, z + dz - .02, t, .085, ink(), rot=(math.pi / 2, tilt, 0))
        ball(x + dx, 2.985, z + dz + .15, .028, paint('#c4442c'))
    spot('orders', x, 3.0, z, .57, .62)
    # calipers
    x, z = 2.38, 2.55
    box(x, 3.06, z, 1.15, .04, .72, mat('#3a3f47', .5, .4), r=.03)
    box(x + .02, 3.0, z + .08, .98, .04, .12, chrome(), r=.01)
    for i in range(24): box(x - .38 + i * .036, 2.975, z + .11 - (0 if i % 5 == 0 else .012), .006, .006, .05 if i % 5 == 0 else .028, ink(), r=0)
    for dx in (-.44, -.2):
        box(x + dx, 3.0, z - .13, .065, .045, .34, chrome(), r=.012); cone(x + dx + (.012 if dx < -.3 else -.012), 3.0, z - .33, .032, .002, .09, chrome(), rot=(math.pi, 0, 0))
    box(x - .12, 2.98, z + .05, .28, .08, .22, steel(), r=.02); box(x - .12, 2.93, z + .05, .2, .012, .09, mat('#a8d8b0', .15, emit=.8), r=.004); words(x - .12, 2.918, z + .05, '12.4', .065, ink())
    spot('calipers', x, 2.98, z - .03, .58, .38)
    # soldering bench: iron in its coil stand, sponge, a little smoke
    x, y = 4.72, 1.95
    side_table(x, y, 1.05, .78, .66)
    box(x + .12, y - .04, .86, .44, .3, .08, mat('#3a3f47', .4, .6), r=.02)
    for k in range(7): ring(x + .08 + k * .042, y - .04, 1.0 + k * .024, .075 - k * .003, .012, chrome(), rot=(0, 1.05, 0))
    tube([(x - .06, y - .04, .93), (x + .18, y - .04, 1.07)], .016, chrome()); cyl(x + .31, y - .04, 1.145, .05, .3, paint('#2b6cb0'), r=.015, rot=(0, 1.05, 0))
    tube([(x + .43, y - .04, 1.22), (x + .52, y - .02, 1.0), (x + .4, y + .1, .84)], .014, dark())
    cone(x - .09, y - .04, .925, .004, .024, .09, glow('#ff7a3a', 2.5), rot=(0, -2.1, 0))
    box(x - .3, y - .06, .855, .24, .18, .07, mat('#e3b21f', .95, noise=.9), r=.02)
    ring(x - .33, y + .18, .85, .08, .028, mat('#b9bcc2', .3, 1), rot=(0, 0, 0))
    tube([(x - .1, y - .04, .98), (x - .18, y - .02, 1.15), (x - .1, y, 1.3), (x - .2, y, 1.45)], .009, mat('#e9e5de', .9, glass=.6))
    spot('iron', x, y, 1.03, .48, .28)
    # goggles on a peg above it
    x, z = 4.75, 1.85
    box(x, 3.04, z + .24, .08, .13, .06, chrome(), r=.012)
    tube([(x - .34, 2.96, z), (x - .2, 2.98, z + .24), (x, 2.98, z + .28), (x + .2, 2.98, z + .24), (x + .34, 2.96, z)], .032, dark())
    for dx in (-.19, .19):
        cyl(x + dx, 2.92, z, .17, .12, paint('#e8702a'), r=.04, rot=FRONT); ball(x + dx, 2.86, z, .13, mat('#7fd8ff', .04, glass=.6, coat=1, emit=.15), sy=.4)
        ring(x + dx, 2.85, z, .135, .018, chrome())
    box(x, 2.92, z, .09, .06, .05, dark(), r=.015)
    spot('goggles', x, 2.95, z + .04, .42, .28)
    # parts bins over the printer
    x, z = -2.75, 3.05
    box(x, 3.07, z, 1.85, .05, .92, mat('#55585e', .4, .5), r=.02)
    for j in range(2):
        for i in range(4):
            cx, cz = x - .66 + i * .44, z + .23 - j * .42
            c = ('#c4442c', '#e3b21f', '#2b6cb0', '#3f9a6a')[(i + j) % 4]
            box(cx, 2.94, cz - .09, .38, .22, .18, paint(c), r=.025); box(cx, 3.02, cz + .05, .38, .06, .14, paint(c), r=.02)
            box(cx, 2.825, cz - .1, .18, .008, .07, white(), r=.003)
            for k in range(4):
                random.seed(i * 9 + j * 31 + k); ball(cx - .11 + k * .072, 2.9, cz + .0 + random.random() * .025, .035, mat('#b9bcc2', .25, 1))
    spot('partsbin', x, 2.95, z, .94, .48)

    pipe(4.1, -6.6, 6.6, mat('#8f9499', .3, .9), .05)
    for x, c in ((2.2, '#d8402a'), (2.9, '#e3b21f'), (3.6, '#27a9bd')): tube([(x, 2.85, 1.8), (x - .1, 2.95, 2.0), (x - .35, 3.0, 2.0)], .012, mat(c, .5)) if False else None
    # fume arm over the bench
    tube([(1.45, 2.95, 4.1), (1.45, 2.9, 3.6), (1.05, 2.5, 3.4)], .09, mat('#9aa0a6', .35, .8))
    cone(.95, 2.4, 3.25, .34, .12, .3, mat('#3a3f47', .35, .7))
    plate(-1.45, 1.85, 'MEASURE\nTWICE', .5, .34)
    plate(5.2, 2.4, 'HOT', .5, .22, '#c4442c', '#fff4e0')
    conduit([(-1.55, 4.1), (-1.55, 2.6), (-1.85, 2.6)]); jbox(-1.55, 3.2)
    # rolling tool chest
    x, y = -4.75, 1.4
    box(x, y, .58, .82, .56, .94, paint('#c4281a'), r=.06); box(x, y, 1.08, .86, .6, .07, dark(), r=.02)
    for k in range(4): box(x, y - .29, .9 - k * .21, .72, .02, .17, paint('#b02016'), r=.008); box(x, y - .31, .95 - k * .21, .44, .03, .03, chrome(), r=.01)
    for dx in (-.3, .3): cyl(x + dx, y - .15, .07, .07, .08, rubber(), r=.02, rot=SIDE)
    cyl(x - .15, y, 1.19, .08, .15, paint('#2b6cb0')); box(x + .18, y - .05, 1.13, .3, .07, .03, chrome(), r=.008, rot=(0, 0, .5))
    hazard(-3.95, -1.65, 1.15)
    for i in range(26):
        random.seed(i + 900); box(random.uniform(-1.0, 1.9), random.uniform(.55, 1.9), .009, random.uniform(.03, .09), .018, .008, mat(('#e6832c', '#4bb3a5', '#b9bcc2')[i % 3], .4), r=0, rot=(0, 0, random.random() * 3))
    cord([(-1.9, 2.3), (-1.3, 1.9), (-.9, 2.4), (.2, 2.6)])

def rover_bay_more():
    # charging post
    x, y = 1.58, 2.3
    box(x, y, .9, .5, .4, 1.8, paint('#e9e5de'), r=.14); box(x, y, 1.84, .54, .44, .14, paint('#2e8b57'), r=.06)
    box(x, y - .21, 1.42, .34, .02, .34, mat('#08130f', .08, coat=1), r=.01); words(x, y - .226, 1.43, 'CHG\n82%', .1, glow('#63ff9d'))
    for k in range(3): box(x - .1 + k * .1, y - .22, 1.12, .07, .02, .07, glow('#63ff9d', 2.4 if k < 2 else .2), r=.008)
    cyl(x, y - .23, .82, .1, .08, dark(), rot=FRONT)
    tube([(x, y - .28, .82), (x - .1, y - .65, .2), (x - .4, y - .55, .06), (x - .68, y - .6, .6)], .045, mat('#e8702a', .5))
    cyl(x - .68, y - .6, .63, .09, .15, dark(), rot=SIDE)
    spot('charger', x, y, 1.18, .34, .78)
    # mileage board
    x, z = -4.15, 2.4
    box(x, 3.04, z, 1.5, .08, .86, dark(), r=.05)
    words(x, 2.992, z + .24, 'ROVER MILES', .13, white())
    for i, d in enumerate('004217'):
        cx = x - .52 + i * .208
        box(cx, 2.98, z - .1, .18, .04, .32, mat('#f1ecdd', .7) if i < 5 else paint('#c4442c'), r=.02)
        words(cx, 2.95, z - .1, d, .2, ink() if i < 5 else white())
        box(cx, 2.955, z - .1, .17, .004, .008, ink('#8a8070'), r=0)
    spot('mileage', x, 3.0, z, .78, .46)
    # radio on its shelf, with a hand microphone
    x, z = -1.95, 2.55
    box(x, 2.85, z - .06, 1.15, .46, .07, steel(), r=.015)
    for dx in (-.44, .44): box(x + dx, 3.02, z - .24, .06, .12, .3, dark(), r=.012)
    box(x - .1, 2.82, z + .17, .78, .32, .36, mat('#3a3f47', .35, .6), r=.05)
    box(x - .22, 2.655, z + .22, .34, .012, .13, mat('#ffc14d', .15, emit=1.6), r=.004); words(x - .22, 2.643, z + .22, 'CH 9', .075, ink())
    for i in range(4): box(x - .34 + i * .08, 2.655, z + .08, .05, .014, .04, chrome(), r=.006)
    cyl(x + .17, 2.64, z + .2, .075, .06, chrome(), rot=FRONT)
    box(x + .48, 2.7, z + .14, .16, .13, .26, dark(), r=.05)
    for k in range(3): box(x + .48, 2.63, z + .18 - k * .04, .09, .006, .016, steel(), r=0)
    tube([(x + .48, 2.7, z), (x + .42, 2.62, z - .25), (x + .3, 2.62, z - .1), (x + .2, 2.7, z + .02)], .015, dark())
    tube([(x - .42, 2.95, z + .35), (x - .55, 2.95, z + .9)], .012, chrome()); ball(x - .55, 2.95, z + .9, .025, paint('#c4442c'))
    spot('cbradio', x + .02, 2.8, z + .18, .66, .3)
    # tool cart
    x, y = -5.2, 2.8
    blue = paint('#2b6cb0')
    for zz in (.3, .72, 1.12): box(x, y, zz, .92, .52, .06, blue, r=.02)
    for dx in (-.43, .43):
        for dy in (-.23, .23): box(x + dx, y + dy, .66, .045, .045, 1.04, chrome(), r=.01)
        cyl(x + dx, y - .2, .09, .08, .08, rubber(), r=.02, rot=SIDE)
    tube([(x + .46, y, 1.14), (x + .58, y, 1.24), (x + .46, y, 1.3)], .022, chrome())
    box(x - .2, y - .05, 1.24, .34, .26, .17, paint('#c4442c'), r=.03); tube([(x - .34, y - .05, 1.33), (x - .2, y - .05, 1.45), (x - .06, y - .05, 1.33)], .018, dark())
    cyl(x + .18, y - .08, 1.26, .07, .2, paint('#e3b21f')); cyl(x + .18, y - .08, 1.38, .02, .06, dark())
    for i in range(3): box(x - .25 + i * .2, y - .1, .77, .07, .34, .035, chrome(), r=.008, rot=(0, 0, (i - 1) * .35))
    ring(x - .15, y, .42, .16, .055, rubber(), rot=(0, 0, 0)); box(x + .24, y, .41, .2, .22, .16, mat('#8d949c', .3, 1), r=.04)
    spot('cart', x, y, .76, .44, .7)
    # trolley jack
    x, y = 4.45, .5
    red = paint('#d8402a')
    for dy in (-.14, .14): box(x, y + dy, .15, .76, .05, .14, red, r=.02)
    box(x - .02, y, .16, .5, .24, .09, red, r=.02)
    for dx, r_ in ((-.3, .09), (.32, .065)):
        for dy in (-.17, .17): cyl(x + dx, y + dy, r_ + .004, r_, .06, dark(), r=.015, rot=FRONT)
    box(x - .12, y, .3, .46, .18, .08, red, r=.025, rot=(0, .38, 0)); cyl(x - .32, y, .43, .11, .05, dark())
    tube([(x + .28, y, .2), (x + .42, y, .5), (x + .5, y, .72)], .028, chrome()); cyl(x + .52, y, .77, .042, .15, rubber(), r=.015, rot=(0, .45, 0))
    spot('jack', x + .06, y, .38, .46, .38)

    pipe(4.1, -6.6, 6.6, mat('#8f9499', .3, .9), .055)
    plate(.0, 2.85, 'BAY 1', .9, .3, '#e3b21f')
    plate(.0, 2.42, '5 km/h INSIDE', 1.1, .2)
    conduit([(1.58, 4.1), (1.58, 1.95)], .035); jbox(1.58, 2.55)
    vent(-.2, 3.5, .9, .4); vent(5.1, 3.4, .6, .5)
    # a spare wheel and hose on hooks
    box(-5.35, 3.04, 1.95, .08, .14, .08, chrome(), r=.012)
    for r_ in (.3, .26, .22): ring(-5.35, 2.98, 1.62, r_, .03, mat('#1d1a19', .6))
    box(4.55, 3.03, 2.85, .1, .12, .1, dark(), r=.015); wheel_flat(4.55, 2.94, 2.5, .3, mat('#3a3f47', .4, .7))
    hazard(-2.9, 1.1, 2.55, .2)
    for x in (-2.75, 1.05): box(x, 1.4, .006, .09, 2.1, .004, mat('#e3b21f', .5), r=0)
    for i, (px, py, r_) in enumerate(((-1.5, .8, .2), (-1.15, .65, .08), (.3, .9, .13), (2.7, 1.7, .1))):
        o = cyl(px, py, .004, r_, .002, mat('#141012', .08, coat=1), r=0); o.scale = (1.5, .7, 1)

def ship_more():
    grown = mat('#6fcf8a', .3, coat=.8); warm = mat('#ff8a5c', .3, emit=2.6); pod = mat('#f1c9a8', .7, noise=.4)
    # a lantern on a vine
    x, y, z = -1.55, 2.6, 3.28
    tube([(x, y + .5, 4.5), (x - .12, y + .1, 4.0), (x, y, z + .32)], .024, grown)
    cone(x, y, z + .3, .16, .04, .12, grown)
    ball(x, y, z, .25, mat('#ffd98a', .2, emit=2.8), sz=1.15)
    for i in range(6):
        a = i * math.tau / 6 + .26
        tube([(x, y, z + .3), (x + math.cos(a) * .3, y + math.sin(a) * .3, z), (x, y, z - .32)], .014, grown)
    ball(x, y, z - .36, .05, grown)
    light(x, y - .5, z, '#ffd98a', 10)
    spot('lantern', x, y, z, .32, .42)
    # star chart, stretched on a ring frame
    x, y, z = 2.35, 2.5, 3.18
    box(x, y, z, 1.45, .06, .92, mat('#1c2448', .6, noise=.2), r=.14)
    tube([(x - .75, y - .02, z - .47), (x + .75, y - .02, z - .47), ], .03, grown); tube([(x - .75, y - .02, z + .47), (x + .75, y - .02, z + .47)], .03, grown)
    stars = [(-.5, .2), (-.28, .04), (-.06, .17), (.16, -.07), (.4, .03), (.52, .28), (-.42, -.25), (-.12, -.22)]
    for (ax, az), (bx, bz) in zip(stars[:5], stars[1:6]): tube([(x + ax, y - .045, z + az), (x + bx, y - .045, z + bz)], .006, mat('#8fe8ff', .4, emit=1.2))
    for i, (dx, dz) in enumerate(stars): ball(x + dx, y - .05, z + dz, .028 + (i % 3) * .008, glow('#ffffff', 3), sy=.4)
    ring(x + .3, y - .05, z - .22, .1, .012, warm); ball(x + .3, y - .05, z - .22, .035, warm, sy=.4)
    spot('starchart', x, y, z, .74, .5)
    # seed pods on a grown shelf
    x, y, z = -4.15, 2.3, 1.5
    ball(x, y, z, .55, grown, sx=1.2, sy=.55, sz=.12); tube([(x, y + .35, z - .5), (x, y + .1, z - .1)], .07, grown)
    for i, (dx, c) in enumerate(((-.42, '#e3b21f'), (-.14, '#c4603a'), (.15, '#8a4ac8'), (.43, '#b8e05a'))):
        cone(x + dx, y - .06, z + .14, .09, .11, .17, mat('#2f8f62', .4))
        ball(x + dx, y - .06, z + .33, .1, mat(c, .45, coat=.4), sz=1.35)
        tube([(x + dx, y - .06, z + .44), (x + dx + .02, y - .06, z + .55), (x + dx + .09, y - .06, z + .57)], .012, grown)
        ball(x + dx + .1, y - .06, z + .57, .035, mat('#b8e05a', .4, emit=.5), sx=1.6, sz=.6)
    spot('seeds', x, y, z + .3, .62, .34)
    # a chime that rings when nobody touches it
    x, y, z = 4.45, 2.2, 3.05
    tube([(x, y + .4, 4.5), (x, y, z + .32)], .016, grown)
    ring(x, y, z + .25, .34, .032, grown, rot=(0, 0, 0))
    for i, (dx, l) in enumerate(((-.27, .5), (-.13, .72), (.02, .9), (.16, .64), (.29, .44))):
        dy = (-.1, .12, -.14, .1, -.06)[i]
        box(x + dx, y + dy, z + .17, .008, .008, .16, chrome(), r=0)
        cyl(x + dx, y + dy, z + .1 - l / 2, .038, l, mat(('#a8f0e4', '#f1c9a8', '#c8b8ff', '#ffd98a', '#a8f0e4')[i], .15, .6, emit=.25), r=.012)
    spot('chime', x, y, z - .28, .4, .66)
    # Pim's journal on a stalk
    x, y = -1.4, 1.55
    cone(x, y, .35, .18, .06, .7, mat('#2f8f62', .35, coat=.5)); ball(x, y, .72, .34, grown, sz=.14)
    for s_ in (-1, 1):
        box(x + s_ * .17, y - .02, .84, .34, .44, .06, mat('#8a4ac8', .4, coat=.4), r=.02, rot=(.5, -s_ * .1, 0))
        box(x + s_ * .165, y - .04, .875, .3, .4, .025, mat('#f6efdc', .9), r=.008, rot=(.5, -s_ * .1, 0))
        for i in range(4):
            for k in range(3): ball(x + s_ * (.075 + k * .085), y - .15 + i * .075, .84 + i * .041, .016, ink('#2e6b57'), sx=1.7, sz=.4)
    tube([(x + .02, y + .02, .92), (x + .07, y - .2, .83), (x + .08, y - .27, .74)], .012, warm)
    spot('journal', x, y, .84, .38, .26)

    # vines, pods and little glowing mushrooms
    for x0, sway in ((-5.0, .3), (-3.5, -.2), (.0, .15), (1.3, -.2), (3.5, .2), (5.1, -.3)):
        short = abs(x0) < 1.4
        pts = [(x0, 2.7, 4.6), (x0 + sway, 2.45, 4.25 if short else 3.95), (x0 - sway * .4, 2.4, 3.98 if short else 3.5)]
        tube(pts, .018, grown)
        ball(pts[-1][0], pts[-1][1], pts[-1][2] - .09, .08, mat('#b8e05a', .4, emit=1.0), sz=1.3)
        ball(pts[1][0] + .08, pts[1][1], pts[1][2], .09, grown, sx=1.6, sy=.5, sz=.45, rot=(0, .4, 0))
    for x, y, s_ in ((-4.9, 1.2, 1.0), (-4.55, 1.0, .65), (4.85, 1.5, 1.1), (4.55, 1.2, .6), (3.15, 2.2, .7), (-1.95, 2.55, .6)):
        cyl(x, y, .14 * s_, .045 * s_, .28 * s_, pod); ball(x, y, .3 * s_, .17 * s_, mat('#ff8a5c', .35, emit=1.1), sz=.55)
    for x in (-5.0, 4.95):
        tube([(x, 2.3, .05), (x + .2, 2.5, 1.0), (x - .15, 2.55, 1.9), (x + .1, 2.6, 2.5)], .05, grown)
        ball(x + .1, 2.6, 2.6, .17, pod, sz=1.25)
    for i in range(22):
        random.seed(i + 1200); ball(random.uniform(-4.8, 4.8), random.uniform(1.9, 2.5), .03, random.uniform(.03, .08), mat(('#a8f0e4', '#6fcf8a', '#f1c9a8')[i % 3], .3, coat=.8, emit=.2), sz=.6)
    box(-3.3, 2.5, 3.6, .9, .08, .5, mat('#e8b99a', .5), r=.08); box(-3.3, 2.44, 3.6, .76, .03, .37, mat('#241a3a', .8), r=.04)
    # Pim's alphabet: rings and dots, nothing a font has
    for j in range(2):
        for i in range(4):
            random.seed(i * 7 + j * 13 + 5); gx, gz = -3.57 + i * .18, 3.68 - j * .16
            ring(gx, 2.41, gz, .05, .009, glow('#a8f0e4', 1.6))
            for k in range(1 + random.randrange(3)): ball(gx + random.uniform(-.03, .03), 2.4, gz + random.uniform(-.03, .03), .013, glow('#ff8a5c', 2))

ROOMS = {'ship': ship, 'kitchen': kitchen, 'quarters': quarters, 'water': water, 'medical': medical, 'life-support': life_support, 'oxygen': oxygen,
         'pressure': pressure, 'cold-store': cold_store, 'airlock': airlock, 'power': power, 'fabrication': fabrication, 'rover-bay': rover_bay,
         'meeting': meeting, 'office': office, 'lounge': lounge}

# ---------------------------------------------------------------- profile pictures
def visor():
    """Gold glass that fades from deep amber to pale gold, so it reads as curved and polished."""
    m = bpy.data.materials.new('visor'); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Metallic'].default_value = 1.0; p.inputs['Roughness'].default_value = .07; p.inputs['Coat Weight'].default_value = 1.0
    coord = nt.nodes.new('ShaderNodeTexCoord'); split = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Generated'], split.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); el = ramp.color_ramp.elements
    el[0].position = .12; el[0].color = (*s.rgb('#8a3d08'), 1); el[1].position = .92; el[1].color = (*s.rgb('#ffe39a'), 1)
    mid = ramp.color_ramp.elements.new(.52); mid.color = (*s.rgb('#e09a22'), 1)
    nt.links.new(split.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .32
    p.inputs['Metallic'].default_value = .75
    return m

def glow_card(x, y, z, size, strength):
    """A softbox the glossy surfaces can reflect."""
    l = light(x, y, z, '#fff3e0', strength, size); l.data.shape = 'DISK'

def bust(suit, wall, extra=None):
    """Head and shoulders, for a profile picture."""
    box(0, 1.6, 1.4, 8, .2, 8, mat(wall, .8, noise=.1), r=0)
    box(0, .05, .5, 1.95, 1.05, 1.05, white(), r=.5)
    for dx in (-.86, .86): ball(dx, .0, .6, .34, paint(suit), sy=1.1, sz=1.15)
    box(.42, -.52, .66, .34, .08, .2, paint(suit), r=.04); box(-.45, -.52, .66, .28, .08, .12, chrome(), r=.03)
    ring(0, 0, 1.12, .5, .115, chrome(), rot=(0, 0, 0)); ring(0, 0, 1.22, .46, .05, paint(suit), rot=(0, 0, 0))
    ball(0, 0, 1.78, .74, white())
    ball(0, -.27, 1.8, .6, visor(), sy=.9, sz=.86)
    ring(0, -.56, 1.8, .53, .05, chrome()).scale = (1.05, .87, 1)
    for dx in (-.75, .75):
        cyl(dx, 0, 1.78, .19, .16, paint(suit), rot=SIDE); cyl(dx * 1.12, 0, 1.78, .09, .05, chrome(), rot=SIDE)
    glow_card(-1.6, -2.2, 3.1, .7, 30); glow_card(1.9, .4, 2.6, .4, 45)
    if extra: extra()

def av_orange(): bust('#e08a2c', '#3a5a66')
def av_leaf():
    def extra():
        for i in range(7):
            a = i * math.tau / 7; ball(math.cos(a) * .42, -.15 + math.sin(a) * .2, 2.45, .2, mat('#63a84a', .5), sx=1.5, sy=.7, sz=.25, rot=(0, -.3, a))
        ball(0, -.2, 2.55, .11, mat('#ff6aa8', .5))
    bust('#3f9a6a', '#c9a27a', extra)
def av_chef():
    def extra():
        cyl(0, 0, 2.5, .42, .36, white(), r=.05)
        for dx, z in ((-.3, 2.8), (0, 2.92), (.3, 2.8)): ball(dx, 0, z, .3, white())
    bust('#c4442c', '#e0c8a8', extra)
def av_duck():
    bust('#2b6cb0', '#d8d0c0', lambda: duck(-.1, -.05, 2.4, 1.6))
def av_crown():
    def extra():
        gold = mat('#e8b53c', .18, 1.0)
        ring(0, 0, 2.38, .42, .07, gold, rot=(0, 0, 0))
        for i in range(8):
            a = i * math.tau / 8; cone(math.cos(a) * .42, math.sin(a) * .42, 2.62, .1, .005, .38, gold)
            ball(math.cos(a) * .42, math.sin(a) * .42, 2.82, .045, mat('#d8402a', .1, emit=1))
    bust('#6c47ff', '#4a2a3a', extra)
def av_feelers():
    def extra():
        for dx in (-1, 1):
            tube([(dx * .3, 0, 2.44), (dx * .5, 0, 2.82), (dx * .72, 0, 2.88)], .045, mat('#6fcf8a', .4))
            ball(dx * .72, 0, 2.88, .15, mat('#ff8a5c', .3, emit=3))
    bust('#2f8f62', '#4a3a5a', extra)
def av_cat():
    box(0, 1.6, 1.4, 8, .2, 8, mat('#6f6a85', .8, noise=.1), r=0)
    cat(0, 0, .35, 'sit')
def av_toaster():
    box(0, 1.6, 1.4, 8, .2, 8, mat('#2f6f72', .8, noise=.1), r=0)
    toaster(0, 0, .75, 2.4)
    l = light(-1.6, -2.4, 2.8, '#fff3e0', 55, .8); l2 = light(1.8, -.4, 2.4, '#8fe8ff', 35, .5)
    for dx in (-.4, .4): box(dx, 0, 1.95, .46, .12, .5, mat('#c98532', .8, noise=.5), r=.1)
    for dx in (-.3, .2): ball(dx, -.5, 1.3, .09, dark())
def av_snowman():
    box(0, 1.6, 1.4, 8, .2, 8, mat('#5a7fa0', .8, noise=.1), r=0)
    frost = mat('#eef8ff', .5, noise=.6)
    ball(0, 0, .7, .75, frost); ball(0, 0, 1.7, .55, frost)
    cone(0, -.65, 1.66, .1, .006, .5, paint('#e8702a'), rot=(math.pi / 2, 0, 0))
    for dx in (-.2, .2): ball(dx, -.49, 1.86, .07, dark())
    cyl(0, 0, 2.3, .36, .42, dark()); cyl(0, 0, 2.12, .55, .06, dark())

AVATARS = {'feelers': av_feelers, 'orange': av_orange, 'leaf': av_leaf, 'chef': av_chef, 'duck': av_duck, 'crown': av_crown, 'cat': av_cat, 'toaster': av_toaster, 'snowman': av_snowman}

# ---------------------------------------------------------------- run
def setup(samples, w, h, path):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as err: print('GPU unavailable:', err)
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 86
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = .5
    sc.render.filepath = path

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s.MATS.clear(); s.FONT = None; SPOTS.clear(); PROPS.clear()

def project():
    sc = bpy.context.scene; cam = sc.camera
    bpy.context.view_layer.update()
    right = cam.matrix_world.to_quaternion() @ Vector((1, 0, 0))
    up = cam.matrix_world.to_quaternion() @ Vector((0, 1, 0))
    out = {}
    for key, (p, w, h) in SPOTS.items():
        c = world_to_camera_view(sc, cam, p)
        x1 = world_to_camera_view(sc, cam, p + right * w).x
        y1 = world_to_camera_view(sc, cam, p + up * h).y
        out[key] = [round(c.x * 100, 1), round((1 - c.y) * 100, 1), round((x1 - c.x) * 200, 1), round((y1 - c.y) * 200, 1)]
    return out

def render_layers(name, out, width, samples):
    """A background with the things taken out, then each thing alone on a transparent layer of the same size, held out by everything else so
    whatever stands in front of it still hides it. Stacked in the page they look identical to the single picture, but every thing can move."""
    d = os.path.join(out, 'rooms', name); os.makedirs(d, exist_ok=True); sc = bpy.context.scene
    every = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT', 'SURFACE')]
    mine = {o for objs in PROPS.values() for o in objs}
    setup(samples, width, width * 9 // 16, os.path.join(d, 'bg.jpg'))
    for o in mine: o.hide_render = True
    bpy.ops.render.render(write_still=True)
    sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.compression = 80
    for key, objs in PROPS.items():
        for o in every:
            o.hide_render = o in mine and o not in objs
            o.is_holdout = o not in objs and o not in mine
        sc.render.filepath = os.path.join(d, f'{key}.png')
        bpy.ops.render.render(write_still=True)
    spots = json.load(open(os.path.join(HERE, 'room-layers.json'))) if os.path.exists(os.path.join(HERE, 'room-layers.json')) else {}
    spots[name] = list(PROPS)
    json.dump(spots, open(os.path.join(HERE, 'room-layers.json'), 'w'), indent=1)
    with open(os.path.join(HERE, '..', 'js', 'room-layers.js'), 'w') as f:
        f.write('// Written by render/rooms.py --layers: the things in each room that are their own picture (img/rooms/<room>/<key>.png over bg.jpg).\n')
        f.write('export const ROOM_LAYERS = ' + json.dumps(spots) + ';\n')
    print('DONE layers', name, list(PROPS), flush=True)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'--width': '1600', '--samples': '48', '--out': os.path.join(HERE, '..', 'img')}
    wanted = []
    while args:
        a = args.pop(0)
        if a in opts: opts[a] = args.pop(0)
        else: wanted.append(a)
    layers = '--layers' in wanted; stage = '--stage' in wanted
    wanted = [w for w in wanted if w not in ('--layers', '--stage')]
    out = os.path.abspath(opts['--out']); width = int(opts['--width']); samples = int(opts['--samples'])
    os.makedirs(os.path.join(out, 'rooms'), exist_ok=True); os.makedirs(os.path.join(out, 'avatars'), exist_ok=True)
    cache = os.path.join(HERE, 'room-spots.json')
    spots = json.load(open(cache)) if os.path.exists(cache) else {}
    for name, build in ROOMS.items():
        if wanted and name not in wanted: continue
        fresh(); studio(); build()
        if stage:
            import stagepass; stagepass.render_stage(name, out, width, samples, PROPS, setup); continue
        if layers:
            if PROPS: render_layers(name, out, width, samples)
            continue
        setup(samples, width, width * 9 // 16, os.path.join(out, 'rooms', f'{name}.jpg'))
        spots[name] = project()
        bpy.ops.render.render(write_still=True)
        print('DONE', name, flush=True)
    json.dump(spots, open(cache, 'w'), indent=1)
    with open(os.path.join(HERE, '..', 'js', 'room-spots.js'), 'w') as f:
        f.write('// Written by render/rooms.py: centre x, centre y, width and height of each thing, in percent of its room picture.\n')
        f.write('export const ROOM_SPOTS = ' + json.dumps(spots) + ';\n')
    for name, build in AVATARS.items():
        if wanted and 'avatars' not in wanted and name not in wanted: continue
        fresh(); s.studio(); build()
        aim, lens = {'cat': (1.05, 135), 'toaster': (1.45, 95), 'snowman': (1.5, 80)}.get(name, (1.8, 78))
        cam = bpy.context.scene.camera; cam.location = (0, -7.4, 2.3); cam.data.lens = lens; cam.data.dof.use_dof = False
        cam.rotation_euler = (Vector((0, 0, aim)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        setup(samples, 320, 320, os.path.join(out, 'avatars', f'{name}.jpg'))
        bpy.ops.render.render(write_still=True)
        print('DONE', name, flush=True)

if __name__ == "__main__": main()
