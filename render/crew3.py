# Crew v3: one body kit, one rig, one set of clips, exported as glTF for the Stage (design/STAGE-PLAN.md section 3).
#   blender -b -P render/crew3.py -- okafor [--out img/crew3] [--preview <folder>]
# Units are metres, the character is about 1.9 m tall, faces -Y (so the room camera, which looks along +Y, sees the front), her left is +X.
# The body is a metaball union (clay-soft by construction), coloured by region as vertex colours, skinned by distance to the bones.
# Face parts are separate meshes on their own bones (eyes look, lids blink, brows move) and a mouth with shape keys, so the page can act.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
K = 1 / .57                                              # metaball radius per surface radius at stiffness 2

def hexlin(h):
    h = h.lstrip('#'); return tuple(round((int(h[i:i + 2], 16) / 255) ** 2.2, 5) for i in (0, 2, 4))

# ---------------------------------------------------------------- who
LOOKS = {
    'okafor': dict(skin='#a8693f', suit='#c4571f', trim='#8a3a12', pants='#7a3417', hair='#1a1210', boot='#2b2220', glove='#e4dccd', iris='#3a2216', badge='#ffd23a', collar='#ece6da', belly=1.0, shoulders=1.0, style='okafor'),
    'marcus': dict(skin='#f0cfb6', suit='#17898a', trim='#0e5a5c', pants='#14696b', hair='#b5532a', boot='#2b2220', glove='#e4dccd', iris='#2d5f7a', badge='#ffd23a', collar='#ece6da', belly=.82, shoulders=1.04, style='marcus', cheeks='#e9a28f'),
    'jo': dict(skin='#f3c7ae', suit='#b8417a', trim='#7d2556', pants='#8f2f60', hair='#8a3b2a', boot='#2b2220', glove='#e4dccd', iris='#4a3020', badge='#ffd23a', collar='#ece6da', belly=.78, shoulders=.92, style='jo', cheeks='#ee9f94'),
    'priya': dict(skin='#d6a07a', suit='#6a4fd0', trim='#43318f', pants='#4a3aa0', hair='#15101a', boot='#2b2220', glove='#e4dccd', iris='#2a1a14', badge='#ffd23a', collar='#ece6da', belly=.88, shoulders=.98, style='priya', cheeks='#d98a78'),
    'sana': dict(skin='#85563a', suit='#2e8b57', trim='#1d5c39', pants='#24704a', hair='#1d1411', boot='#2b2220', glove='#e4dccd', iris='#2a1810', badge='#e8b33a', collar='#ece6da', belly=.9, shoulders=1.0, style='sana', cheeks='#b8715a'),
    'pim': dict(kind='alien', skin='#4fcf4a', suit='#3fb83c', trim='#2c8f2b', pants='#3fb83c', hair='#2c8f2b', boot='#3fb83c', glove='#3fb83c', iris='#2a1810', badge='#f1f7d0', collar='#9be68f', belly=1.0, shoulders=1.0, style='alien', tip='#fff6a8', patch='#a8f0a0'),
    'wick': dict(kind='alien', skin='#8a4fe0', suit='#7a3fd0', trim='#5a2aa5', pants='#7a3fd0', hair='#5a2aa5', boot='#7a3fd0', glove='#7a3fd0', iris='#2a1810', badge='#ffe0ff', collar='#b78cf0', belly=1.0, shoulders=1.0, style='alien', tip='#ff9be8', patch='#c9a8f5'),
}
# the player: four to pick from (js/avatar.js names them)
LOOKS['you1'] = dict(skin='#e0a77e', suit='#e2a11c', trim='#a9730c', pants='#b98212', hair='#241812', boot='#2b2220', glove='#e4dccd', iris='#3a2216', badge='#5ff0d2', collar='#fdf6e8', belly=.86, shoulders=.98, style='jo')
LOOKS['you2'] = dict(skin='#f2d0b4', suit='#2f7fd6', trim='#1d568f', pants='#27689f', hair='#2a2028', boot='#2b2220', glove='#e4dccd', iris='#2d4a6a', badge='#5ff0d2', collar='#fdf6e8', belly=.86, shoulders=.98, style='marcus')
LOOKS['you3'] = dict(skin='#7c4a2e', suit='#d8483a', trim='#96291f', pants='#ab372c', hair='#150f0d', boot='#2b2220', glove='#e4dccd', iris='#2a1810', badge='#5ff0d2', collar='#fdf6e8', belly=.86, shoulders=.98, style='sana')
LOOKS['you4'] = dict(skin='#f4cdb0', suit='#5b6b7c', trim='#38434f', pants='#46535f', hair='#e0b24a', boot='#2b2220', glove='#e4dccd', iris='#3a6a5a', badge='#5ff0d2', collar='#fdf6e8', belly=.86, shoulders=.98, style='priya')
LOOKS['hab'] = dict(kind='robot', skin='#e8e1d3', suit='#d9d2c4', trim='#8f98a3', pants='#c9c2b4', hair='#8f98a3', boot='#d9d2c4', glove='#aeb6c0', iris='#7fe3ff', badge='#ffd23a', collar='#ece6da', style='hab')
LOOKS['biscuit'] = dict(kind='cat', skin='#e8872a', suit='#e8872a', trim='#a8561a', pants='#e8872a', hair='#a8561a', boot='#f3e6d0', glove='#f3e6d0', iris='#6fd08a', badge='#f3a0a0', collar='#f3e6d0', style='cat', belly=1.0, shoulders=1.0)
FACES_EXTRA = {'cat': dict(eye=(.058, -.385, .525), er=.036, brow=(.058, -.395, .59), bw=.022, mouth=(.436, .024, .012), iris=.024), 'robot': dict(eye=(.14, -.21, 1.2), er=.04, brow=(.14, -.22, 1.3), bw=.05, mouth=(1.1, .05, .02), iris=.02)}

