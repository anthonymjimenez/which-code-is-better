# Hand-built landmarks and roadside sights for the world map: every one has panel seams, struts, lights, cables, wear.
import math, random
import bpy
import scenes as s
import station as st
from scenes import box, cyl, ball, ring, cone, tube, mat, steel, dark, white, paint, chrome, rubber

K = 3.6
L = lambda px: st.L(px) * K
def glass_m(): return mat('#8fe3ee', .08, glass=.55, coat=1)
def glow(c, e=8): return mat(c, .3, emit=e)
def rock_m(a='#9a4222'): return mat(a, .95, noise=.9)
STRATA = ['#8a3b1e', '#a0481f', '#7a3519', '#b05a2a', '#93431f']

def crag(x, y, w, h, seed, base=0.0, col=None):
    """A layered rock mass: slabs of alternating colour, each a little smaller and turned, like cliff strata."""
    r = random.Random(seed); n = max(3, int(h / .35))
    for i in range(n):
        k = 1 - i / (n + 1) * .6
        box(x + r.uniform(-.1, .1) * w, y + r.uniform(-.1, .1) * w, base + (i + .5) * h / n, w * k, w * k * r.uniform(.7, 1), h / n * 1.05,
            rock_m(col or STRATA[(i + seed) % 5]), r=min(.18, h / n * .4), rot=(r.uniform(-.05, .05), r.uniform(-.05, .05), r.uniform(0, 3)))

def pad(x, y, rr, c='#b4582c'): ball(x, y, 0, rr, mat(c, .95, noise=.9), sz=.06)
def led(x, y, z, c='#ff3b2f', rr=.045): ball(x, y, z, rr, glow(c, 14))
def stones(x, y, rad, n, seed, sz=(.05, .16)):
    r = random.Random(seed)
    for i in range(n):
        a, d = r.random() * 6.28, r.random() * rad; q = r.uniform(*sz)
        box(x + math.cos(a) * d, y + math.sin(a) * d, q * .3, q * 1.4, q, q * .8, rock_m(STRATA[i % 5]), r=q * .3, rot=(0, 0, r.random() * 6))
def strut(a, b, r=.025, m=None): tube([a, b], r, m or steel())

# ---------------------------------------------------------------- the fifteen places
def lander(p):
    foil = mat('#d4a62a', .22, .9, noise=.1); wh = white(); blue = mat('#27408b', .25, .7)
    pad(p.x, p.y, L(48))
    for i in range(4):
        a = i * math.pi / 2 + .6; c, sn = math.cos(a), math.sin(a)
        strut((p.x + c * L(40), p.y + sn * L(40), .05), (p.x + c * L(10), p.y + sn * L(10), L(34)), .045)
        strut((p.x + c * L(30), p.y + sn * L(30), .05), (p.x + c * L(18), p.y + sn * L(18), L(24)), .02)
        cyl(p.x + c * L(40), p.y + sn * L(40), .03, L(6), .06, steel(), r=.02)
    cyl(p.x, p.y, L(38), L(22), L(24), foil, r=.05)
    for z in (30, 46): ring(p.x, p.y, L(z), L(22.5), .018, steel(), rot=(0, 0, 0))
    for k in range(8): box(p.x + math.cos(k * .785) * L(22.4), p.y + math.sin(k * .785) * L(22.4), L(38), .02, L(9), L(22), mat('#b8891f', .3, .9), r=0, rot=(0, 0, k * .785))
    cone(p.x, p.y, L(54), L(22), L(10), L(10), wh); cyl(p.x, p.y, L(62), L(8), L(5), wh)
    for k in range(3): cone(p.x + math.cos(k * 2.1) * L(14), p.y + math.sin(k * 2.1) * L(14), L(28), L(4), L(2.2), L(5), dark())
    # dish on a mast and two folded-out solar wings
    strut((p.x, p.y, L(62)), (p.x + L(10), p.y + L(6), L(78)), .03); ball(p.x + L(12), p.y + L(6), L(82), L(16), white(), sz=.25, rot=(0, .6, 0))
    strut((p.x - L(16), p.y, L(64)), (p.x - L(16), p.y, L(84)), .012); led(p.x - L(16), p.y, L(85))
    for sx in (-1, 1):
        strut((p.x + sx * L(22), p.y, L(36)), (p.x + sx * L(36), p.y, L(36)), .035)
        for j in range(3):
            xx = p.x + sx * (L(44) + j * L(24)); box(xx, p.y, L(36), L(22.5), L(40), L(1.5), blue, r=.01)
            for g in (-1, 0, 1): box(xx, p.y + g * L(12), L(36.9), L(22), .012, .015, steel(), r=0)
            box(xx, p.y, L(36.9), .012, L(40), .015, steel(), r=0)
    ball(p.x + L(30), p.y - L(24), L(2), L(9), mat('#cfd0d2', .4), sz=.6)      # a flung footpad cover
    stones(p.x, p.y, L(80), 22, 3)

