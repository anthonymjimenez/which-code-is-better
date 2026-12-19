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

def quarters():
    shell(wall='#6f6a85', floor='#4a3a42', window=(-.2, 3.0))
    for x, c in ((-3.5, '#b8417a'), (3.4, '#0d7a7a')):
        for z in (.55, 2.0):
            box(x, 2.2, z, 2.3, 1.4, .22, dark(), r=.04); box(x, 2.2, z + .2, 2.15, 1.3, .2, mat(c, .95, noise=.6), r=.09)
            box(x - .75, 2.2, z + .38, .55, .9, .2, mat('#f1e9dd', .95, noise=.4), r=.09)
        for dx in (-1.15, 1.15): box(x + dx, 1.52, 1.4, .1, .1, 2.8, steel(), r=.02)
    cat(3.9, 1.9, 2.3, 'happy') if False else None
    cat(3.55, 1.75, .85, 'happy'); spot('cat', 3.55, 1.55, 1.55, .5, .65)
    locker(-1.45, 2.7, '#7d8791', 'MARCUS'); locker(-.5, 2.7, '#7d8791', 'JO'); locker(.45, 2.7, '#8a7a9a', 'PRIYA')
    spot('locker', .45, 2.4, 1.3, .42, .9)
    table(1.45, 1.0, 1.0, .8, .7)
    box(1.3, 1.0, .79, .5, .35, .07, paint('#2b6cb0'), r=.02); box(1.32, 1.0, .86, .46, .33, .06, paint('#c4442c'), r=.02); spot('diary', 1.31, 1.0, .84, .32, .18)
    cyl(1.75, 1.05, .9, .04, .34, chrome()); cone(1.75, 1.05, 1.13, .17, .07, .18, mat('#ffd9a0', .5, emit=2.5))
    cyl(-.6, .1, .03, 1.5, .03, mat('#a4481f', .95, noise=.9), r=.01)
    box(-1.7, -.2, .2, .9, .6, .34, paint('#8a6a42'), r=.09); box(-1.7, -.2, .4, .92, .2, .05, dark(), r=.01); spot('trunk', -1.7, -.2, .28, .5, .3)
    for i, c in enumerate(('#d8d2c8', '#4a4048')): ball(.3 + i * .35, -.5 - i * .1, .09, .13, mat(c, .95, noise=.9), sx=1.6, sz=.65)
    spot('socks', .48, -.55, .09, .4, .2)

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
    table(-.9, .5, 1.9, .9, .8)
    box(-1.3, .5, .93, .7, .45, .14, paint('#5a3c28'), r=.02); words(-1.3, .5, 1.005, 'SAFETY\nRECORD', .085, mat('#f3e9cf', .8), rot=(0, 0, 0)); spot('record', -1.3, .5, .95, .42, .2)
    cyl(-.35, .45, 1.0, .12, .3, paint('#d9d2c4')); spot('pencup', -.35, .45, 1.05, .2, .26)
    for i in range(3): box(-.4 + i * .05, .45 + i * .03, 1.25, .025, .025, .34, paint(('#e3b21f', '#2b6cb0', '#c4442c')[i]), r=.008, rot=(0, (i - 1) * .25, 0))
    lamp(4.2, 2.95, 3.2, '#ffc14d', .12, 30); spot('beacon', 4.2, 2.95, 3.2, .26, .26)
    barrel(-4.5, 1.2, '#c98a00', 1.0); rocket(-4.5, 1.2, 1.0, .9); spot('rocket', -4.5, 1.2, 1.35, .28, .45)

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

ROOMS = {'ship': ship, 'kitchen': kitchen, 'quarters': quarters, 'water': water, 'medical': medical, 'life-support': life_support, 'oxygen': oxygen,
         'pressure': pressure, 'cold-store': cold_store, 'airlock': airlock, 'power': power, 'fabrication': fabrication, 'rover-bay': rover_bay}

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

main()