def regions(L):
    """(name, kind, a, b, surface radius, colour group, size scale for ellipsoids). Left side (+X) is mirrored below."""
    if L.get('kind') == 'alien': return alien_regions(L)
    if L.get('kind') == 'chibi': return chibi_regions(L)
    if L.get('kind') == 'cat': return cat_regions(L)
    P = []
    def add(*a): P.append(a)
    # torso, big and round on purpose: this is the pushed style, a toy with weight
    add('hips', 'E', (0, 0, .85), None, 1, 'pants', (.23, .18, .13))
    add('belly', 'E', (0, -.035, .98), None, 1, 'suit', (.27 * L['belly'], .235 * L['belly'], .22))
    add('chest', 'E', (0, 0, 1.2), None, 1, 'suit', (.28 * L['shoulders'], .21, .2))
    add('collar', 'E', (0, 0, 1.385), None, 1, 'collar', (.165, .155, .05))
    add('neck', 'C', (0, 0, 1.38), (0, 0, 1.45), .085, 'skin', None)
    # head: large, a little wider than tall
    add('head', 'E', (0, 0, 1.62), None, 1, 'skin', (.255, .265, .285))
    add('chin', 'B', (0, -.15, 1.43), None, .1, 'skin', None)
    add('nose', 'B', (0, -.262, 1.565), None, .05, 'skin', None)
    add('brow', 'C', (-.11, -.225, 1.7), (.11, -.225, 1.7), .035, 'skin', None)
    st = L['style']
    if st == 'okafor':
        add('hairback', 'B', (0, .16, 1.7), None, .14, 'hair', None); add('mous', 'E', (0, -.262, 1.515), None, 1, 'hair', (.095, .03, .03))
    if st == 'marcus':
        add('hairback', 'E', (0, .06, 1.8), None, 1, 'hair', (.22, .22, .1)); add('mous', 'E', (0, -.262, 1.515), None, 1, 'hair', (.13, .04, .04))
        add('curlL', 'B', (.125, -.25, 1.5), None, .04, 'hair', None); add('curlR', 'B', (-.125, -.25, 1.5), None, .04, 'hair', None)
    if st in ('jo', 'priya', 'sana'):
        add('hairback', 'E', (0, .02, 1.755), None, 1, 'hair', (.275, .275, .15)); add('fringe', 'E', (0, -.2, 1.8), None, 1, 'hair', (.2, .07, .06))
    if st == 'jo': add('clip', 'B', (.2, -.19, 1.81), None, .032, 'badge', None)
    if st == 'sana': add('bun', 'B', (0, .1, 1.98), None, .1, 'hair', None)
    for s_, n in ((1, 'L'), (-1, 'R')):
        x = lambda v: (s_ * v[0], v[1], v[2])
        add('ear' + n, 'B', x((.26, .015, 1.6)), None, .05, 'skin', None)
        if st == 'okafor': add('tuft' + n, 'E', x((.215, .05, 1.74)), None, 1, 'hair', (.06, .1, .11))
        if st == 'jo': add('bob' + n, 'C', x((.245, .0, 1.72)), x((.255, .02, 1.5)), .075, 'hair', None)
        if st == 'priya': add('long' + n, 'C', x((.24, .05, 1.72)), x((.27, .1, 1.18)), .08, 'hair', None)
        if st == 'sana': add('ring' + n, 'B', x((.27, -.01, 1.5)), None, .028, 'badge', None)
        add('shoulder' + n, 'B', x((.31, 0, 1.3)), None, .125, 'suit', None)
        add('uarm' + n, 'C', x((.32, 0, 1.28)), x((.41, 0, 1.0)), .078, 'suit', None)
        add('farm' + n, 'C', x((.41, 0, 1.0)), x((.44, -.045, .76)), .072, 'suit', None)
        add('cuff' + n, 'C', x((.44, -.05, .74)), x((.445, -.055, .7)), .085, 'trim', None)
        add('hand' + n, 'E', x((.445, -.06, .64)), None, 1, 'glove', (.085, .095, .105))
        add('thumb' + n, 'B', x((.385, -.105, .67)), None, .042, 'glove', None)
        add('thigh' + n, 'C', x((.125, 0, .84)), x((.13, 0, .47)), .118, 'pants', None)
        add('shin' + n, 'C', x((.13, 0, .47)), x((.13, 0, .2)), .098, 'pants', None)
        add('sock' + n, 'C', x((.13, 0, .2)), x((.13, 0, .17)), .108, 'trim', None)
        add('boot' + n, 'C', x((.13, -.005, .125)), x((.13, -.14, .115)), .112, 'boot', None)
        add('toe' + n, 'B', x((.13, -.16, .105)), None, .105, 'boot', None)
        add('pouch' + n, 'E', x((.2, -.05, .86)), None, 1, 'trim', (.06, .075, .085)) if n == 'R' else None
    return [p for p in P if p]

def cat_regions(L):
    """A small orange cat, long along Y, head at -Y. Bone names are the people's, so the walk and idle clips play on her too: rear legs are the thighs, front legs the arms."""
    P = []
    def add(*a): P.append(a)
    add('hips', 'E', (0, .2, .33), None, 1, 'suit', (.13, .17, .15)); add('belly', 'E', (0, .02, .34), None, 1, 'suit', (.13, .2, .15)); add('chest', 'E', (0, -.14, .36), None, 1, 'suit', (.14, .14, .16))
    add('neck', 'C', (0, -.2, .4), (0, -.26, .46), .08, 'skin', None); add('collar', 'E', (0, -.19, .34), None, 1, 'collar', (.07, .06, .1))
    add('head', 'E', (0, -.3, .5), None, 1, 'skin', (.135, .108, .108)); add('chin', 'E', (0, -.372, .458), None, 1, 'collar', (.072, .05, .05)); add('nose', 'B', (0, -.41, .49), None, .02, 'badge', None)
    add('cheekL', 'B', (.075, -.365, .465), None, .035, 'collar', None); add('cheekR', 'B', (-.075, -.365, .465), None, .035, 'collar', None)
    for s_, n in ((1, 'L'), (-1, 'R')):
        x = lambda v: (s_ * v[0], v[1], v[2])
        add('tuft' + n, 'E', x((.09, -.28, .6)), None, 1, 'skin', (.048, .03, .06)); add('ear' + n, 'E', x((.092, -.305, .6)), None, 1, 'badge', (.028, .012, .04))
        add('thigh' + n, 'C', x((.075, .24, .32)), x((.075, .26, .13)), .06, 'pants', None); add('shin' + n, 'C', x((.075, .26, .13)), x((.075, .25, .04)), .042, 'pants', None); add('boot' + n, 'E', x((.075, .22, .02)), None, 1, 'boot', (.045, .07, .03))
        add('uarm' + n, 'C', x((.085, -.15, .32)), x((.085, -.15, .15)), .05, 'suit', None); add('farm' + n, 'C', x((.085, -.15, .15)), x((.085, -.155, .04)), .04, 'suit', None); add('hand' + n, 'E', x((.085, -.18, .02)), None, 1, 'glove', (.045, .065, .03))
    add('tail1', 'C', (0, .32, .4), (0, .5, .48), .035, 'suit', None); add('tail2', 'C', (0, .5, .48), (0, .6, .66), .03, 'suit', None); add('tail3', 'C', (0, .6, .66), (0, .6, .84), .028, 'trim', None)
    return P

def alien_regions(L):
    """A round green or purple critter, a metre tall: pot belly, big head, stubby limbs, two aerials. Same bone names as the people, so the same clips play."""
    P = []
    def add(*a): P.append(a)
    add('hips', 'E', (0, 0, .42), None, 1, 'suit', (.2, .18, .12)); add('belly', 'E', (0, -.01, .56), None, 1, 'suit', (.27, .24, .27)); add('chest', 'E', (0, 0, .74), None, 1, 'suit', (.22, .2, .13))
    add('neck', 'C', (0, 0, .8), (0, 0, .86), .08, 'skin', None); add('collar', 'B', (0, 0, .85), None, .01, 'skin', None)
    add('head', 'E', (0, 0, 1.06), None, 1, 'skin', (.35, .32, .31)); add('chin', 'B', (0, -.1, .88), None, .1, 'skin', None)
    for s_, n in ((1, 'L'), (-1, 'R')):
        x = lambda v: (s_ * v[0], v[1], v[2])
        add('tuft' + n, 'C', x((.1, 0, 1.3)), x((.17, 0, 1.52)), .017, 'hair', None); add('ear' + n, 'B', x((.175, 0, 1.56)), None, .055, 'badge', None)
        add('shoulder' + n, 'B', x((.22, 0, .72)), None, .075, 'suit', None); add('uarm' + n, 'C', x((.23, 0, .72)), x((.31, -.01, .55)), .062, 'suit', None)
        add('farm' + n, 'C', x((.31, -.01, .55)), x((.33, -.04, .4)), .058, 'suit', None); add('hand' + n, 'E', x((.335, -.05, .35)), None, 1, 'glove', (.07, .075, .075))
        add('thigh' + n, 'C', x((.1, 0, .4)), x((.11, 0, .2)), .095, 'pants', None); add('shin' + n, 'C', x((.11, 0, .2)), x((.11, 0, .1)), .085, 'pants', None)
        add('boot' + n, 'E', x((.11, -.06, .06)), None, 1, 'boot', (.1, .15, .06))
    return P

