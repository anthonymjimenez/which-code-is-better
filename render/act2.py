# Act 2's station monitor pictures, and Pim. Same set, camera and props as scenes.py.
#   blender -b -P render/act2.py -- [ticket ids] [--states wait,good,bad] [--out img/scenes] [--samples 48] [--width 1280]
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as s
from scenes import (box, cyl, ball, ring, cone, tube, words, light, mat, screen, lamp, astronaut, crate, slab, mug, cable,
                    puff, steam, drops, cross, cat, leaf_plant, bolt, wheel, FRONT, SIDE, GREEN, RED, AMBER, CYAN, TONE,
                    paint, steel, chrome, dark, rubber, white, pick)

SKIN, BELLY, CORAL = '#6fcf8a', '#c8f0c4', '#ff8a5c'

def pim(x, y, k=1.0, mood='calm', z=0.0, turn=0.0):
    """Short, green, three hands, three feet, two feelers that glow."""
    def at(dx, dy, dz): return (x + dx * k, y + dy * k, z + dz * k)
    skin = mat(SKIN, .42, coat=.3, noise=.05)
    for dx in (-.24, 0, .24): ball(*at(dx, -.06, .09), .13 * k, skin, sx=1, sy=1.4, sz=.7)
    ball(*at(0, 0, .5), .4 * k, skin, sx=1, sy=.82, sz=1.05)
    ball(*at(0, -.24, .46), .24 * k, mat(BELLY, .5), sx=1, sy=.45, sz=1.1)
    ball(*at(0, -.02, 1.1), .46 * k, skin, sx=1.14, sy=.9, sz=.9)
    big = mood in ('sad', 'shock')
    for dx in (-.19, .19):
        ball(*at(dx, -.38, 1.14), (.16 if big else .14) * k, mat('#f7fbff', .12, coat=1), sy=.6, sz=1.15)
        ball(*at(dx, -.47, 1.13 if mood != 'sad' else 1.09), .075 * k, mat('#14101c', .08, coat=1), sy=.6)
        ball(*at(dx + .03, -.515, 1.17), .022 * k, mat('#ffffff', .3, emit=3))
    if mood == 'happy':
        tube([at(-.12, -.43, .92), at(0, -.45, .86), at(.12, -.43, .92)], .018 * k, dark())
    elif mood == 'sad':
        tube([at(-.1, -.43, .86), at(0, -.45, .91), at(.1, -.43, .86)], .018 * k, dark())
    elif mood == 'shock':
        ball(*at(0, -.43, .88), .055 * k, dark(), sy=.5, sz=1.2)
    else:
        tube([at(-.07, -.43, .9), at(.07, -.43, .9)], .016 * k, dark())
    glow = mat(CORAL, .3, emit=4 if mood != 'sad' else 1)
    for dx in (-1, 1):
        tip = at(dx * (.34 if mood != 'sad' else .56), 0, 1.72 if mood != 'sad' else 1.3)
        tube([at(dx * .18, 0, 1.44), at(dx * .3, 0, 1.66), tip], .024 * k, skin)
        ball(*tip, .075 * k, glow)
    up = mood == 'happy'
    for a, b, c in (((-.34, 0, .7), (-.6, -.1, .66), (-.68, -.16, .92 if up else .42)),
                    ((.34, 0, .7), (.6, -.1, .66), (.68, -.16, .92 if up else .42)),
                    ((.16, -.3, .66), (.34, -.55, .6), (.2, -.66, .66))):
        tube([at(*a), at(*b), at(*c)], .065 * k, skin); ball(*at(*c), .085 * k, skin)

def bulb(x, y, z, k=1.0, lit=True):
    ball(x, y, z, .12 * k, mat('#fff0b0', .1, emit=3.5 if lit else 0, glass=0 if lit else .7))
    cyl(x, y, z - .14 * k, .06 * k, .1 * k, steel(), r=.01)

def door(x, y, color, open_=0.0, w=1.3, h=2.5):
    box(x, y + .1, h / 2, w + .3, .2, h + .2, dark(), r=.08)
    box(x, y + .02, h / 2, w, .04, h - .1, mat('#e8b99a', .9, emit=1.1 if open_ else 0) if open_ else mat('#14100f', .8), r=.02)
    half = w / 2 * (1 - open_)
    if half > .02:
        for side in (-1, 1): box(x + side * (w / 2 - half / 2), y - .06, h / 2, half - .02, .08, h - .12, paint(color), r=.03)
    lamp(x, y - .12, h + .22, color if not open_ else GREEN, .08, 16)