def tiny_ship(p):
    hull = white(); red = paint('#d8402a')
    pad(p.x, p.y, L(36), '#7a3a22')
    tilt = (math.radians(68), 0, .5)
    cone(p.x, p.y, L(26), L(16), L(5), L(70), hull, rot=tilt)
    for k in range(6): ring(p.x - math.sin(.5) * L(-8 + k * 7) * .1, p.y, L(20 + k * 6), L(12 - k * .9), .012, steel(), rot=tilt)
    ball(p.x - L(8), p.y + L(19), L(34), L(7), glass_m(), sx=.8); ring(p.x - L(8), p.y + L(18.5), L(34), L(7.2), .02, chrome(), rot=tilt)
    for a in (0, 2.1, 4.2):
        c, sn = math.cos(a + .5), math.sin(a + .5)
        box(p.x + c * L(14), p.y + sn * L(14), L(14), .03, L(14), L(18), red, r=.01, rot=(0, 0, a)); led(p.x + c * L(18), p.y + sn * L(18), L(8), '#ffe9a8', .03)
    cone(p.x + L(4), p.y - L(12), L(8), L(8), L(3), L(14), steel(), rot=tilt)      # engine bell
    ball(p.x + L(2), p.y - L(14), L(5), L(14), glow('#ff9a4a', 3), sz=.2)
    for i in range(5): ball(p.x + L(32 + i * 9), p.y - L(8) + (i % 2) * L(8), .01, L(9 - i), mat('#8a4fd6', .6, emit=.5), sz=.08)
    ball(p.x + L(46), p.y + L(6), L(6), .07, glow('#b57aff', 5), sz=.8)       # a purple glow still on the ground
    stones(p.x, p.y, L(60), 14, 5)

def song_rock(p):
    for i, (dx, dy, w, h) in enumerate(((0, 0, 70, 3.2), (24, 14, 44, 2.0), (-30, 10, 36, 1.5), (-8, -26, 28, 1.1))):
        crag(p.x + L(dx), p.y + L(dy), L(w), h * .9, 20 + i)
    # a ring of fine glowing resonance lines on the ground
    for k in range(3): ring(p.x, p.y, .012, L(60 + k * 18), .01, glow('#7ad0ff', 2.5 - k * .6), rot=(0, 0, 0)).scale = (1, 1, .5)
    for k in range(5): tube([(p.x - L(8) + k * L(4), p.y - L(4), L(70) + k * .12), (p.x - L(4) + k * L(4), p.y - L(4), L(86) + k * .1)], .006, glow('#aee4ff', 6))
    stones(p.x, p.y, L(90), 18, 8)

def turbines(p):
    wh = white(); r = random.Random(5)
    for i, (dx, dy) in enumerate(((-90, 20), (0, -30), (90, 25))):
        x, y = p.x + L(dx), p.y + L(dy); hub = L(110); pad(x, y, L(14), '#6b3a24')
        cyl(x, y, .08, L(9), .16, steel(), r=.03)
        cone(x, y, hub / 2, L(6), L(3.2), hub, wh)
        for z in (.3, .5, .7): ring(x, y, hub * z, L(6 - z * 3.5), .01, steel(), rot=(0, 0, 0))
        box(x, y - L(7), hub + L(2), L(8), L(18), L(7), wh, r=.05); ball(x, y - L(17), hub + L(2), L(4.5), wh, sy=1.2)
        led(x, y, hub + L(7), '#ff3b2f', .035)
        for k in range(3):
            a = k * 2.094 + i * .7 + r.random(); tip = L(54)
            tube([(x, y - L(17), hub + L(2)), (x + math.sin(a) * tip * .5, y - L(21), hub + L(2) + math.cos(a) * tip * .5), (x + math.sin(a) * tip, y - L(22), hub + L(2) + math.cos(a) * tip)], .045, wh)
            ball(x + math.sin(a) * tip, y - L(22), hub + L(2) + math.cos(a) * tip, .05, paint('#d8402a'))
    tube([(p.x - L(90), p.y + L(30), .03), (p.x, p.y - L(20), .03), (p.x + L(90), p.y + L(35), .03)], .015, dark())
    box(p.x, p.y + L(46), L(8), L(22), L(14), L(16), wh, r=.04); led(p.x + L(8), p.y + L(37), L(11), '#46ff8a', .03)

