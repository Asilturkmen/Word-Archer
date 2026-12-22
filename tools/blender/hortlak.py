"""Hortlak: tepesi düğümlü kefeniyle kalkmış ölü. Uzun, ince, süzülerek yürür."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

CLOTH, CLOTH_D, ROPE = '#d9d6cf', '#8d8aa6', '#8a5a3c'
BONE, BONE_D, VOID = '#e9ddbd', '#a8946f', '#120d1f'
BONES = [
    ('root', (0, 0, 0), (0, 0, .2), None),
    ('hips', (0, 0, .82), (0, 0, 1.05), 'root'),
    ('chest', (0, 0, 1.05), (0, -.03, 1.45), 'hips'),
    ('head', (0, -.04, 1.50), (0, -.06, 1.86), 'chest'),
    ('jaw', (0, -.10, 1.58), (0, -.20, 1.50), 'head'),
    ('knot', (0, .02, 1.96), (0, .10, 2.22), 'head'),
    ('hemF', (0, -.10, .62), (0, -.18, .05), 'hips'), ('hemB', (0, .10, .62), (0, .20, .05), 'hips'),
]
for s, L in ((1, 'L'), (-1, 'R')):
    BONES += [
        (f'armU_{L}', (.17 * s, -.02, 1.38), (.27 * s, -.20, 1.16), 'chest'), (f'armL_{L}', (.27 * s, -.20, 1.16), (.21 * s, -.48, 1.24), f'armU_{L}'),
        (f'hand_{L}', (.21 * s, -.48, 1.24), (.18 * s, -.66, 1.24), f'armL_{L}'),
    ]


def build():
    B = Builder(8)
    fold = lambda amp, k, sh=0: (lambda i, j, th: 1 + amp * (1 if j % 2 else -1) * (1 - .10 * i) + .05 * math.sin(th * k + i * .9 + sh))

    def hem(p):
        t = max(0, min(1, (.80 - p.z) / .6))
        f = max(0, min(1, .5 - p.y * 4))
        return {'hips': 1 - t + 1e-3, 'hemF': t * f + 1e-4, 'hemB': t * (1 - f) + 1e-4}
    # etek: katlı, yırtık kenarlı
    n = 18

    def ragged(i, j, th):
        k = fold(.075, 3)(i, j, th)
        if i == 0:
            return (k, (0, 0, (-.10 if j % 3 == 0 else .10 * ((j * 7) % 5) / 5)))
        return k
    B.loft([
        dict(p=(0, .05, .10), r=(.31, .30), c='#77759c'), dict(p=(0, .035, .30), r=(.285, .265), c=CLOTH_D), dict(p=(0, .02, .55), r=(.245, .215), c='#b9b6bf'),
        dict(p=(0, .005, .82), r=(.205, .165)), dict(p=(0, .0, .98), r=(.172, .135)), dict(p=(0, .0, 1.04), r=(.158, .125)),
    ], n, CLOTH, w=hem, caps=(False, False), wobble=ragged)
    B.loft([dict(p=(0, .02, 1.0), r=(.14, .11)), dict(p=(0, .04, .5), r=(.22, .19)), dict(p=(0, .05, .16), r=(.28, .27))], n, '#4a4566', w=hem, caps=(True, False))
    B.loft([
        dict(p=(0, .0, 1.02), r=(.158, .126), w={'hips': .5, 'chest': .5}), dict(p=(0, -.005, 1.16), r=(.180, .140)), dict(p=(0, -.01, 1.32), r=(.200, .148)),
        dict(p=(0, -.015, 1.43), r=(.185, .135)), dict(p=(0, -.02, 1.50), r=(.115, .105)), dict(p=(0, -.025, 1.54), r=(.100, .098)),
    ], 14, CLOTH, w='chest', wobble=fold(.035, 2, 1), caps=(False, True))
    for z, r in ((1.03, .172), (1.055, .170)):
        B.loft([dict(p=(0, 0, z - .012), r=(r * .98, r * .80)), dict(p=(0, 0, z), r=(r * 1.06, r * .87)), dict(p=(0, 0, z + .012), r=(r * .98, r * .80))], 12, ROPE, w={'hips': .5, 'chest': .5})
    B.loft([dict(p=(.06, -.15, 1.03), r=.014), dict(p=(.075, -.19, .90), r=.013), dict(p=(.07, -.20, .78), r=.016), dict(p=(.07, -.205, .74), r=.004)], 5, ROPE, w='hips')
    # baş: başlık
    c0 = V((0, -.045, 1.70))
    hood = [
        dict(p=(0, -.020, 1.50), r=(.120, .112)), dict(p=(0, -.030, 1.57), r=(.165, .155)), dict(p=(0, -.030, 1.68), r=(.190, .185)),
        dict(p=(0, -.020, 1.80), r=(.175, .175)), dict(p=(0, .000, 1.90), r=(.115, .120)), dict(p=(0, .012, 1.955), r=(.050, .052)),
    ]
    N = 14
    ph = math.pi / N
    fj = [j for j in range(N) if abs(((2 * math.pi * (j + .5) / N + ph) - 1.5 * math.pi + math.pi) % (2 * math.pi) - math.pi) < .62]
    B.loft(hood, N, CLOTH, w='head', phase=ph, skip=lambda i, j: j in fj and i in (1, 2), wobble=lambda i, j, th: 1 + .03 * (1 if j % 2 else -1))
    B.ell(c0 + V((0, .0, -.02)), (.155, .140, .160), VOID, 'head', 10, 6)
    # düğüm (tepe)
    B.loft([dict(p=(0, .012, 1.945), r=.058, c=ROPE), dict(p=(0, .016, 1.975), r=.056, c=ROPE)], 8, ROPE, w='knot')
    for k in range(9):
        a = 2 * math.pi * k / 9
        B.tuft((math.cos(a) * .028, .018 + math.sin(a) * .028, 1.97), (math.cos(a) * .75, math.sin(a) * .75 + .15, 1), .20 + .07 * (k % 3 == 0), .040, CLOTH, '#f3f0e6', 'knot', 4, bend=(math.cos(a) * .28, math.sin(a) * .28, -.30), flat=.5)
    # kafatası
    B.loft([
        dict(p=(0, -.100, 1.575), r=(.058, .060)), dict(p=(0, -.108, 1.615), r=(.086, .086)), dict(p=(0, -.108, 1.665), r=(.104, .096)),
        dict(p=(0, -.098, 1.735), r=(.112, .104)), dict(p=(0, -.085, 1.795), r=(.090, .088)), dict(p=(0, -.075, 1.825), r=(.040, .045)),
    ], 10, BONE, w='head', phase=.31, e=2.5)
    for s in (1, -1):
        B.ell((.046 * s, -.198, 1.700), (.036, .020, .038), VOID, 'head', 8, 4)
        B.ell((.046 * s, -.206, 1.700), (.019, .016, .020), '#5dfff0', 'head', 7, 4, m=1)
        B.box((.050 * s, -.196, 1.746), (.070, .026, .016), BONE_D, 'head', rot=(0, -.34 * s, .18 * s))
    B.tuft((0, -.198, 1.672), (0, -.35, -1), .040, .016, VOID, VOID, 'head', 3)
    for k in range(5):
        B.box((-.036 + .018 * k, -.196 + abs(k - 2) * .006, 1.600), (.013, .012, .028), '#fff7e0', 'head')
    B.loft([dict(p=(-.070, -.110, 1.590), r=(.014, .014)), dict(p=(-.045, -.180, 1.558), r=(.016, .016)), dict(p=(0, -.198, 1.548), r=(.018, .018)), dict(p=(.045, -.180, 1.558), r=(.016, .016)), dict(p=(.070, -.110, 1.590), r=(.014, .014))], 5, BONE, w='jaw')
    # kollar: kemik + yırtık yen
    for s, L in ((1, 'L'), (-1, 'R')):
        U, D, H = f'armU_{L}', f'armL_{L}', f'hand_{L}'
        a, b, c, d = V((.17 * s, -.02, 1.38)), V((.27 * s, -.20, 1.16)), V((.21 * s, -.48, 1.24)), V((.18 * s, -.66, 1.24))
        B.loft([dict(p=a + V((-.05 * s, .02, .02)), r=.080, w='chest'), dict(p=a.lerp(b, .15), r=.082), dict(p=a.lerp(b, .7), r=.080), dict(p=b, r=.086, w={U: .5, D: .5}), dict(p=b.lerp(c, .35), r=.104, w=D), dict(p=b.lerp(c, .62), r=.128, w=D, c=CLOTH_D)], 10, CLOTH, w=U, ref=(0, 0, 1), caps=(True, False), wobble=lambda i, j, th: (1 + .07 * (1 if j % 2 else -1), (0, (-.05 if (j % 3 == 0 and i == 5) else 0), (-.09 * (math.sin(th) < -.2)) if i == 5 else 0)))
        B.loft([dict(p=b.lerp(c, .1), r=.024), dict(p=b.lerp(c, .5), r=.018), dict(p=c, r=.027)], 6, BONE, w=D)
        B.ell(c.lerp(d, .30), (.042, .050, .022), BONE, H, 7, 4)
        for k in range(4):
            x = (-.036 + .024 * k)
            p0 = c.lerp(d, .48) + V((x, 0, 0))
            p1 = p0 + V((x * .5, -.075, .012 - .01 * abs(k - 1.5)))
            B.loft([dict(p=p0, r=.012), dict(p=p0.lerp(p1, .5), r=.009), dict(p=p1, r=.012)], 5, BONE, w=H)
            B.tuft(p1, (x * 2, -1, -.65), .085, .010, BONE, BONE_D, H, 4)
        B.tuft(c.lerp(d, .22) + V((-.045 * s, 0, 0)), (-.7 * s, -.8, -.2), .085, .012, BONE, BONE_D, H, 4)
    return B


reset()
rig = make_rig('hortlak', BONES)
ob = finish(build(), 'hortlak', rig, ao=.85, ao_dist=.30, rays=36, jitter=.05)
export([rig, ob], 'hortlak.glb')
preview([ob], 'hortlak', angles=(0, 35, 90, 180), size=2.3, gap=.72, cam_h=.50)