CS = 1.3                                                      # chibi people are built at the alien's proportions, then scaled up to person size
def chibi_regions(L):
    """The simple style: a big round head, a soft little suit, stubby limbs and one or two shapes of hair. Same bones as everyone."""
    P = []
    def add(name, kind, a, b, rad, grp, size):
        sc = lambda v: None if v is None else tuple(c * CS for c in v)
        P.append((name, kind, sc(a), sc(b), rad * CS, grp, None if size is None else tuple(c * CS for c in size)))
    st = L['style']; sh = L['shoulders']; bl = L['belly']
    add('hips', 'E', (0, 0, .42), None, 1, 'pants', (.2, .18, .12)); add('belly', 'E', (0, -.01, .56), None, 1, 'suit', (.25 * bl, .22 * bl, .25)); add('chest', 'E', (0, 0, .74), None, 1, 'suit', (.22 * sh, .2, .13))
    add('neck', 'C', (0, 0, .8), (0, 0, .86), .075, 'skin', None); add('collar', 'E', (0, 0, .835), None, 1, 'collar', (.15, .14, .045))
    add('head', 'E', (0, 0, 1.06), None, 1, 'skin', (.34, .32, .31)); add('nose', 'B', (0, -.305, 1.0), None, .04, 'skin', None)
    if st in ('okafor',):
        add('mous', 'E', (0, -.3, .93), None, 1, 'hair', (.11, .04, .035))
    if st == 'marcus':
        add('hairback', 'E', (0, .1, 1.17), None, 1, 'hair', (.385, .35, .285)); add('mous', 'E', (0, -.3, .93), None, 1, 'hair', (.14, .045, .04))
        add('fringe', 'E', (0, -.19, 1.35), None, 1, 'hair', (.26, .1, .07))
    if st in ('jo', 'priya', 'sana'):
        add('hairback', 'E', (0, .1, 1.16), None, 1, 'hair', (.365, .335, .28)); add('fringe', 'E', (0, -.19, 1.33), None, 1, 'hair', (.23, .09, .07))
    if st == 'sana': add('bun', 'B', (0, .1, 1.5), None, .11, 'hair', None)
    for s_, n in ((1, 'L'), (-1, 'R')):
        x = lambda v: (s_ * v[0], v[1], v[2])
        add('ear' + n, 'B', x((.335, 0, 1.0)), None, .06, 'skin', None)
        if st == 'okafor': add('tuft' + n, 'E', x((.31, .05, 1.14)), None, 1, 'hair', (.07, .11, .12))
        if st == 'jo': add('bob' + n, 'C', x((.31, .02, 1.2)), x((.33, .04, .95)), .085, 'hair', None)
        if st == 'priya': add('long' + n, 'C', x((.3, .1, 1.2)), x((.3, .16, .66)), .085, 'hair', None)
        if st == 'marcus': add('curl' + n, 'B', x((.33, .0, 1.2)), None, .09, 'hair', None)
        add('shoulder' + n, 'B', x((.22 * sh, 0, .72)), None, .075, 'suit', None); add('uarm' + n, 'C', x((.23 * sh, 0, .72)), x((.31, -.01, .55)), .062, 'suit', None)
        add('farm' + n, 'C', x((.31, -.01, .55)), x((.33, -.04, .4)), .058, 'suit', None); add('hand' + n, 'E', x((.335, -.05, .35)), None, 1, 'skin', (.07, .075, .075))
        add('thigh' + n, 'C', x((.1, 0, .4)), x((.11, 0, .2)), .095, 'pants', None); add('shin' + n, 'C', x((.11, 0, .2)), x((.11, 0, .1)), .085, 'pants', None)
        add('boot' + n, 'E', x((.11, -.06, .06)), None, 1, 'boot', (.1, .15, .06))
    return P

def seg_dist(p, a, b):
    ab = b - a; t = max(0, min(1, (p - a).dot(ab) / max(ab.length_squared, 1e-9))); return (p - (a + ab * t)).length

def region_sdf(r, p):
    name, kind, a, b, rad, grp, size = r; a = Vector(a)
    if kind == 'B': return (p - a).length - rad
    if kind == 'C': return seg_dist(p, a, Vector(b)) - rad
    q = p - a; sx, sy, sz = size; return (Vector((q.x / sx, q.y / sy, q.z / sz))).length * min(sx, sy, sz) - min(sx, sy, sz)

# ---------------------------------------------------------------- body
def build_body(L, keep=None):
    mb = bpy.data.metaballs.new('body'); mb.resolution = .02; mb.render_resolution = .02; mb.threshold = .6
    ob = bpy.data.objects.new('body_mb', mb); bpy.context.collection.objects.link(ob)
    R = [r for r in regions(L) if keep is None or keep(r[0])]
    for name, kind, a, b, rad, grp, size in R:
        if name == 'patch': continue
        if kind == 'B':
            e = mb.elements.new(type='BALL'); e.co = a; e.radius = rad * K
        elif kind == 'C':
            a_, b_ = Vector(a), Vector(b); e = mb.elements.new(type='CAPSULE'); e.co = (a_ + b_) / 2; e.radius = rad * K
            e.size_x = (b_ - a_).length / 2; e.rotation = Vector((1, 0, 0)).rotation_difference((b_ - a_).normalized())
        else:
            e = mb.elements.new(type='ELLIPSOID'); e.co = a; m = min(size); e.radius = m * K; e.size_x, e.size_y, e.size_z = (s / m for s in size)
        e.stiffness = 2.0
    bpy.context.view_layer.update()
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    mesh = bpy.data.meshes.new('body'); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(mesh); bm.free()
    ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    o = bpy.data.objects.new('body', mesh); bpy.context.collection.objects.link(o)
    mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = .55
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    for p in mesh.polygons: p.use_smooth = True
    return o, R

def paint(o, R, L):
    """Colour by nearest region, plus the details that are only paint: belt, seams, badge, pocket, collar line."""
    col = {k: hexlin(L[k]) for k in ('skin', 'suit', 'trim', 'pants', 'hair', 'boot', 'glove', 'collar', 'badge')}
    cl = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    rs = [r for r in R if r[0] != 'patch']
    for i, v in enumerate(o.data.vertices):
        p = v.co; ds = [(region_sdf(r, p), r[5]) for r in rs]; dmin = min(d for d, _ in ds); mix = {}
        for d, g in ds:
            w = math.exp(-((d - dmin) / (.005 if L.get('kind') == 'chibi' else .014)) ** 2)
            if w > .01: mix[g] = mix.get(g, 0) + w
        tot = sum(mix.values()); grp = max(mix, key=mix.get); c = tuple(sum(col[g][k] * w for g, w in mix.items()) / tot for k in range(3))
        if L.get('kind') == 'cat':
            if grp in ('suit', 'skin', 'pants') and math.sin(p.y * 48) > .55 and p.z > .28 and p.x ** 2 < .02: c = tuple(a * .62 for a in c)
            cl.data[i].color = (*c, 1); continue
        if L.get('kind') == 'chibi':
            if grp == 'skin' and p.y < -.12 * CS and p.z > .7 * CS:                                                                    # a little blush and a warmer nose
                warm = hexlin(L.get('blush', '#e0705f'))
                for cx_ in (.2 * CS, -.2 * CS):
                    d_ = math.sqrt((p.x - cx_) ** 2 + ((p.z - .955 * CS) * 1.3) ** 2); k_ = max(0.0, 1 - d_ / (.095 * CS)) ** 1.3 * .5
                    c = tuple(a * (1 - k_) + b * k_ for a, b in zip(c, warm))
                dn = math.sqrt(p.x ** 2 + (p.z - 1.0 * CS) ** 2)
                if dn < .05 * CS and p.y < -.28 * CS: k_ = (1 - dn / (.05 * CS)) * .35; c = tuple(a * (1 - k_) + b * k_ for a, b in zip(c, warm))
            if grp == 'suit' and abs(p.z - .5 * CS) < .022 * CS and abs(p.y) < .5: c = col['trim']                                          # belt
            if grp == 'suit' and p.y < -.1 * CS and (p.x - .12 * CS) ** 2 + (p.z - .78 * CS) ** 2 < (.04 * CS) ** 2: c = col['badge']      # badge
            cl.data[i].color = (*c, 1); continue
        if L.get('kind') == 'alien':
            if grp == 'suit' and p.y < -.1 and .38 < p.z < .72 and abs(p.x) < .17: c = hexlin(L['patch'])
            cl.data[i].color = (*c, 1); continue
        if L.get('cheeks') and grp == 'skin' and p.y < -.19 and abs(p.x) > .1 and abs(p.x) < .2 and 1.5 < p.z < 1.58: c = tuple(a * .55 + b * .45 for a, b in zip(c, hexlin(L['cheeks'])))
        if grp == 'suit' and p.z < 1.06 and p.z > .92 and abs(p.y) < .5: c = col['trim'] if abs(p.z - .995) < .022 else c        # belt
        if grp == 'suit' and p.y < -.1 and abs(p.z - 1.12) < .03 and abs(p.x) < .2: c = tuple(x * .72 for x in c)                  # seam
        if grp == 'suit' and p.y < -.12 and .17 < p.x < .27 and 1.17 < p.z < 1.27: c = hexlin(L['badge'])                           # badge
        if grp == 'suit' and p.y < -.1 and -.2 < p.x < -.1 and 1.0 < p.z < 1.14: c = col['trim']                                   # pocket
        if abs(p.x) > .38 and abs(p.z - 1.3) < .05 and grp == 'suit': c = col['collar']                                              # shoulder patch band
        cl.data[i].color = (*c, 1)
    return cl