def lake(p):
    cyl(p.x, p.y, .01, L(132), .02, mat('#e9e2d6', .85, noise=.3), r=0)
    cyl(p.x, p.y, .03, L(120), .03, mat('#cfeeff', .05, coat=1, noise=.05, glass=.25), r=0)
    ring(p.x, p.y, .03, L(124), L(5), mat('#f1ece2', .8, noise=.2), rot=(0, 0, 0))
    r = random.Random(2)
    for i in range(34):
        a = r.random() * 6.28; d = r.random() * L(110); l = L(r.uniform(10, 34)); b = r.random() * 6.28
        tube([(p.x + math.cos(a) * d, p.y + math.sin(a) * d, .05), (p.x + math.cos(a) * d + math.cos(b) * l, p.y + math.sin(a) * d + math.sin(b) * l, .05)], .004, mat('#ffffff', .1, emit=.8))
    for i in range(7):
        a = i * .9; d = L(124); sh = ball(p.x + math.cos(a) * d, p.y + math.sin(a) * d, L(4), L(7 + i % 3 * 2), mat('#f6fbff', .15, glass=.3, coat=1), sz=1.4)
    # a sampling jetty
    for k in range(4): box(p.x - L(70) + k * L(14), p.y + L(124), L(5), L(11), L(30), L(1.2), mat('#8a6a40', .7, noise=.4), r=.01)
    for k in range(5): cyl(p.x - L(76) + k * L(13), p.y + L(112), L(3), L(1), L(6), steel())

def arch(p):
    for dx in (-1, 1): crag(p.x + dx * L(48), p.y, L(40), 2.9, 40 + dx)
    for k in range(6): box(p.x - L(50) + k * L(20), p.y, L(78) + (k % 2) * .02, L(28), L(32 - abs(k - 2.5) * 3), L(12), rock_m(STRATA[k % 5]), r=.3, rot=(0, 0, .1 * (k % 3)))
    box(p.x, p.y, L(92), L(130), L(30), L(10), rock_m('#b05a2a'), r=.25)
    stones(p.x, p.y, L(80), 24, 41, (.05, .22)); ball(p.x, p.y + L(40), .02, L(26), mat('#c9763a', .95, noise=.9), sz=.05)

def cave(p):
    for i, (dx, dy, w, h) in enumerate(((0, 0, 130, 3), (-60, 14, 70, 2.1), (62, 10, 64, 1.8))):
        crag(p.x + L(dx), p.y + L(dy), L(w), h, 60 + i, col='#7a3519' if i % 2 else None)
    ball(p.x, p.y - L(42), L(16), L(24), dark(), sx=1.2, sz=.9)
    ring(p.x, p.y - L(44), L(16), L(26), L(5), rock_m('#5a2812'), rot=(math.pi / 2, 0, 0))
    ice = mat('#bfeaff', .06, glass=.55, coat=1)
    r = random.Random(9)
    for i in range(14):
        a = -2.6 + i * .27; d = L(34 + r.random() * 14)
        cone(p.x + math.cos(a) * d * .9, p.y - L(44) + math.sin(a) * d * .35 + L(6), L(10 + r.random() * 4), L(4 + r.random() * 2), .01, L(18 + r.random() * 30), ice, rot=(r.uniform(-.2, .2), r.uniform(-.2, .2), 0))
    ball(p.x, p.y - L(46), L(10), L(12), glow('#7ad0ff', 3), sz=.5, sx=1.4)
    for k in range(3): led(p.x - L(30) + k * L(30), p.y - L(52), L(40), '#ffd98a', .03)
    stones(p.x, p.y - L(20), L(100), 18, 61)

def rover_zero(p):
    body = mat('#d9d2c4', .5, noise=.15); ox = .5
    pad(p.x, p.y, L(40), '#a4522a')
    box(p.x, p.y, L(24), L(46), L(26), L(15), body, r=.07, rot=(0, 0, ox))
    box(p.x, p.y, L(33), L(30), L(20), L(4), mat('#27408b', .3, .6), r=.02, rot=(0, 0, ox))
    cyl(p.x, p.y, L(40), L(2.5), L(18), steel()); ball(p.x, p.y, L(51), L(7), dark(), sz=.7); ball(p.x - L(2), p.y - L(5), L(52), L(2.6), glass_m())
    for dx in (-1, 1):
        for dy in (-1, 1):
            wx_, wy_ = p.x + dx * L(18), p.y + dy * L(14)
            cyl(wx_, wy_, L(10), L(10), L(8), rubber(), rot=(math.pi / 2, 0, ox)); cyl(wx_, wy_, L(10), L(5.5), L(9), steel(), rot=(math.pi / 2, 0, ox), r=.01)
    strut((p.x + L(10), p.y, L(28)), (p.x + L(16), p.y - L(4), L(44)), .012); led(p.x + L(16), p.y - L(4), L(45), '#ffe9a8', .04)
    for i in range(10): ball(p.x - L(30) - i * L(12), p.y + L(14 + i * 2) , .01, L(5), mat('#a4522a', .95, noise=.9), sz=.05)   # old tracks fading away
    cyl(p.x + L(26), p.y + L(30), L(4), L(2), L(8), mat('#e8963a', .5))
    stones(p.x, p.y, L(70), 12, 70)

