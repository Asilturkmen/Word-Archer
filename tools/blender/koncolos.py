"""Karakoncolos: zemheri gecelerinin kıllı, boynuzlu yaramazı. Küçük, kambur, dört ayak üstünde zıplar."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

FUR0, FUR1, FROST = '#1d1a33', '#4b3f78', '#a9b6e6'
SKIN, SKIN_D, HORN, HORN_T = '#7b86b8', '#535c92', '#d8c3a0', '#6a5140'
BONES = [
    ('root', (0, 0, 0), (0, 0, .15), None),
    ('hips', (0, .16, .42), (0, .04, .52), 'root'),
    ('chest', (0, .04, .52), (0, -.14, .66), 'hips'),
    ('head', (0, -.16, .70), (0, -.30, .92), 'chest'),
    ('jaw', (0, -.24, .62), (0, -.44, .54), 'head'),
    ('earL', (.17, -.18, .80), (.40, -.12, .92), 'head'), ('earR', (-.17, -.18, .80), (-.40, -.12, .92), 'head'),
]
for s, L in ((1, 'L'), (-1, 'R')):
    BONES += [
        (f'armU_{L}', (.20 * s, -.08, .60), (.31 * s, -.14, .34), 'chest'), (f'armL_{L}', (.31 * s, -.14, .34), (.29 * s, -.26, .06), f'armU_{L}'),
        (f'legU_{L}', (.13 * s, .18, .40), (.20 * s, .06, .24), 'hips'), (f'legL_{L}', (.20 * s, .06, .24), (.18 * s, .16, .04), f'legU_{L}'),
    ]


def shag(B, c, r, w, n, ln, rad, back=(0, .55, -.6), rot=0, keep=None, seed=0):
    """Elipsoid yüzeyine altın açıyla dizilmiş kürk tutamları"""
    c = V(c)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n
        a = i * 2.39996 + seed
        q = math.sqrt(1 - z * z)
        u = V((q * math.cos(a), q * math.sin(a), z))
        if keep and not keep(u):
            continue
        p = c + V((u.x * r[0], u.y * r[1], u.z * r[2])) * .92
        nn = V((u.x / r[0], u.y / r[1], u.z / r[2])).normalized()
        d = nn * .75 + V(back) + V([B.rng.uniform(-.18, .18) for _ in range(3)])
        k = B.rng.random()
        L = ln * B.rng.uniform(.75, 1.3)
        B.tuft(p, d, L, rad * B.rng.uniform(.8, 1.15), mix(hexc(FUR0), hexc(FUR1), k * .7), mix(hexc(FUR1), hexc(FROST), .25 + .75 * max(0, u.z) * k + .1), w, 4, flat=.55)


def build():
    B = Builder(4)
    B.ell((0, .10, .50), (.21, .27, .22), FUR0, {'hips': .5, 'chest': .5}, 9, 6, rot=(.45, 0, 0))
    B.ell((0, -.06, .62), (.23, .20, .21), FUR0, 'chest', 9, 6)
    shag(B, (0, .12, .50), (.22, .28, .22), lambda p: {'hips': max(.0, min(1, (p.y + .02) / .2)) + 1e-3, 'chest': 1 - max(0, min(1, (p.y + .02) / .2)) + 1e-3}, 74, .20, .062)
    shag(B, (0, -.04, .62), (.25, .21, .23), 'chest', 58, .19, .060, seed=1.1)
    # baş
    B.ell((0, -.24, .76), (.205, .180, .185), SKIN, 'head', 10, 7, rot=(.12, 0, 0), colf=lambda u: mix(hexc(SKIN_D), hexc(SKIN), max(0, min(1, .5 + u.z * .5 - u.y * .3))))
    shag(B, (0, -.20, .78), (.215, .185, .195), 'head', 62, .17, .055, back=(0, .65, -.15), keep=lambda u: u.y > -.12 or u.z > .62, seed=.4)
    for s in (1, -1):  # favoriler
        for k in range(4):
            B.tuft((.17 * s, -.27 + .03 * k, .72 - .035 * k), (.55 * s, .1, -.7), .15, .040, FUR0, FROST, 'head', 4, flat=.6)
    B.ell((0, -.425, .755), (.045, .060, .038), SKIN_D, 'head', 7, 5)
    B.tuft((0, -.440, .765), (0, -1, -.45), .085, .034, SKIN, SKIN_D, 'head', 5)
    # gözler: iri, parlak
    for s in (1, -1):
        B.ell((.082 * s, -.390, .812), (.054, .030, .052), '#171228', 'head', 8, 5)
        B.ell((.083 * s, -.404, .812), (.040, .024, .040), '#ffd84d', 'head', 8, 5, m=1)
        B.box((.083 * s, -.429, .812), (.011, .008, .050), '#1a0f12', 'head')
        B.box((.088 * s, -.402, .862), (.128, .054, .030), FUR0, 'head', rot=(.1, -.40 * s, 0))
    # ağız: sırıtış + dişler
    B.loft([dict(p=(-.125, -.350, .690), r=(.006, .006)), dict(p=(-.07, -.402, .664), r=(.030, .016)), dict(p=(0, -.418, .656), r=(.036, .018)), dict(p=(.07, -.402, .664), r=(.030, .016)), dict(p=(.125, -.350, .690), r=(.006, .006))], 6, '#220d1c', w='head', ref=(0, 0, 1))
    for k in range(7):
        x = -.090 + .030 * k
        y = -.424 + abs(x) * .28
        B.tuft((x, y, .690 - abs(x) * .05), (0, -.12, -1), .036 + .014 * (k in (1, 5)), .012, '#fbf3dc', '#fbf3dc', 'head', 4)
    B.ell((0, -.330, .625), (.120, .100, .052), SKIN_D, 'jaw', 8, 4)
    for k in range(6):
        x = -.075 + .030 * k
        B.tuft((x, -.408 + abs(x) * .30, .640), (0, -.1, 1), .030, .011, '#fbf3dc', '#fbf3dc', 'jaw', 4)
    for k in range(5):
        B.tuft((-.06 + .03 * k, -.37 + abs(-.06 + .03 * k) * .3, .585), (0, -.2, -1), .10 + .03 * (k == 2), .028, FUR1, FROST, 'jaw', 4)
    # kulaklar
    for s, L in ((1, 'L'), (-1, 'R')):
        e = f'ear{L}'
        B.loft([dict(p=(.16 * s, -.18, .80), r=(.050, .026)), dict(p=(.25 * s, -.155, .845), r=(.066, .020)), dict(p=(.35 * s, -.125, .885), r=(.042, .014)), dict(p=(.46 * s, -.08, .935), r=(.004, .004))], 6, SKIN, w=e, ref=(0, 0, 1))
        B.tuft((.20 * s, -.165, .80), (.6 * s, .2, -.6), .10, .026, FUR1, FROST, e, 4)
        # koç boynuzu
        B.curl((.115 * s, -.13, .96), .100, .070, .82, .052, .010, axis='x', c=HORN, tip=HORN_T, w='head', steps=13, segs=6, start=-2.2, drift=(.16 * s, 0, 0), sgn=-1)
    # kollar (uzun, yere değer)
    for s, L in ((1, 'L'), (-1, 'R')):
        U, D = f'armU_{L}', f'armL_{L}'
        B.loft([dict(p=(.17 * s, -.06, .63), r=.085, w='chest'), dict(p=(.25 * s, -.10, .50), r=.074), dict(p=(.31 * s, -.14, .34), r=.056, w={U: .5, D: .5}), dict(p=(.305 * s, -.20, .19), r=.052, w=D), dict(p=(.29 * s, -.25, .075), r=.050, w=D)], 7, FUR0, w=U)
        for k in range(16):
            t = k / 15
            p = V((.20 * s, -.07, .60)).lerp(V((.31 * s, -.14, .34)), min(1, t * 2)) if t < .5 else V((.31 * s, -.14, .34)).lerp(V((.295 * s, -.24, .10)), t * 2 - 1)
            a = k * 2.4
            B.tuft(p + V((math.cos(a), math.sin(a), 0)) * .045, (math.cos(a) * .6, math.sin(a) * .6 + .3, -.8), .15 * (1 - .3 * t), .046, mix(hexc(FUR0), hexc(FUR1), B.rng.random()), FROST if k % 3 == 0 else FUR1, U if t < .5 else D, 4, flat=.6)
        B.ell((.285 * s, -.285, .055), (.062, .075, .040), SKIN_D, D, 7, 4)
        for k in range(4):
            a = (-.45 + .30 * k)
            B.tuft((.285 * s + math.sin(a) * .05, -.34, .050), (math.sin(a), -1, -.10), .10, .020, SKIN, '#f2ead2', D, 4, bend=(0, 0, -.45))
    # bacaklar + toynak
    for s, L in ((1, 'L'), (-1, 'R')):
        U, D = f'legU_{L}', f'legL_{L}'
        B.loft([dict(p=(.11 * s, .20, .46), r=.105, w='hips'), dict(p=(.17 * s, .13, .33), r=.100), dict(p=(.20 * s, .07, .24), r=.066, w={U: .5, D: .5}), dict(p=(.19 * s, .13, .13), r=.044, w=D), dict(p=(.18 * s, .10, .06), r=.046, w=D)], 7, FUR0, w=U)
        for k in range(12):
            a = k * 2.4
            t = k / 11
            p = V((.13 * s, .18, .42)).lerp(V((.20 * s, .08, .20)), t)
            B.tuft(p + V((math.cos(a), math.sin(a), 0)) * .07, (math.cos(a) * .7, math.sin(a) * .7, -.8), .14, .050, mix(hexc(FUR0), hexc(FUR1), B.rng.random()), FUR1 if k % 3 else FROST, U if t < .6 else D, 4, flat=.6)
        B.loft([dict(p=(.18 * s, .07, .0), r=(.056, .066)), dict(p=(.18 * s, .085, .07), r=(.042, .046))], 6, '#2a1f2b', w=D)
    # kuyruk
    B.loft([dict(p=(0, .34, .48), r=.030), dict(p=(0, .46, .52), r=.022), dict(p=(.03, .55, .62), r=.016), dict(p=(.05, .58, .72), r=.010)], 5, FUR0, w='hips')
    for k in range(6):
        a = k * 1.05
        B.tuft((.05, .58, .70), (math.cos(a) * .6, math.sin(a) * .6, 1), .13, .030, FUR1, FROST, 'hips', 4)
    return B


reset()
rig = make_rig('koncolos', BONES)
ob = finish(build(), 'koncolos', rig, ao=.8, ao_dist=.22, rays=32, jitter=.08)
export([rig, ob], 'koncolos.glb')
preview([ob], 'koncolos', angles=(0, 35, 90, 180), size=1.25, gap=1.05, cam_h=.42)