# ---------------------------------------------------------------- rig
# Where the face sits on the head, per kind of body. eye = centre of the left eye; er = its radius; brow = left brow centre; mouth = (centre z, half width, half height).
FACES = {'human': dict(eye=(.095, -.225, 1.62), er=.068, brow=(.095, -.245, 1.715), bw=.058, mouth=(1.452, .075, .028), iris=.042),
         'alien': dict(eye=(.145, -.265, 1.08), er=.115, brow=(.145, -.3, 1.22), bw=.07, mouth=(.9, .06, .028), iris=.07),
         'chibi': dict(eye=(.125 * 1.3, -.262 * 1.3, 1.05 * 1.3), er=.092 * 1.3, brow=(.125 * 1.3, -.285 * 1.3, 1.2 * 1.3), bw=.06 * 1.3, mouth=(.9 * 1.3, .055 * 1.3, .026 * 1.3), iris=.06 * 1.3)}
def face_of(L): return FACES_EXTRA.get(L.get('kind')) or FACES[L.get('kind') if L.get('kind') in ('alien', 'chibi') else 'human']

def bones_for(L):
    if L.get('kind') == 'chibi':
        A = bones_for(dict(L, kind='alien'))
        return [(n, par, tuple(c * CS for c in h), tuple(c * CS for c in t)) for n, par, h, t in A]
    """name, parent, head, tail. The people are 1.9 m; the critters are squashed into the same names so every clip plays on both."""
    F = face_of(L); ex, ey, ez = F['eye']; bx, by, bz = F['brow']
    if L.get('kind') == 'cat':
        B = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, .24, .33), (0, .1, .34)), ('spine', 'hips', (0, .1, .34), (0, -.02, .35)), ('chest', 'spine', (0, -.02, .35), (0, -.18, .37)),
             ('neck', 'chest', (0, -.18, .38), (0, -.27, .46)), ('head', 'neck', (0, -.27, .46), (0, -.3, .66)), ('tail1', 'hips', (0, .3, .4), (0, .5, .48)), ('tail2', 'tail1', (0, .5, .48), (0, .6, .66)), ('tail3', 'tail2', (0, .6, .66), (0, .6, .84))]
        for sd, n in ((1, 'L'), (-1, 'R')):
            B += [(f'thigh.{n}', 'hips', (sd * .075, .24, .32), (sd * .075, .26, .13)), (f'shin.{n}', f'thigh.{n}', (sd * .075, .26, .13), (sd * .075, .25, .04)), (f'foot.{n}', f'shin.{n}', (sd * .075, .25, .04), (sd * .075, .16, .02)),
                  (f'upper_arm.{n}', 'chest', (sd * .085, -.15, .32), (sd * .085, -.15, .15)), (f'forearm.{n}', f'upper_arm.{n}', (sd * .085, -.15, .15), (sd * .085, -.155, .04)), (f'hand.{n}', f'forearm.{n}', (sd * .085, -.155, .04), (sd * .085, -.22, .02))]
    elif L.get('kind') == 'robot':
        B = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, .1), (0, 0, .5)), ('spine', 'hips', (0, 0, .5), (0, 0, .62)), ('chest', 'spine', (0, 0, .62), (0, 0, .98)), ('neck', 'chest', (0, 0, .98), (0, 0, 1.0)),
             ('head', 'neck', (0, 0, 1.0), (0, 0, 1.5)), ('antenna', 'head', (.12, 0, 1.46), (.12, 0, 1.7))]
        for sd, n in ((1, 'L'), (-1, 'R')):
            B += [(f'shoulder.{n}', 'chest', (sd * .05, 0, .84), (sd * .24, 0, .84)), (f'upper_arm.{n}', f'shoulder.{n}', (sd * .24, 0, .84), (sd * .34, -.02, .66)), (f'forearm.{n}', f'upper_arm.{n}', (sd * .34, -.02, .66), (sd * .36, -.06, .5)),
                  (f'hand.{n}', f'forearm.{n}', (sd * .36, -.06, .5), (sd * .36, -.07, .42))]
    elif L.get('kind') == 'alien':
        B = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, .4), (0, 0, .5)), ('spine', 'hips', (0, 0, .5), (0, 0, .62)), ('chest', 'spine', (0, 0, .62), (0, 0, .8)),
             ('neck', 'chest', (0, 0, .8), (0, 0, .87)), ('head', 'neck', (0, 0, .87), (0, 0, 1.45))]
        for sd, n in ((1, 'L'), (-1, 'R')):
            B += [(f'shoulder.{n}', 'chest', (sd * .08, 0, .72), (sd * .22, 0, .72)), (f'upper_arm.{n}', f'shoulder.{n}', (sd * .22, 0, .72), (sd * .31, -.01, .55)),
                  (f'forearm.{n}', f'upper_arm.{n}', (sd * .31, -.01, .55), (sd * .33, -.04, .4)), (f'hand.{n}', f'forearm.{n}', (sd * .33, -.04, .4), (sd * .335, -.05, .3)),
                  (f'thigh.{n}', 'hips', (sd * .1, 0, .4), (sd * .11, 0, .2)), (f'shin.{n}', f'thigh.{n}', (sd * .11, 0, .2), (sd * .11, 0, .1)), (f'foot.{n}', f'shin.{n}', (sd * .11, 0, .1), (sd * .11, -.2, .04))]
    else:
        B = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, .84), (0, 0, .98)), ('spine', 'hips', (0, 0, .98), (0, 0, 1.15)), ('chest', 'spine', (0, 0, 1.15), (0, 0, 1.34)),
             ('neck', 'chest', (0, 0, 1.34), (0, 0, 1.44)), ('head', 'neck', (0, 0, 1.44), (0, 0, 1.9))]
        for sd, n in ((1, 'L'), (-1, 'R')):
            B += [(f'shoulder.{n}', 'chest', (sd * .1, 0, 1.3), (sd * .3, 0, 1.3)), (f'upper_arm.{n}', f'shoulder.{n}', (sd * .3, 0, 1.3), (sd * .41, 0, 1.0)),
                  (f'forearm.{n}', f'upper_arm.{n}', (sd * .41, 0, 1.0), (sd * .44, -.045, .76)), (f'hand.{n}', f'forearm.{n}', (sd * .44, -.045, .76), (sd * .445, -.06, .6)),
                  (f'thigh.{n}', 'hips', (sd * .125, 0, .84), (sd * .13, 0, .47)), (f'shin.{n}', f'thigh.{n}', (sd * .13, 0, .47), (sd * .13, 0, .2)), (f'foot.{n}', f'shin.{n}', (sd * .13, 0, .2), (sd * .13, -.2, .1))]
    for sd, n in ((1, 'L'), (-1, 'R')):
        B += [(f'eye.{n}', 'head', (sd * ex, ey, ez), (sd * ex, ey - .075, ez)), (f'lid.{n}', 'head', (sd * ex, ey, ez), (sd * ex, ey - .075, ez)), (f'brow.{n}', 'head', (sd * bx, by, bz - .005), (sd * bx, by - .03, bz - .005))]
    return B
BONES = bones_for(LOOKS['okafor'])
DEFORM = [b[0] for b in BONES if not b[0].startswith(('eye', 'lid', 'brow', 'root'))]

def build_rig(L):
    d = bpy.data.armatures.new('rig'); a = bpy.data.objects.new('rig', d); bpy.context.collection.objects.link(a)
    bpy.context.view_layer.objects.active = a; a.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n, par, h, t in bones_for(L):
        e = d.edit_bones.new(n); e.head = h; e.tail = t
        if par: e.parent = d.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT'); return a