def lighthouse(p):
    wh = white(); red = paint('#d8402a')
    cyl(p.x, p.y, .05, L(24), .1, mat('#8b8480', .7, noise=.4), r=.03)
    cone(p.x, p.y, L(46), L(17), L(10), L(86), wh)
    for z in (28, 60): ring(p.x, p.y, L(z), L(14.2 - z / 20), L(4.4), red, rot=(0, 0, 0))
    for z in (16, 40, 52): box(p.x, p.y - L(12.5 - z / 13), L(z), L(3), L(1.5), L(6), dark(), r=.01)
    ring(p.x, p.y, L(92), L(11), L(1.6), steel(), rot=(0, 0, 0))
    for k in range(10): cyl(p.x + math.cos(k * .628) * L(10.5), p.y + math.sin(k * .628) * L(10.5), L(97), L(.9), L(8), steel(), r=0)
    cyl(p.x, p.y, L(100), L(8.5), L(10), glass_m()); ball(p.x, p.y, L(100), L(5), glow('#fff2b0', 26))
    cone(p.x, p.y, L(110), L(11), .01, L(11), red); ball(p.x, p.y, L(117), .04, steel())
    for k in range(2): cone(p.x + (k * 2 - 1) * L(40), p.y + L(8), L(5), L(20), .01, L(6), mat('#fff2b0', .4, emit=1.2), rot=(0, math.pi / 2, 0))   # a beam on the sand
    stones(p.x, p.y, L(50), 10, 80)

def dig(p):
    soil = mat('#2a1008', .95, noise=.4)
    box(p.x, p.y, -.01, L(116), L(66), L(6), soil, r=0)
    for row in range(5): box(p.x, p.y - L(24) + row * L(12), .01, L(110) - row * L(4), .02, .018, mat('#6a3a1c', .9), r=0)
    for dx in range(-2, 3): tube([(p.x + L(dx * 22), p.y - L(32), .04), (p.x + L(dx * 22), p.y + L(32), .04)], .012, mat('#efe6d0', .6))
    for dy in range(-2, 3): tube([(p.x - L(56), p.y + L(dy * 14), .04), (p.x + L(56), p.y + L(dy * 14), .04)], .012, mat('#efe6d0', .6))
    for dx in (-60, 60):
        for dy in (-36, 36): cyl(p.x + L(dx), p.y + L(dy), L(9), L(1.5), L(18), mat('#d8402a', .5))
    cone(p.x + L(78), p.y - L(22), L(26), L(26), .01, L(52), white())
    for k in range(3): cyl(p.x + L(78), p.y - L(22), L(10 + k * 10), L(26) + .01 * k, .03, steel(), r=0)
    box(p.x + L(78), p.y - L(22) + L(24), L(4), L(8), .03, L(8), dark(), r=.01)
    box(p.x - L(30), p.y + L(46), L(8), L(30), L(14), L(1.2), mat('#cfc4b0', .6), r=.01)       # a sorting table
    for k in range(4): box(p.x - L(40) + k * L(9), p.y + L(46), L(10), L(5), L(5), L(2), mat('#ecdcc0', .7), r=.01)
    ball(p.x + L(30), p.y + L(30), L(5), L(7), mat('#cfc4b0', .5, noise=.4), sz=.5)
    stones(p.x, p.y, L(100), 14, 90)

def dish(p):
    wh = white(); steel_ = steel()
    pad(p.x, p.y, L(40)); cyl(p.x, p.y, .05, L(24), .1, mat('#8b8480', .7, noise=.4), r=.03)
    cyl(p.x, p.y, L(14), L(6), L(26), steel_)
    box(p.x, p.y, L(30), L(26), L(20), L(12), wh, r=.05)
    ball(p.x, p.y + L(8), L(54), L(50), wh, sz=.18, rot=(math.radians(-72), 0, 0))
    ring(p.x, p.y + L(8) - L(2), L(54) + L(2), L(50), L(1.8), steel_, rot=(math.radians(-72), 0, 0))
    for k in range(12): tube([(p.x + math.cos(k * .524) * L(48), p.y + L(14), L(54) + math.sin(k * .524) * L(48) * .3), (p.x, p.y + L(12), L(54))], .004, steel_) if False else None
    for k in range(10): tube([(p.x + math.cos(k * .628) * L(14), p.y + L(18), L(54) + math.sin(k * .628) * L(14)), (p.x + math.cos(k * .628) * L(48), p.y + L(10), L(54) + math.sin(k * .628) * L(48))], .006, mat('#cfd0d2', .5, .5))
    strut((p.x, p.y + L(12), L(54)), (p.x, p.y + L(40), L(26)), .02); strut((p.x - L(8), p.y + L(12), L(56)), (p.x, p.y + L(40), L(26)), .014); strut((p.x + L(8), p.y + L(12), L(56)), (p.x, p.y + L(40), L(26)), .014)
    ball(p.x, p.y + L(40), L(26), L(5), dark(), sz=.8); led(p.x, p.y + L(44), L(26), '#ff3b2f', .05)
    tube([(p.x + L(10), p.y - L(10), .05), (p.x + L(30), p.y - L(40), .03), (p.x + L(60), p.y - L(54), .03)], .018, dark())
    box(p.x + L(64), p.y - L(54), L(6), L(16), L(12), L(12), wh, r=.03); led(p.x + L(64), p.y - L(61), L(8), '#46ff8a', .03)
    stones(p.x, p.y, L(70), 12, 100)