def locker(x, y, color, name, open_=False, bulbs=0):
    box(x, y, 1.05, .82, .6, 2.1, paint(color), r=.05)
    if open_:
        box(x, y - .31, 1.05, .7, .02, 1.95, mat('#1b1413', .8), r=.01)
        for z in (.7, 1.35): box(x, y - .34, z, .7, .1, .05, steel(), r=.01)
        for i in range(bulbs): bulb(x - .2 + (i % 3) * .2, y - .42, .85 + (i // 3) * .65)
    else:
        for i in range(3): box(x, y - .31, 1.75 - i * .09, .4, .02, .025, dark(), r=.006)
        box(x + .28, y - .33, 1.0, .05, .05, .2, chrome(), r=.02)
    slab(x, y - .34, 2.0 if open_ else 1.45, .56, .18, name)

def plate(x, y, z, food):
    cyl(x, y, z, .24, .05, white(), r=.02)
    if food: ball(x, y, z + .06, .13, mat(food, .8, noise=.5), sz=.6)

def heater(x, y, on):
    box(x, y, .38, .62, .3, .68, paint('#8d8f96'), r=.06)
    for i in range(4):
        box(x, y - .17, .16 + i * .15, .48, .04, .055, mat('#ff6a2a' if on else '#3a2a26', .4, emit=4.5 if on else 0), r=.015)

def cup(x, y, z, full):
    cyl(x, y, z + .16, .13, .32, mat('#cfe9f5', .08, glass=.85), r=.02)
    if full: cyl(x, y, z + .1, .112, .18, mat('#4fb8e8', .1, emit=.5), r=.01)

def pane(x, y, z, w, h, title, lines, color, face='#10201b'):
    """A tall readout: a heading and a few lines, for records and lists."""
    box(x, y, z, w + .16, .1, h + .16, dark(), r=.05)
    box(x, y - .05, z, w, .02, h, mat(face, .1, coat=1), r=.01)
    size = min(w / (max(map(len, [title] + lines)) * .66), h / ((len(lines) + 1.6) * 1.35))
    top = z + h / 2 - size * 1.1
    words(x, y - .066, top, title, size, mat('#eadfd5', .5, emit=1.6))
    for i, line in enumerate(lines):
        words(x, y - .066, top - (i + 1.3) * size * 1.3, line, size, mat(color, .5, emit=2.6))

def dust(strength):
    random.seed(7)
    for _ in range(int(120 * strength)):
        ball(random.uniform(-4, 4), random.uniform(.9, 2.3), random.uniform(.1, 3.6), random.uniform(.008, .03),
             mat('#e0905a', .9, emit=.6))

# ---------------------------------------------------------------- Arrival
def t1101(st):   # the heat budget, counting nobody
    pane(-1.6, .7, 1.9, 2.3, 1.5, 'RESIDENTS', [pick(st, '???', '7', '0')], TONE[st])
    for i in range(3): heater(-2.6 + i * .8, -.3, st == 'good')
    pim(1.0, -.4, 1.05, pick(st, 'calm', 'happy', 'sad'))
    astronaut(2.4, .1, '#b8417a', .85, -.3)
    if st == 'bad':
        for i in range(70): ball(random.uniform(-3.5, 3.5), random.uniform(-1, 1), random.uniform(.2, 3.4), .018, white())

def t1102(st):   # a three-fingered hand on the scanner
    door(1.5, 1.0, TONE[st], .8 if st == 'good' else 0)
    box(-.1, .1, .65, .5, .3, 1.3, steel(), r=.08)
    screen(-.1, -.1, 1.55, .8, .5, pick(st, 'SCAN', 'ID 7\nOK', 'ID 7?\nNO'), TONE[st])
    pim(-1.15, -.35, 1.05, pick(st, 'calm', 'happy', 'sad'))
    pane(-2.6, 1.0, 2.2, 1.3, .9, 'ON FILE', ['id: 7'], CYAN)

def t1103(st):   # the galley checks an intake form
    slab(-2.0, .6, 1.7, 1.5, .34, 'allergies: null')
    slab(-2.0, .6, 2.15, 1.5, .34, 'name: Pim')
    box(.5, .2, .45, 2.4, .9, .12, steel(), r=.04)
    for dx in (-1.0, 1.0): box(.5 + dx, .2, .22, .1, .7, .45, dark(), r=.02)
    plate(.2, 0, .55, pick(st, '#3d7d4a', '#d9a441', '#3d7d4a'))
    screen(.6, .55, 1.3, 1.4, .5, pick(st, 'CHECKING', 'SERVE OK', 'CRASH'), TONE[st])
    pim(2.2, -.4, .95, pick(st, 'calm', 'happy', 'shock'))
    if st == 'bad': steam(.6, .5, 1.6)

def t1104(st):   # the queue, and who is first
    box(2.3, .3, .6, 1.4, .9, 1.2, chrome(), r=.12)
    screen(2.3, -.2, 1.55, 1.2, .4, pick(st, 'QUEUE 2', 'BUNK 9', 'BUNK 2'), TONE[st])
    first, second = ('BUNK 2', 'BUNK 9') if st == 'bad' else ('BUNK 9', 'BUNK 2')
    astronaut(.6, -.3, '#0d7a7a' if st == 'bad' else '#b8417a', .9, .5, first)
    astronaut(-1.0, -.1, '#b8417a' if st == 'bad' else '#0d7a7a', .9, .5, second)
    plate(1.6, -.8, .05, '#d9a441')
    pim(-2.5, -.2, .9, pick(st, 'calm', 'happy', 'shock'))

def t1105(st):   # a locker with a label and nothing else
    locker(-1.0, .5, '#7d8791', 'PIM', True, 0)
    slab(-1.0, .0, 1.05, .6, .16, '{ }', face='#d8c9a8')
    screen(1.2, .7, 1.9, 1.7, .7, pick(st, 'BOTTLES ?', 'BOTTLES 0', 'HALTED'), TONE[st])
    cyl(2.5, .3, .9, .55, 1.8, paint('#2f9fb5'), r=.2)
    tube([(2.0, .2, 1.3), (1.2, .2, .7), (.3, .1, .5)], .07, chrome())
    if st == 'bad': drops(.3, 0, .5, 50)
    astronaut(-2.6, -.3, '#3f9a6a', .8, .5)

def t1106(st):   # one bulb, or everyone's
    shared = st == 'bad'
    for i, (name, c) in enumerate((('PIM', '#3f9a6a'), ('JO', '#b8417a'), ('MARCUS', '#0d7a7a'))):
        locker(-1.6 + i * 1.15, .5, c, name, True, 4 if shared else (1 if i == 0 else 0))
    pim(2.3, -.5, 1.0, pick(st, 'calm', 'happy', 'shock'))
    if st == 'wait': bulb(2.05, -1.15, .72)

# ---------------------------------------------------------------- Census
def t1111(st):   # the manifest and its draft
    pane(-1.75, .7, 1.9, 1.5, 1.6, 'MANIFEST', ['soup', 'filters'], CYAN)
    draft = ['soup', 'filters'] + (['forms'] if st == 'good' else [])
    pane(.2, .7, 1.9, 1.5, 1.6, 'DRAFT', draft, TONE[st])
    for i in range(3): crate(-1.8 + i * .5, -.4, .22, .42)
    if st != 'good': slab(.2, -.6, .25, .7, .4, 'FORMS')
    astronaut(2.3, -.2, '#b8417a', .9, -.5)
    if st == 'good': crate(.2, -.5, .25, .46, '#8a7a9a', 0, 'F')

def t1112(st):   # a bunk, and the light
    on = st != 'good'
    box(-.3, .4, .45, 2.9, 1.4, .25, dark(), r=.05)
    box(-.3, .4, .68, 2.75, 1.3, .24, mat('#6c4a8a', .95, noise=.6), r=.1)
    box(-1.4, .4, .9, .6, 1.0, .22, mat('#f1e9dd', .95, noise=.4), r=.1)
    cyl(-.3, 1.0, 2.9, .03, .8, dark())
    cone(-.3, 1.0, 2.45, .42, .14, .34, steel())
    bulb(-.3, 1.0, 2.25, 1.4, on)
    if on: light(-.3, .4, 2.0, '#ffe9a0', 90, .4)
    pim(.3, -.2, .9, pick(st, 'calm', 'happy', 'sad'), z=.6 if st != 'bad' else .0)
    screen(2.1, .8, 1.7, 1.4, .8, pick(st, 'PIM: OFF', 'LIGHT OFF', 'LIGHT ON'), TONE[st])
    if st == 'good':
        for i, size in enumerate((.18, .24, .3)): words(1.0 + i * .25, -.3, 1.9 + i * .3, 'z', size, mat(CYAN, .4, emit=3))

def t1113(st):   # the door with a greeting button
    door(.9, 1.0, TONE[st], .75 if st == 'good' else 0)
    screen(-1.2, .8, 2.3, 2.1, .7, pick(st, 'PRESS', 'WELCOME\nPIM', 'ERROR'), TONE[st])
    box(-1.2, .6, 1.2, .55, .2, .55, steel(), r=.08)
    ball(-1.2, .45, 1.2, .17, mat(TONE[st], .2, emit=2), sy=.55)
    pim(-.45, -.35, 1.0, pick(st, 'calm', 'happy', 'shock'))
    if st == 'bad': steam(-1.2, .6, 1.4)

def t1114(st):   # air budget by kind
    rows = pick(st, ['human ...', 'martian ...', 'cat ...'], ['human 6', 'martian 1', 'cat 1'], ['human NaN', 'martian NaN', 'cat NaN'])
    pane(-1.5, .8, 1.95, 2.2, 1.7, 'AIR BUDGET', rows, TONE[st])
    for i in range(3):
        x = .6 + i * .55
        cyl(x, .5, .8, .22, 1.4, paint('#e9e5de'), r=.14); cyl(x, .5, 1.6, .07, .18, chrome())
        ring(x, .5, 1.75, .1, .025, paint('#c4442c'), rot=(0, 0, 0))
    pim(2.7, -.4, .85, pick(st, 'calm', 'happy', 'shock'))
    cat(-.1, -.9, .02, 'sit' if st != 'bad' else 'happy')

def t1115(st):   # saving a record: does the bunk field survive?
    pane(-1.8, .7, 1.9, 1.6, 1.3, 'BEFORE', ['name', 'bunk: —'], CYAN)
    words(-.45, .4, 1.9, '→', .5, mat(AMBER, .4, emit=3))
    pane(.95, .7, 1.9, 1.6, 1.3, 'LOADED', pick(st, ['...'], ['name', 'bunk: null'], ['name']), TONE[st])
    box(-.45, .2, .5, .9, .6, 1.0, paint('#8d8f96'), r=.07)
    for i in range(3): box(-.45, -.12, .25 + i * .25, .6, .03, .04, mat(GREEN, .4, emit=2 + i), r=.01)
    pim(2.5, -.35, .95, pick(st, 'calm', 'happy', 'sad'))

def t1116(st):   # the air rules under glass
    box(0, .7, .5, 2.6, .9, 1.0, steel(), r=.08)
    pane(0, .5, 1.75, 2.0, 1.2, 'AIR RULES', ['min O2: ' + pick(st, '19', '19', '0'), 'max CO2: 1'], TONE[st])
    ice = mat('#bfe8ff', .12, glass=.92)
    if st == 'good': box(0, .42, 1.75, 2.45, .12, 1.6, ice, r=.1)
    else:
        for dx in (-1.18, 1.18): box(dx, .42, 1.75, .12, .14, 1.6, ice, r=.04)
        for dz in (.95, 2.55): box(0, .42, dz, 2.45, .14, .12, ice, r=.04)
    astronaut(-2.6, -.3, '#0d7a7a', .85, .5)
    leaf_plant(2.5, -.1, st != 'bad')

# ---------------------------------------------------------------- Dust storm
def t1121(st):   # Pim and the keypad
    door(.6, 1.0, TONE[st], .8 if st == 'good' else 0)
    box(-.8, .7, 1.2, .7, .16, 1.0, steel(), r=.06)
    screen(-.8, .5, 1.95, .95, .4, pick(st, '"7"', 'PIM', 'UNKNOWN'), TONE[st])
    for i in range(9):
        x, z = -.99 + (i % 3) * .19, 1.45 - (i // 3) * .19
        box(x, .6, z, .15, .08, .15, mat('#eadfd5' if i != 6 else AMBER, .5, emit=0 if i != 6 else 2), r=.03)
    pim(-1.7 if st != 'good' else .6, -.35 if st != 'good' else .2, .95, pick(st, 'calm', 'happy', 'sad'))
    if st != 'good': dust(1.0 if st == 'bad' else .5)

def t1122(st):   # notes, and a filter
    pane(-1.6, .7, 1.95, 1.8, 1.5, 'RECORD', ['name: Sana'] + ([] if st == 'bad' else ['note: kept']), GREEN if st != 'bad' else RED)
    words(0, .4, 1.9, '→', .5, mat(AMBER, .4, emit=3))
    pane(1.55, .7, 1.95, 1.8, 1.5, 'PUBLIC COPY', pick(st, ['...'], ['name: Sana'], ['name: Sana']), CYAN)
    cone(0, .1, .7, .1, .5, .6, chrome()); cyl(0, .1, .28, .09, .4, chrome())
    if st == 'bad':
        for i in range(8): box(-.7 + i * .17, -.7 - (i % 2) * .2, .03, .13, .18, .008, white(), r=.003, rot=(0, 0, i * .7))
    astronaut(-2.9, -.3, '#2f7d4f', .8, .4)

def t1123(st):   # the storm door and a level 10 badge
    door(.5, 1.0, TONE[st], .8 if st == 'good' else 0)
    screen(-1.35, .7, 1.85, 1.3, .55, pick(st, 'LEVEL 10', 'LEVEL 10\nOPEN', 'LEVEL 10\nDENIED'), TONE[st])
    astronaut(-1.4 if st != 'good' else .5, -.3 if st != 'good' else .3, '#e08a2c', 1.0, .4 if st != 'good' else 0)
    slab(-1.35, .2, 1.35, .7, .2, 'CMDR 10', face='#e8b53c')
    if st != 'good': dust(1.0 if st == 'bad' else .5)
    pim(2.4, -.2, .8, pick(st, 'calm', 'happy', 'shock'))

def t1124(st):   # roll call
    rows = pick(st, ['...'], ['Jo', 'Pim', 'Sana'], ['Sana', 'Jo', 'Pim?'])
    pane(-1.9, .8, 1.9, 1.5, 1.7, 'ROLL CALL', rows, TONE[st])
    astronaut(-.3, -.1, '#b8417a', .85, 0)
    pim(.9, -.4, .9, pick(st, 'calm', 'happy', 'sad'))
    astronaut(2.1, -.1, '#2f7d4f', .85, -.1)
    if st == 'bad': words(2.1, -.5, 2.3, '?', .55, mat(RED, .4, emit=3.5))

def t1125(st):   # too many heaters
    n = 4 if st == 'bad' else 1
    for i in range(n): heater(-.7 + i * .72 - (n - 1) * .36 + .7, .2, True)
    pim(1.6, -.5, .95, pick(st, 'calm', 'happy', 'shock'))
    pane(-2.3, .8, 1.9, 1.4, 1.5, 'HEAT LIST', ['Pim'] * (4 if st == 'bad' else 1), TONE[st])
    box(2.7, 1.0, 1.7, .8, .3, 1.1, paint('#7d8791'), r=.05)
    for i in range(3): box(2.7, .82, 2.0 - i * .3, .5, .06, .16, mat(TONE[st], .4, emit=2), r=.02)
    if st == 'bad': steam(2.7, .7, 2.1)

def t1126(st):   # eight residents, one dispenser
    cyl(-2.0, .5, .9, .65, 1.8, paint('#2f9fb5'), r=.22)
    screen(-2.0, -.2, 1.3, .9, .4, pick(st, 'READY', '8 CUPS', '1 CUP'), TONE[st])
    box(.6, .1, .3, 3.0, .8, .12, steel(), r=.04)
    for dx in (-1.3, 1.3): box(.6 + dx, .1, .14, .1, .6, .28, dark(), r=.02)
    for i in range(8):
        x, y = -.6 + (i % 4) * .7, -.1 + (i // 4) * .38
        cup(x, y, .36, st == 'good' or (st == 'bad' and i == 0))
    pim(2.6, -.6, .9, pick(st, 'calm', 'happy', 'sad'))
    astronaut(.3, 1.3, '#e08a2c', .75, 0)
    astronaut(1.6, 1.3, '#0d7a7a', .75, 0)

SCENES = {n: globals()[f't{n}'] for n in (1101, 1102, 1103, 1104, 1105, 1106, 1111, 1112, 1113, 1114, 1115, 1116, 1121, 1122, 1123, 1124, 1125, 1126)}

if __name__ == '__main__':
    s.SCENES = SCENES        # the same studio, room and renderer, with these subjects
    s.main()