BONE_OF = {'tail1': 'tail1', 'tail2': 'tail2', 'tail3': 'tail3', 'hips': 'hips', 'belly': 'spine', 'chest': 'chest', 'collar': 'neck', 'neck': 'neck', 'head': 'head', 'chin': 'head', 'nose': 'head', 'brow': 'head', 'hairback': 'head', 'mous': 'head'}
for _k in ('ear', 'tuft', 'bob', 'long', 'curl'): BONE_OF.update({_k + 'L': 'head', _k + 'R': 'head'})
BONE_OF.update({'fringe': 'head', 'bun': 'head'})
for _n in 'LR':
    BONE_OF.update({f'shoulder{_n}': f'upper_arm.{_n}', f'uarm{_n}': f'upper_arm.{_n}', f'farm{_n}': f'forearm.{_n}', f'cuff{_n}': f'forearm.{_n}', f'hand{_n}': f'hand.{_n}', f'thumb{_n}': f'hand.{_n}',
                    f'thigh{_n}': f'thigh.{_n}', f'shin{_n}': f'shin.{_n}', f'sock{_n}': f'shin.{_n}', f'boot{_n}': f'foot.{_n}', f'toe{_n}': f'foot.{_n}', f'pouch{_n}': 'hips'})

def skin(body, rig, R, L):
    for n in [b[0] for b in bones_for(L) if not b[0].startswith(('eye', 'lid', 'brow', 'root'))]: body.vertex_groups.new(name=n)
    R = [r for r in R if r[0] in BONE_OF]
    for v in body.data.vertices:
        acc = {}
        for r in R:
            d = max(0.0, region_sdf(r, v.co)); w = math.exp(-(d / .045) ** 2)
            if w > .02: acc[BONE_OF[r[0]]] = acc.get(BONE_OF[r[0]], 0) + w
        tot = sum(acc.values()) or 1; acc = acc or {'hips': 1}
        for n, w in acc.items(): body.vertex_groups[n].add([v.index], w / tot, 'REPLACE')
    body.parent = rig; m = body.modifiers.new('arm', 'ARMATURE'); m.object = rig

def arm_side(name):
    """'L' or 'R' when a region belongs to an arm."""
    return name[-1] if name[:-1] in ('shoulder', 'uarm', 'farm', 'cuff', 'hand', 'thumb') else None

def build_figure(L, rig):
    """The torso and each arm are meshed and weighted apart, so a raised arm leaves the body cleanly instead of dragging a web of suit with it."""
    split = L.get('kind') != 'cat'
    pieces = []
    for side in ((None, 'L', 'R') if split else (None,)):
        body, R = build_body(L, (lambda n, side=side: arm_side(n) == side) if split else None)
        paint(body, R, L); skin(body, rig, R, L); pieces.append(body)
    if len(pieces) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for o in pieces: o.select_set(True)
        bpy.context.view_layer.objects.active = pieces[0]; bpy.ops.object.join()
    return pieces[0]

def part(name, rig, bone, builder, material_gloss=False):
    bm = bmesh.new(); builder(bm); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    if 'Col' in me.color_attributes: me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = list(me.color_attributes.keys()).index('Col')   # the exporter writes the active one
    return rigid(o, rig, bone)

def rigid(o, rig, bone):
    """Everything that is not the body is weighted 100% to one bone, so the page only ever deals with one kind of skinned mesh."""
    vg = o.vertex_groups.new(name=bone); vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('arm', 'ARMATURE'); m.object = rig
    return o

def sphere(bm, c, r, sc=(1, 1, 1), col=(1, 1, 1), cap=None, seg=(24, 14)):
    g = bmesh.ops.create_uvsphere(bm, u_segments=seg[0], v_segments=seg[1], radius=1.0)
    verts = g['verts']; m = Matrix.Translation(c) @ Matrix.Diagonal((r * sc[0], r * sc[1], r * sc[2], 1))
    bmesh.ops.transform(bm, matrix=m, verts=verts)
    cl = bm.loops.layers.color.get('Col'); cl = cl if cl is not None else bm.loops.layers.color.new('Col')
    for f in {f for v in verts for f in v.link_faces}:
        for l in f.loops: l[cl] = (*col, 1)
    return verts

def build_face(L, rig, body):
    out = {}; F = face_of(L); er = F['er']; ex, ey, ez = F['eye']; bx, by, bz = F['brow']
    skin_c, white, iris = hexlin(L['skin']), (.92, .92, .9), hexlin(L['iris'])
    for s, n in ((1, 'L'), (-1, 'R')):
        c = Vector((s * ex, ey, ez))
        def eye(bm, c=c, s=s):
            sphere(bm, c, er, col=white)                                                                          # eyeball
            sphere(bm, c + Vector((0, -er * .76, 0)), F['iris'], (1, .5, 1), iris)                                 # iris
            sphere(bm, c + Vector((0, -er * .97, 0)), F['iris'] * .55, (1, .4, 1), (.01, .01, .012))               # pupil
            sphere(bm, c + Vector((-s * er * .22, -er * 1.03, er * .3)), er * .16, (1, .4, 1), (1, 1, 1))          # shine
        out['eye.' + n] = part('eye_' + n, rig, 'eye.' + n, eye)
        def lid(bm, c=c):
            vs = sphere(bm, c, er * 1.09, col=skin_c)
            bmesh.ops.delete(bm, geom=[v for v in vs if (v.co.z - c.z) < er * .7], context='VERTS')       # a cap on top of the eye: it swings down to close
        out['lid.' + n] = part('lid_' + n, rig, 'lid.' + n, lid)
        def brow(bm, s=s):
            g = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((s * bx, by, bz)) @ Matrix.Rotation(-s * .12, 4, 'Y') @ Matrix.Diagonal((F['bw'], .02 * (1.7 if L.get('kind') == 'chibi' else 1), .018 * (1.9 if L.get('kind') == 'chibi' else 1), 1)), verts=g['verts'])
            cl = bm.loops.layers.color.new('Col')
            for f in bm.faces:
                for l in f.loops: l[cl] = (*hexlin(L['hair']), 1)
        out['brow.' + n] = part('brow_' + n, rig, 'brow.' + n, brow)
    if L.get('kind') != 'chibi' and L.get('style') == 'marcus':                                                     # goggles pushed up on the forehead
        def goggles(bm):
            for s in (1, -1):
                g = bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=1.0)
                bmesh.ops.transform(bm, matrix=Matrix.Translation((s * .105, -.235, 1.835)) @ Matrix.Diagonal((.082, .04, .082, 1)), verts=g['verts'])
                cl = bm.loops.layers.color.new('Col') if 'Col' not in bm.loops.layers.color else bm.loops.layers.color['Col']
                for f in {f for v in g['verts'] for f in v.link_faces}:
                    for l in f.loops: l[cl] = (*hexlin('#2a2f36'), 1) if l.vert.co.y < -.245 else (*hexlin('#6fd0e0'), 1)
            g = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=1.0)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((0, -.2, 1.83)) @ Matrix.Diagonal((.21, .03, .03, 1)), verts=g['verts'])
            cl = bm.loops.layers.color['Col']
            for f in {f for v in g['verts'] for f in v.link_faces}:
                for l in f.loops: l[cl] = (*hexlin('#6b3a1e'), 1)
        out['goggles'] = part('goggles', rig, 'head', goggles)
    if L.get('kind') != 'chibi' and L.get('style') == 'priya':                                                      # headset: an arc over the head and a mic
        def headset(bm):
            cl = bm.loops.layers.color.new('Col')
            for i in range(14):
                a = math.radians(-70 + i * 11); g = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=1.0)
                bmesh.ops.transform(bm, matrix=Matrix.Translation((.285 * math.cos(a * 0) * math.sin(a) * 1.0 + 0, .0, 1.62 + .3 * math.cos(a))) @ Matrix.Diagonal((.025, .03, .025, 1)), verts=g['verts'])
                for f in {f for v in g['verts'] for f in v.link_faces}:
                    for l in f.loops: l[cl] = (*hexlin('#23262c'), 1)
            for p, r in (((.285, 0, 1.58), .06), ((.2, -.18, 1.46), .028), ((.12, -.26, 1.43), .03)):
                g = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0); bmesh.ops.transform(bm, matrix=Matrix.Translation(p) @ Matrix.Diagonal((r, r, r, 1)), verts=g['verts'])
                for f in {f for v in g['verts'] for f in v.link_faces}:
                    for l in f.loops: l[cl] = (*hexlin('#23262c'), 1)
        out['headset'] = part('headset', rig, 'head', headset)
    if L.get('kind') == 'chibi': out.update(chibi_props(L, rig))
    return out