def slab(p):
    pad(p.x, p.y, L(34), '#6a2c17')
    box(p.x, p.y, L(72), L(34), L(10), L(144), mat('#050507', .04, coat=1), r=.012)
    box(p.x, p.y - L(6), L(72), L(36), L(2), L(146), mat('#101018', .05, .9), r=0)
    ball(p.x, p.y - L(9), L(72), .03, glow('#ffd98a', 4), sz=.6)
    for a in range(9): ball(p.x + math.cos(a * 1.3) * L(46 + a * 3), p.y + math.sin(a * 1.3) * L(46 + a * 3), L(5), L(8), mat('#6a2c17', .9, noise=.9), sz=.6)
    ring(p.x, p.y, .015, L(44), .012, glow('#ffd98a', 1.5), rot=(0, 0, 0))

def green(p):
    r = random.Random(7); soil = mat('#6f7f3f', .95, noise=.8)
    ball(p.x, p.y, .004, L(82), soil, sz=.025)
    cols = ['#5db86a', '#4aa85c', '#7ccf7a', '#3d9a54']
    for i in range(60):
        a, d = r.random() * 6.28, (r.random() ** .6) * L(72); q = L(r.uniform(4, 12)); x_, y_ = p.x + math.cos(a) * d, p.y + math.sin(a) * d
        ball(x_, y_, q * .8, q, mat(cols[i % 4], .55, noise=.4), sz=.8)
        for k in range(r.randint(3, 6)):
            b = r.random() * 6.28; ball(x_ + math.cos(b) * q * .8, y_ + math.sin(b) * q * .8, q * .5, q * .45, mat(cols[(i + k) % 4], .55, noise=.4), sz=.6)
    for i in range(5): ball(p.x + L(r.uniform(-50, 50)), p.y + L(r.uniform(-50, 50)), L(10), .035, glow('#ffd1f2', 5))
    ring(p.x, p.y, .01, L(84), .018, mat('#e9e2d6', .8), rot=(0, 0, 0))
    for k in range(4): cyl(p.x + math.cos(k * 1.57 + .7) * L(86), p.y + math.sin(k * 1.57 + .7) * L(86), L(5), L(1.2), L(10), steel())