def chibi_props(L, rig):
    """Glasses, a headset, a hair clip: a few flat shapes on the head bone."""
    out = {}; st = L['style']; K = CS
    def ring(bm, cx, cy, cz, r, col, n=40, t=.017):
        for i in range(n):
            ang = 2 * math.pi * i / n; sphere(bm, Vector((cx + r * math.cos(ang), cy, cz + r * math.sin(ang))), t * K, (1, 1, 1), col, seg=(8, 5))
    def dot(bm, c, r, col, sc=(1, 1, 1)):
        sphere(bm, Vector(c) * K, r * K, sc, col, seg=(10, 6))
    if st == 'marcus':
        def glasses(bm):
            dark = hexlin('#3a2a1e')
            for sx in (1, -1): ring(bm, sx * .125 * K, -.335 * K, 1.07 * K, .105 * K, dark)
            ring(bm, 0, -.34 * K, 1.1 * K, .02 * K, dark, n=6, t=.016)
        out['glasses'] = part('glasses', rig, 'head', glasses)
    if st == 'priya':
        def headset(bm):
            dark = hexlin('#23262c')
            for i in range(31):
                a = math.radians(-78 + i * 5.2); dot(bm, (.4 * math.sin(a), .02, 1.1 + .38 * math.cos(a)), .028, dark)
            dot(bm, (.38, 0, 1.0), .07, dark, (.5, 1, 1)); dot(bm, (-.38, 0, 1.0), .07, dark, (.5, 1, 1))
            for p_ in ((.34, -.12, .97), (.27, -.22, .94), (.18, -.29, .9)): dot(bm, p_, .022, dark)
            dot(bm, (.15, -.31, .9), .035, dark)
        out['headset'] = part('headset', rig, 'head', headset)
    def face_y(x, z): return -.32 * K * math.sqrt(max(0.0, 1 - (x / (.34 * K)) ** 2 - ((z - 1.06 * K) / (.31 * K)) ** 2))
    if st in ('jo', 'marcus'):
        def freckles(bm):
            tone = hexlin('#b86f4a' if st == 'jo' else '#c9825c')
            for sd in (1, -1):
                for i, (dx, dz) in enumerate(((.17, .9), (.22, .93), (.19, .965), (.25, .975), (.15, .94), (.24, .9), (.2, .87))):
                    x, z = sd * dx * K, dz * K; sphere(bm, Vector((x, face_y(x, z) - .002, z)), .0075 * K, (1, .4, 1), tone, seg=(6, 4))
        out['freckles'] = part('freckles', rig, 'head', freckles)
    if st in ('jo', 'priya', 'sana'):
        def lashes(bm):
            dark = hexlin('#1a1210')
            for sd in (1, -1):
                for k, (dx, dz) in enumerate(((.2, 1.135), (.225, 1.105), (.238, 1.07))):
                    x, z = sd * dx * K, dz * K; sphere(bm, Vector((x, face_y(x, z) - .012 * K, z)), .014 * K, (1.8, .7, .6), dark, seg=(6, 4))
        out['lashes'] = part('lashes', rig, 'head', lashes)
    if st == 'jo':
        out['clip'] = part('clip', rig, 'head', lambda bm: dot(bm, (.2, -.27, 1.29), .045, hexlin(L['badge']), (1, .5, 1)))
    return out

def build_mouth(L, rig, body):
    """A cartoon mouth: a grid of vertices pressed onto the face, with shape keys. Closed it is a thin dark line."""
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    W, H = 15, 9; cx = 0; cz, hw, hh = face_of(L)['mouth']
    me = bpy.data.meshes.new('mouth'); verts, faces, base = [], [], []
    for j in range(H):
        for i in range(W):
            u = i / (W - 1) * 2 - 1; v = j / (H - 1) * 2 - 1
            x = cx + u * hw; z = cz + v * hh * (1 - abs(u) ** 2.2) * .22 + (u * u * .022 * CS if L.get('kind') == 'chibi' else 0)     # closed: nearly flat; the chibi ones rest in a small smile
            hit = bvh.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
            y = (hit[0].y - .004) if hit[0] else -.25
            verts.append((x, y, z)); base.append((u, v))
    for j in range(H - 1):
        for i in range(W - 1): faces.append((j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i))
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('mouth', me); bpy.context.collection.objects.link(o)
    cl = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(len(verts)): cl.data[i].color = (.2, .04, .045, 1) if L.get('kind') == 'chibi' else (.07, .02, .02, 1)
    for p in me.polygons: p.use_smooth = True
    o.shape_key_add(name='Basis')
    def key(name, fn):
        k = o.shape_key_add(name=name, from_mix=False); k.value = 0
        for i, (u, v) in enumerate(base):
            x, y, z = verts[i]; dx, dz, dy = fn(u, v); k.data[i].co = (x + dx, y + dy, z + dz)
    edge = lambda u: 1 - abs(u) ** 2.2
    key('open', lambda u, v: (0, v * .034 * edge(u) + (-.026 * edge(u) if v < 0 else 0) * .6, 0))
    key('smile', lambda u, v: (u * .006, (abs(u) ** 2 * .03) + (v * .01 * edge(u)), 0))
    key('frown', lambda u, v: (0, -(abs(u) ** 2 * .03), 0))
    key('oh', lambda u, v: (-u * .05, v * .02 * edge(u) + (-.012 if v < 0 else 0) * edge(u), -.004))
    key('wide', lambda u, v: (u * .014, v * .018 * edge(u), 0))
    return rigid(o, rig, 'head')

# ---------------------------------------------------------------- clips
def R3(axis, deg): return Matrix.Rotation(math.radians(deg), 3, axis)

class Poser:
    def __init__(self, rig, k=1.0): self.rig = rig; rig.rotation_mode = 'XYZ'; self.k = k          # k: hip height against a person's, for the clips that move the whole body
    def rot(self, bone, x=0, y=0, z=0):
        """Rotate by (x, y, z) degrees about the character's own axes (X sideways, Y front-back, Z up), in the parent's frame."""
        if bone not in self.rig.pose.bones: return
        pb = self.rig.pose.bones[bone]; rest = pb.bone.matrix_local.to_3x3()
        w = R3('Z', z) @ R3('Y', y) @ R3('X', x); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (rest.inverted() @ w @ rest).to_quaternion()
    def move(self, bone, x=0, y=0, z=0):
        if bone not in self.rig.pose.bones: return
        pb = self.rig.pose.bones[bone]; rest = pb.bone.matrix_local.to_3x3(); pb.location = rest.inverted() @ Vector((x, y, z))
    def stretch(self, bone, k):
        """Cartoon stretch: these have big heads and short arms, so a hand only clears the head if the whole arm grows a little."""
        if bone in self.rig.pose.bones: self.rig.pose.bones[bone].scale = (k, k, k)
    def key(self, frame):
        for pb in self.rig.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=frame); pb.keyframe_insert('location', frame=frame); pb.keyframe_insert('scale', frame=frame)
    def reset(self):
        for pb in self.rig.pose.bones: pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)

def clip(P, name, frames, fn, loop=True):
    act = bpy.data.actions.new(name); P.rig.animation_data_create(); P.rig.animation_data.action = act
    n = frames
    for f in range(n + 1):
        P.reset(); fn(P, (f % n) / n if loop else f / n); P.key(f + 1)
    P.rig.animation_data.action = None; act.use_fake_user = True; return act

def stand(P, t, breathe=1.0):
    s = math.sin(2 * math.pi * t)
    P.rot('chest', x=1.4 * s * breathe); P.rot('spine', x=.8 * s * breathe); P.rot('head', x=-1.2 * s * breathe)
    P.rot('shoulder.L', z=0, y=2.2 * s * breathe); P.rot('shoulder.R', y=-2.2 * s * breathe)
    P.rot('upper_arm.L', y=-7); P.rot('upper_arm.R', y=7); P.rot('forearm.L', x=-8); P.rot('forearm.R', x=-8)

def idle(P, t):
    s = math.sin(2 * math.pi * t); stand(P, t); P.rot('hips', z=1.6 * math.sin(2 * math.pi * t)); P.rot('head', z=4 * math.sin(2 * math.pi * t + 1), x=-1.2 * s)
    P.move('hips', x=.006 * s)