def observatory(p):
    st_ = mat('#d8d0c4', .6, noise=.3); broken = [0, 1, 3, 4, 5]
    ring(p.x, p.y, .04, L(58), L(3), st_, rot=(0, 0, 0))
    for i in range(6):
        a = i * 1.05; h = 52 - (i % 3) * 16; box(p.x + math.cos(a) * L(56), p.y + math.sin(a) * L(56), L(h / 2), L(10), L(10), L(h), st_, r=.04, rot=(0, 0, a))
        for z in range(2, h // 10): ring(p.x + math.cos(a) * L(56), p.y + math.sin(a) * L(56), L(z * 10), L(5.4), .008, steel(), rot=(0, 0, 0)) if False else None
    cyl(p.x, p.y, L(6), L(46), L(12), st_, r=.04)
    for k in range(9): ring(p.x, p.y, L(12), L(44), L(1.6), steel(), rot=(math.pi / 2, 0, k * .35)) if False else None
    ball(p.x, p.y, L(12), L(46), glass_m(), sz=.55, rot=(0, 0, 0))
    for k in range(7):
        ring(p.x, p.y, L(12), L(46), L(1.6), steel(), rot=(math.pi / 2, 0, k * .45))
    box(p.x + L(2), p.y - L(24), L(34), L(10), L(30), L(5), dark(), r=.02, rot=(.6, 0, 0))          # the open slit
    tube([(p.x + L(16), p.y - L(22), L(46)), (p.x + L(36), p.y - L(40), L(60)), (p.x + L(60), p.y - L(54), L(66))], .03, steel())     # the telescope, thrown clear
    cyl(p.x + L(60), p.y - L(54), L(66), L(4), L(14), steel(), rot=(.9, 0, 0))
    for k in range(6): box(p.x + L(-30 + k * 12), p.y + L(70), L(2), L(8), L(5), L(3), st_, r=.03, rot=(0, 0, k))
    stones(p.x, p.y, L(80), 16, 110)

def shelter(p):
    sh = paint('#e8dccb'); band = paint('#d8402a')
    pad(p.x, p.y, L(62))
    ball(p.x, p.y, 0, L(54), sh, sz=.62)
    for k in range(9): ring(p.x, p.y, 0, L(54), .018, steel(), rot=(math.pi / 2, 0, k * .35))
    ring(p.x, p.y, L(1), L(54), .03, steel(), rot=(0, 0, 0))
    box(p.x, p.y - L(50), L(11), L(22), L(16), L(22), sh, r=.05); box(p.x, p.y - L(58.5), L(10), L(14), .02, L(16), dark(), r=.01)
    ring(p.x, p.y - L(58), L(10), L(11), .02, band, rot=(math.pi / 2, 0, 0))
    ball(p.x + L(30), p.y + L(40), L(40), .05, glow('#ffd98a', 8)); cyl(p.x + L(30), p.y + L(40), L(20), L(1.4), L(40), steel())
    cyl(p.x - L(44), p.y + L(6), L(32), L(2.5), L(64), steel()); tube([(p.x - L(44), p.y + L(6), L(60)), (p.x - L(30), p.y + L(6), L(60))], .02, steel()); ball(p.x - L(28), p.y + L(6), L(58), L(5), steel(), sz=.6)
    for k in range(3): box(p.x + L(40) + k * L(7), p.y - L(24), L(6), L(6), L(6), L(8), mat('#b07a3a', .7), r=.02)
    stones(p.x, p.y, L(80), 14, 120)

POIS_FULL = {}

# ---------------------------------------------------------------- roadside sights (small, found while driving)
def cairn(p):
    for i, (w, h) in enumerate(((.9, .55), (.7, .45), (.55, .38), (.4, .3), (.28, .24))):
        box(p.x + (i % 2) * .01, p.y, sum(q[1] for q in ((.9, .55), (.7, .45), (.55, .38), (.4, .3), (.28, .24))[:i]) * .7 + h * .35, w * .8, w * .7, h * .8, rock_m(STRATA[i % 5]), r=.08, rot=(0, 0, i * .8))
    stones(p.x, p.y, .5, 8, 201, (.03, .08))

def flag(p):
    cyl(p.x, p.y, .6, .018, 1.2, steel()); box(p.x + .28, p.y, 1.0, .56, .01, .36, mat('#efe9e0', .8, noise=.4), r=0, rot=(0, 0, 0))
    for k in range(3): box(p.x + .28, p.y, .9 + k * .08, .5, .012, .03, mat('#c9b9a8', .8), r=0)
    ball(p.x, p.y, 0, .5, mat('#b4582c', .95, noise=.9), sz=.1); stones(p.x, p.y, .5, 6, 202, (.03, .07))

def toolbox(p):
    box(p.x, p.y, .12, .52, .3, .22, paint('#d8402a'), r=.03, rot=(0, 0, .4)); box(p.x - .09, p.y - .12, .3, .5, .28, .03, paint('#d8402a'), r=.01, rot=(-1.0, 0, .4))
    for k in range(3): cyl(p.x + .35 + k * .12, p.y + .25, .02, .012, .24, steel(), rot=(0, math.pi / 2, k))
    ball(p.x, p.y, 0, .6, mat('#b4582c', .95, noise=.9), sz=.05)

def panel_wreck(p):
    box(p.x, p.y, .1, .9, .6, .02, mat('#27408b', .25, .7), r=.01, rot=(.2, .1, .5)); 
    for k in range(4): box(p.x, p.y, .12, .88, .01, .012, steel(), r=0, rot=(.2, .1, .5 + k * .02))
    tube([(p.x, p.y, .1), (p.x + .5, p.y + .3, .05), (p.x + .9, p.y + .2, .02)], .012, dark()); stones(p.x, p.y, .6, 6, 203, (.03, .07))

def beacon(p):
    cyl(p.x, p.y, .45, .035, .9, steel()); box(p.x, p.y, .95, .18, .18, .12, white(), r=.02); led(p.x, p.y, 1.04, '#ffb02a', .06)
    ring(p.x, p.y, .002, .22, .006, glow('#ffb02a', 2.5), rot=(0, 0, 0)); ring(p.x, p.y, .002, .34, .005, glow('#ffb02a', 1.4), rot=(0, 0, 0))
    for a in (0, 2.1, 4.2): tube([(p.x + math.cos(a) * .3, p.y + math.sin(a) * .3, .02), (p.x, p.y, .5)], .008, steel())

def drill(p):
    for a in (0, 2.1, 4.2): strut((p.x + math.cos(a) * .6, p.y + math.sin(a) * .6, .02), (p.x, p.y, 1.5), .03)
    cyl(p.x, p.y, .75, .03, 1.5, steel()); box(p.x, p.y, 1.55, .3, .3, .2, paint('#e8963a'), r=.03)
    cyl(p.x, p.y, .02, .22, .04, dark()); box(p.x + .55, p.y - .4, .18, .5, .3, .3, mat('#8a6a40', .6), r=.02)
    for k in range(6): cyl(p.x + .8 + k * .1, p.y + .5, .04, .04, .35, steel(), rot=(0, math.pi / 2, .3 * k))

def spiral(p):
    for i in range(46):
        a = i * .42; d = .12 + i * .028; q = .05 + (i % 3) * .015
        box(p.x + math.cos(a) * d, p.y + math.sin(a) * d, q * .3, q * 1.3, q, q * .7, rock_m(STRATA[i % 5]), r=q * .3, rot=(0, 0, a))

def hatch(p):
    cyl(p.x, p.y, .03, .5, .06, mat('#6b6660', .5, .7, noise=.3), r=.02); ring(p.x, p.y, .06, .46, .015, steel(), rot=(0, 0, 0))
    for k in range(8): cyl(p.x + math.cos(k * .785) * .38, p.y + math.sin(k * .785) * .38, .07, .03, .03, steel(), r=0)
    ring(p.x, p.y, .075, .09, .02, steel(), rot=(0, 0, 0)); tube([(p.x - .35, p.y, .07), (p.x + .35, p.y, .07)], .008, mat('#c9b27a', .3, .8))
    ball(p.x, p.y, 0, .8, mat('#b4582c', .95, noise=.9), sz=.05)

def antenna(p):
    cyl(p.x, p.y, .5, .03, 1.0, steel()); 
    for a in range(5): tube([(p.x, p.y, .9 - a * .03), (p.x + math.cos(a * 1.2) * .6, p.y + math.sin(a * 1.2) * .6, .5 - a * .08)], .008, steel())
    tube([(p.x, p.y, 1.0), (p.x + .5, p.y + .2, .8), (p.x + .9, p.y + .3, .05)], .012, dark())
    stones(p.x, p.y, .5, 5, 204, (.03, .07))

def spool(p):
    for dz in (-.1, .1): cyl(p.x, p.y, .3 + dz * 1.5, .3, .03, mat('#8a6a40', .7, noise=.4), rot=(0, math.pi / 2, .3))
    cyl(p.x, p.y, .3, .22, .22, mat('#1d1816', .8), rot=(0, math.pi / 2, .3))
    tube([(p.x, p.y, .1), (p.x + .8, p.y + .3, .02), (p.x + 1.8, p.y + .6, .02), (p.x + 3.2, p.y + 1.1, .02)], .014, mat('#d8402a', .6))

def crates(p):
    tarp = mat('#4a6a82', .85, noise=.5)
    for i, (dx, dy, z) in enumerate(((0, 0, 0), (.4, .05, 0), (.2, .02, .34))): box(p.x + dx, p.y + dy, .17 + z, .4, .36, .34, mat('#9a8a64', .7, noise=.4), r=.02, rot=(0, 0, i * .05))
    box(p.x + .15, p.y, .62, .9, .58, .05, tarp, r=.03, rot=(.1, .06, .1)); tube([(p.x - .3, p.y - .3, .1), (p.x + .5, p.y + .3, .62)], .01, dark())

def weather(p):
    cyl(p.x, p.y, .6, .025, 1.2, steel())
    for k in range(3): tube([(p.x, p.y, 1.1), (p.x + math.cos(k * 2.1) * .22, p.y + math.sin(k * 2.1) * .22, 1.1)], .01, steel()); cone(p.x + math.cos(k * 2.1) * .22, p.y + math.sin(k * 2.1) * .22, 1.1, .05, .02, .08, white(), rot=(math.pi / 2, 0, k * 2.1))
    box(p.x, p.y, .5, .28, .2, .34, white(), r=.03); box(p.x, p.y - .11, .55, .2, .01, .16, dark(), r=0); led(p.x, p.y - .11, .65, '#46ff8a', .02)
    box(p.x + .05, p.y + .3, 1.2, .45, .02, .3, mat('#27408b', .25, .7), r=0, rot=(.5, 0, 0))

def drone(p):
    box(p.x, p.y, .12, .38, .38, .1, dark(), r=.03, rot=(.2, .1, .5))
    for k in range(4):
        a = k * 1.571 + .8; x_, y_ = p.x + math.cos(a) * .36, p.y + math.sin(a) * .36
        tube([(p.x, p.y, .12), (x_, y_, .1 - k * .03)], .014, steel()); cyl(x_, y_, .09 - k * .03, .17, .012, mat('#cfd0d2', .5, .6), r=0, rot=(.1 * k, 0, 0))
    ball(p.x, p.y, 0, .5, mat('#b4582c', .95, noise=.9), sz=.05); led(p.x + .1, p.y - .1, .18, '#ff3b2f', .02)

def tent(p):
    for sx in (-1, 1): box(p.x + sx * .3, p.y, .3, .02, .8, .65, mat('#e8a23a', .8, noise=.5), r=.01, rot=(0, sx * .75, 0))
    box(p.x, p.y, .6, .06, .82, .03, steel(), r=0)
    ball(p.x, p.y, 0, .9, mat('#b4582c', .95, noise=.9), sz=.05); box(p.x - .62, p.y + .2, .18, .2, .2, .35, mat('#8a6a40', .6), r=.02)

def tanks(p):
    for i, (dx, dy) in enumerate(((0, 0), (.3, .08), (.15, .3), (.52, .26), (-.18, .24))):
        cyl(p.x + dx, p.y + dy, .35, .13, .7, mat('#b8d0e6' if i % 2 else '#e9e5de', .35, .1), rot=(0, 0, 0) if i < 3 else (1.45, 0, i))
        cyl(p.x + dx, p.y + dy, .72, .05, .06, steel()) if i < 3 else None
    ball(p.x, p.y, 0, .6, mat('#b4582c', .95, noise=.9), sz=.05)

def wheel(p):
    cyl(p.x, p.y, .22, .3, .12, rubber(), rot=(1.2, .3, 0)); cyl(p.x, p.y, .22, .16, .14, steel(), rot=(1.2, .3, 0), r=.01)
    for k in range(8): box(p.x + math.cos(k * .785) * .27 * .5, p.y, .22, .02, .13, .1, steel(), r=0, rot=(1.2, .3, k * .785)) if False else None
    ball(p.x, p.y, 0, .5, mat('#b4582c', .95, noise=.9), sz=.15)

def ladder(p):
    for sx in (-.12, .12): tube([(p.x + sx, p.y, .02), (p.x + sx + .02, p.y, 1.6)], .016, steel())
    for k in range(8): tube([(p.x - .12, p.y, .15 + k * .2), (p.x + .12, p.y, .15 + k * .2)], .01, steel())
    ball(p.x, p.y, 0, .5, mat('#b4582c', .95, noise=.9), sz=.06)

def circle(p):
    for i in range(10):
        a = i * .628; q = .22 + (i % 3) * .04
        box(p.x + math.cos(a) * 1.0, p.y + math.sin(a) * 1.0, q, .18, .14, q * 2, rock_m(STRATA[i % 5]), r=.05, rot=(0, 0, a))
    ball(p.x, p.y, 0, .35, mat('#7a3519', .95, noise=.9), sz=.15)

# (x, y, builder, line) in the 6400 x 4000 world; none inside the station box or on a place
SIGHTS = [
    (2500, 1000, cairn,       'Someone stacked these. The wind does not stack.'),
    (3700, 1000, flag,        'A flag, bleached white by years of sun.'),
    (2300, 2350, toolbox,     'A toolbox, lid open. No name on it.'),
    (3900, 3150, panel_wreck, 'A solar panel, snapped off something much larger.'),
    (1700, 2750, beacon,      'A survey beacon, still blinking after all this time.'),
    (4500, 2050, drill,       'A core drill someone walked away from mid-hole.'),
    (3000, 3350, spiral,      'Rocks laid in a spiral. Neat. Deliberate.'),
    (3600, 520,  hatch,       'A hatch set in the ground. Welded shut from the outside.'),
    (1900, 1200, antenna,     'A bent antenna, still pointing at the station.'),
    (5000, 2900, spool,       'A spool of red cable that runs off into the dust.'),
    (800,  1500, crates,      'Crates under a tarp. The tarp is brand new.'),
    (4400, 1600, weather,     'A weather mast. Its log stops mid-sentence.'),
    (2600, 3750, drone,       'A census drone, face down. Its light is still on.'),
    (3600, 3350, tent,        'A survey tent, folded flat by a storm.'),
    (2900, 520,  tanks,       'Oxygen cylinders, all of them full.'),
    (1300, 3550, wheel,       'A rover wheel, half buried. Not ours.'),
    (4000, 720,  ladder,      'A ladder up to nothing at all.'),
    (5000, 1450, circle,      'A ring of standing stones, knee high.'),
]