def walk_pose(P, t, carry=False):
    A = 29; ph = 2 * math.pi * t
    for n, off in (('L', 0), ('R', math.pi)):
        sw = math.sin(ph + off); cw = math.cos(ph + off)
        thigh = -A * sw; bend = 7 + 48 * max(0, cw) ** 1.3
        P.rot(f'thigh.{n}', x=thigh); P.rot(f'shin.{n}', x=bend); P.rot(f'foot.{n}', x=-(thigh + bend) * .8 + (6 if cw > 0 else 0))
        if not carry:
            P.rot(f'upper_arm.{n}', x=.95 * A * sw * (1 if n == 'L' else 1) * -1 * -1, y=(-8 if n == 'L' else 8)); P.rot(f'forearm.{n}', x=-(18 + 14 * max(0, -sw)))
    if carry:
        for n in ('L', 'R'): P.rot(f'upper_arm.{n}', x=-48, y=(-14 if n == 'L' else 14)); P.rot(f'forearm.{n}', x=-62, z=(-18 if n == 'L' else 18))
    P.move('hips', z=.028 * math.cos(2 * ph) - .01); P.rot('hips', z=7 * math.sin(ph), y=2.5 * math.sin(ph)); P.rot('spine', z=-6 * math.sin(ph), x=4); P.rot('chest', z=-3 * math.sin(ph))
    P.rot('head', z=3 * math.sin(ph), x=-3); P.move('hips', x=.012 * math.sin(ph))

def talk(P, t):
    idle(P, t); ph = 2 * math.pi * t
    P.rot('upper_arm.L', x=-28 - 14 * math.sin(ph * 2), y=-22); P.rot('forearm.L', x=-70 - 18 * math.sin(ph * 2 + 1), z=-10)
    P.rot('upper_arm.R', x=-14 * (1 + math.sin(ph * 2 + 2)) * .5, y=8); P.rot('head', x=-1 + 3 * math.sin(ph * 2), z=5 * math.sin(ph))

def raised_arm(P, ph):
    """Her left arm up beside the head, hand going side to side."""
    P.stretch('upper_arm.L', 1.38); P.move('upper_arm.L', x=.09, z=.05)
    P.rot('upper_arm.L', y=-112 + 4 * math.sin(ph * 3), x=-22); P.rot('forearm.L', y=-34 + 30 * math.sin(ph * 3), x=-12)
    P.rot('head', y=9, z=-5); P.rot('chest', y=4)

def wave(P, t):
    idle(P, t); raised_arm(P, 2 * math.pi * t)

def point(P, t):
    idle(P, t); P.rot('upper_arm.R', x=-84, y=6); P.rot('forearm.R', x=-6); P.rot('chest', z=-8); P.rot('head', z=-10)
    P.rot('upper_arm.L', y=-9)

def sit(P, t):
    stand(P, t, .8); P.move('root', z=-.405 * P.k, y=.035 * P.k)
    for n in ('L', 'R'): P.rot(f'thigh.{n}', x=-88); P.rot(f'shin.{n}', x=88); P.rot(f'foot.{n}', x=-4)
    P.rot('upper_arm.L', x=-26, y=-5); P.rot('upper_arm.R', x=-26, y=5); P.rot('forearm.L', x=-62); P.rot('forearm.R', x=-62); P.rot('spine', x=4)

def sit_talk(P, t):
    sit(P, t); ph = 2 * math.pi * t
    P.stretch('upper_arm.L', 1.18); P.rot('upper_arm.L', x=-52 - 16 * math.sin(ph * 2), y=-30 - 10 * math.sin(ph)); P.rot('forearm.L', x=-78 - 24 * math.sin(ph * 2 + 1), z=-12)
    P.rot('upper_arm.R', x=-34 - 14 * math.sin(ph * 2 + 2.4), y=14); P.rot('forearm.R', x=-66 - 16 * math.sin(ph * 3))
    P.rot('head', x=-1 + 4 * math.sin(ph * 2), z=6 * math.sin(ph)); P.rot('chest', x=3, z=4 * math.sin(ph))

def sit_type(P, t):
    sit(P, t); ph = 2 * math.pi * t
    for n, off, sd in (('L', 0, 1), ('R', math.pi, -1)):
        tap = math.sin(ph * 7 + off)
        P.stretch(f'upper_arm.{n}', 1.12); P.rot(f'upper_arm.{n}', x=-46 + 3 * tap, y=-sd * 8); P.rot(f'forearm.{n}', x=-52 + 13 * tap, z=-sd * 14)
    P.rot('spine', x=9); P.rot('head', x=7 + 1.5 * math.sin(ph * 2), z=3 * math.sin(ph))

def sit_wave(P, t):
    sit(P, t); raised_arm(P, 2 * math.pi * t)

def drink(P, t):
    """The right hand brings a mug to the mouth, holds it, and lowers it."""
    k = min(1, max(0, min(t, 1 - t) * 4)); k = k * k * (3 - 2 * k)
    mix = lambda down, up: down + (up - down) * k
    P.stretch('upper_arm.R', mix(1, 1.15)); P.rot('upper_arm.R', x=mix(-26, -80), y=mix(5, 48), z=36 * k); P.rot('forearm.R', x=mix(-62, -34.5), z=-39 * k); P.rot('head', x=-9 * k)

def sit_sip(P, t):
    sit(P, t); drink(P, t)

def sip(P, t):
    idle(P, t); drink(P, t)

def sit_startle(P, t):
    k = math.sin(math.pi * min(1, t * 2.4)) * (1 - t) ** .4
    sit(P, 0); P.rot('spine', x=4 - 15 * k); P.rot('chest', x=-9 * k); P.rot('head', x=12 * k)
    for n, sd in (('L', 1), ('R', -1)):
        P.stretch(f'upper_arm.{n}', 1 + .25 * k); P.rot(f'upper_arm.{n}', x=-26 - 40 * k, y=-sd * (5 + 72 * k)); P.rot(f'forearm.{n}', x=-62 + 20 * k)

def loaf(P, t):
    """Biscuit lying down: paws out in front, back legs folded under, tail round her side. Only the cat is exported with a use for it."""
    s = math.sin(2 * math.pi * t)
    P.move('root', z=-.18); P.rot('spine', x=.9 * s); P.rot('chest', x=1.4 * s); P.rot('head', x=-6 - 1.2 * s)
    for n, sd in (('L', 1), ('R', -1)):
        P.rot(f'upper_arm.{n}', x=-55); P.rot(f'forearm.{n}', x=-35)
        P.rot(f'thigh.{n}', x=-76, y=-sd * 14); P.rot(f'shin.{n}', x=76); P.rot(f'foot.{n}', x=-8)
    P.rot('tail1', x=-42, z=28); P.rot('tail2', x=-46, z=62); P.rot('tail3', x=-28, z=66)

def startle(P, t):
    k = math.sin(math.pi * min(1, t * 3)) * (1 - t) ** .5
    stand(P, 0, 0); P.rot('spine', x=-10 * k); P.rot('chest', x=-8 * k); P.rot('head', x=10 * k); P.move('hips', z=.03 * k, y=.04 * k)
    P.rot('upper_arm.L', y=-50 * k); P.rot('upper_arm.R', y=50 * k); P.rot('forearm.L', x=-40 * k); P.rot('forearm.R', x=-40 * k)

CLIPS = [('idle', 48, idle, True), ('walk', 24, walk_pose, True), ('carry_walk', 24, lambda P, t: walk_pose(P, t, True), True), ('talk', 48, talk, True),
         ('wave', 36, wave, True), ('point', 48, point, True), ('sit', 48, sit, True), ('loaf', 96, loaf, True),
         ('sit_talk', 72, sit_talk, True), ('sit_type', 48, sit_type, True), ('sit_wave', 36, sit_wave, True), ('sit_sip', 60, sit_sip, True), ('sip', 60, sip, True), ('sit_startle', 24, sit_startle, False), ('startle', 18, startle, False)]

# ---------------------------------------------------------------- HAB: a robot is a few rigid parts on the same kind of skeleton
def rbox(bm, c, size, col, r=.04):
    g = bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*size, 1)), verts=g['verts'])
    edges = list({e for v in g['verts'] for e in v.link_edges}); bmesh.ops.bevel(bm, geom=edges, offset=r, segments=3, affect='EDGES')
    cl = bm.loops.layers.color.get('Col'); cl = cl if cl is not None else bm.loops.layers.color.new('Col')
    for f in bm.faces:
        for l in f.loops:
            if (l.vert.co - Vector(c)).length < max(size) * 1.2 and l[cl][3] != 1: l[cl] = (*col, 1)
def rcyl(bm, c, r, h, col):
    g = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=r, radius2=r, depth=h, matrix=Matrix.Translation(c)); cl = bm.loops.layers.color.get('Col'); cl = cl if cl is not None else bm.loops.layers.color.new('Col')
    for f in {f for v in g['verts'] for f in v.link_faces}:
        for l in f.loops: l[cl] = (*col, 1)

def build_hab(L, rig):
    body, trim, dark, cyan = hexlin(L['suit']), hexlin(L['trim']), hexlin('#16202b'), hexlin('#7fe3ff')
    def base(bm): rcyl(bm, (0, 0, .035), .3, .07, body); rcyl(bm, (0, 0, .3), .045, .55, trim)
    def torso(bm): rbox(bm, (0, 0, .8), (.46, .36, .38), body, .07); rbox(bm, (0, -.185, .8), (.2, .02, .14), dark, .01)
    def head(bm):
        rbox(bm, (0, 0, 1.26), (.62, .44, .46), body, .09)
        rbox(bm, (0, -.226, 1.26), (.5, .02, .34), dark, .03)
    def scr(bm):
        me = bm.verts.new((-.25, -.238, 1.09)); a = bm.verts.new((.25, -.238, 1.09)); b = bm.verts.new((.25, -.238, 1.43)); c = bm.verts.new((-.25, -.238, 1.43)); f = bm.faces.new((me, a, b, c))
        uv = bm.loops.layers.uv.new('UVMap')
        for l, u in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = u
        cl = bm.loops.layers.color.new('Col')
        for l in f.loops: l[cl] = (1, 1, 1, 1)
    def ant(bm):
        rcyl(bm, (.12, 0, 1.6), .012, .3, trim); sphere(bm, (.12, 0, 1.77), .05, col=hexlin('#ffd23a'))
    out = {'base': part('base', rig, 'hips', base), 'torso': part('torso', rig, 'chest', torso), 'head': part('head', rig, 'head', head), 'screen': part('screen', rig, 'head', scr), 'antenna': part('antenna', rig, 'antenna', ant)}
    for sd, n in ((1, 'L'), (-1, 'R')):
        def up(bm, sd=sd): rcyl(bm, (sd * .29, -.01, .75), .028, .28, trim)
        def lo(bm, sd=sd): rcyl(bm, (sd * .35, -.04, .58), .026, .24, trim)
        def hand(bm, sd=sd): sphere(bm, (sd * .36, -.065, .45), .06, col=hexlin(L['glove']))
        out['arm_' + n] = part('arm_' + n, rig, f'upper_arm.{n}', up); out['fore_' + n] = part('fore_' + n, rig, f'forearm.{n}', lo); out['hand_' + n] = part('hand_' + n, rig, f'hand.{n}', hand)
    return out

# ---------------------------------------------------------------- run
def material(name, rough, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat
    vc = m.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; m.node_tree.links.new(vc.outputs['Color'], p.inputs['Base Color']); return m

def export(path, rig, objs):
    for o in bpy.data.objects: o.select_set(False)
    for o in [rig, *objs]: o.select_set(True)
    ad = rig.animation_data_create()
    for act in bpy.data.actions:
        tr = ad.nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, 1, act)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                              export_morph=True, export_skins=True, export_vertex_color='ACTIVE', export_apply=False, export_yup=True, export_optimize_animation_size=True)

def preview(P, rig, outdir, who):
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'VERTEX'
    sc.render.resolution_x, sc.render.resolution_y = 360, 480; sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (.35, .36, .4)
    cam = bpy.data.cameras.new('c'); cam.lens = 70; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    os.makedirs(outdir, exist_ok=True)
    shots = [('idle', 1, (0, -7.2, 1.0), 'front'), ('idle', 1, (7.2, 0, 1.0), 'side'), ('walk', 6, (7.2, 0, 1.0), 'walk6'), ('walk', 18, (7.2, 0, 1.0), 'walk18'), ('wave', 9, (0, -7.2, 1.0), 'wave'), ('sit', 1, (7.2, 0, .9), 'sit'), ('idle', 1, (0, -1.9, 1.55), 'face')]
    if LOOKS[who].get('kind') == 'cat': shots = [('loaf', 1, (7.2, 0, .5), 'loaf-side'), ('loaf', 1, (0, -7.2, .9), 'loaf-front'), ('loaf', 1, (5, -5, 3.0), 'loaf-top')]
    if '--portrait' in sys.argv: sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; shots = [('idle', 1, (0, -6.2, .95), 'front')]
    if '--gestures' in sys.argv: shots = [(c, f, (0, -7.2, 1.0), c) for c, f in (('wave', 9), ('sit_wave', 9), ('sit_talk', 12), ('sit_type', 12), ('sit_sip', 30), ('sit_startle', 7))]
    if '--sip' in sys.argv: shots = [('sit_sip', f, v, f'sip{i}') for i, (f, v) in enumerate(((1, (0, -7.2, 1.0)), (10, (0, -7.2, 1.0)), (30, (0, -7.2, 1.0)), (30, (-5, -5.2, 1.0)), (30, (-7.2, 0, 1.0)), (30, (5, -5.2, 1.0))))]
    for clipn, fr, pos, tag in shots:
        rig.animation_data.action = bpy.data.actions[clipn]; sc.frame_set(fr)
        co.location = pos; tgt = Vector((0, 0, pos[2] if tag != 'face' else face_of(LOOKS[who])['eye'][2])); co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
        if tag == 'face': cam.lens = 110; co.location = (0, -1.9, face_of(LOOKS[who])['eye'][2]) ; co.rotation_euler = (Vector((0, 0, face_of(LOOKS[who])['eye'][2])) - co.location).to_track_quat('-Z', 'Y').to_euler()
        else: cam.lens = 70
        sc.render.filepath = os.path.join(outdir, f'{who}-{tag}.png'); bpy.ops.render.render(write_still=True)

def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    who = args[0] if args else 'okafor'; out = os.path.join(HERE, '..', 'img', 'crew3'); prev = None
    if '--out' in args: out = args[args.index('--out') + 1]
    if '--preview' in args: prev = args[args.index('--preview') + 1]
    bpy.ops.wm.read_factory_settings(use_empty=True); L = LOOKS[who]
    if '--tall' not in args and L.get('kind') is None: L = dict(L, kind='chibi'); LOOKS[who] = L
    if L.get('kind') == 'robot':
        rig = build_rig(L); parts = build_hab(L, rig); body = mouth = None; face = {}
        for o in parts.values(): o.data.materials.append(material('screen', .1, .0) if o.name == 'screen' else material('clay_' + o.name, .45, .3))
        objs = list(parts.values())
    else:
        rig = build_rig(L); body = build_figure(L, rig)
        body.data.materials.append(material('clay', .5, .25))
        face = build_face(L, rig, body); mouth = build_mouth(L, rig, body)
        for o in list(face.values()) + [mouth]: o.data.materials.append(material('gloss' + o.name, .22, .5) if o.name.startswith(('eye', 'mouth')) else material('clay2' + o.name, .5, .25))
        objs = [body, mouth, *face.values()]
    bpy.context.scene.render.fps = 24; bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='POSE')
    P = Poser(rig, bones_for(L)[1][2][2] / .84); [clip(P, n, f, fn, lp) for n, f, fn, lp in CLIPS]; bpy.ops.object.mode_set(mode='OBJECT')
    if body: print('body tris', len(body.data.polygons), 'verts', len(body.data.vertices), flush=True)
    if prev: preview(P, rig, prev, who)
    if '--no-export' not in args:
        os.makedirs(out, exist_ok=True); export(os.path.join(out, f'{who}.glb'), rig, objs)
        print('DONE', who, os.path.getsize(os.path.join(out, f'{who}.glb')), 'bytes', flush=True)

main()
