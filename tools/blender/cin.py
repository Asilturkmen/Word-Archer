"""Cin: dumansız ateşten yaratık. Havada süzülür, hızlıdır, kelimesi kısadır."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

DEEP, MID, HOT, TIP = '#2a1470', '#6a3df0', '#35f0dc', '#c8fff4'
MASK, MASK_D, GOLD = '#1c1238', '#0d0820', '#e7a93f'
BONES = [
    ('root', (0, 0, 0), (0, 0, .2), None),
    ('body', (0, 0, .78), (0, 0, 1.10), 'root'),
    ('head', (0, 0, 1.10), (0, 0, 1.45), 'body'),
    ('tail1', (0, .02, .76), (0, .10, .46), 'body'), ('tail2', (0, .10, .46), (.02, .20, .10), 'tail1'),
    ('handL', (.36, -.16, .98), (.40, -.32, .98), 'body'), ('handR', (-.36, -.16, .98), (-.40, -.32, .98), 'body'),
]


def flame(z):
    """yüksekliğe göre alev rengi (uçlara doğru parlar)"""
    if z < .55:
        return mix(hexc(HOT), hexc(MID), max(0, z / .55))
    if z < 1.05:
        return mix(hexc(MID), hexc(DEEP), (z - .55) / .5 * .75)
    return mix(hexc(DEEP), hexc(MID), min(1, (z - 1.05) / .35))


def build():
    B = Builder(12)

    def tail(p):
        a = max(0, min(1, (.80 - p.z) / .18))
        b = max(0, min(1, (.50 - p.z) / .18))
        return {'body': 1 - a + 1e-4, 'tail1': a * (1 - b) + 1e-4, 'tail2': b + 1e-4}
    secs = []
    for i in range(12):
        t = i / 11
        z = .04 + t * .92
        sw = (1 - t) ** 1.6
        secs.append(dict(p=(math.sin(t * 7.5) * .10 * sw, .24 * sw + math.cos(t * 7.5) * .07 * sw, z), r=(.008 + .165 * t ** 1.15, .008 + .145 * t ** 1.15), c=flame(z), a=t * 2.2))
    B.loft(secs, 8, w=tail, m=1, caps=(True, False), wobble=lambda i, j, th: 1 + .16 * (1 if j % 2 else -1) * (i / 11))
    B.loft([
        dict(p=(0, 0, .95), r=(.172, .150), c=flame(.95), w='body'), dict(p=(0, -.01, 1.04), r=(.190, .160), c=flame(1.02), w='body'),
        dict(p=(0, -.015, 1.12), r=(.150, .135), c=flame(1.05), w={'body': .5, 'head': .5}), dict(p=(0, -.02, 1.18), r=(.180, .170), c=flame(1.10), w='head'),
        dict(p=(0, -.01, 1.32), r=(.215, .200), c=flame(1.18), w='head'), dict(p=(0, .01, 1.44), r=(.170, .165), c=flame(1.30), w='head'),
        dict(p=(0, .03, 1.53), r=(.070, .072), c=flame(1.42), w='head'),
    ], 10, w='body', m=1, wobble=lambda i, j, th: 1 + .05 * (1 if j % 2 else -1))
    # alev saçlar
    for k in range(15):
        a = 2 * math.pi * k / 15 + .2
        rr = .15 if k % 2 else .10
        up = 1.5 if k % 2 else 2.4
        p = V((math.cos(a) * rr, .02 + math.sin(a) * rr, 1.40 - .04 * (k % 2)))
        B.tuft(p, (math.cos(a) * .55, math.sin(a) * .55 + .35, up), .34 + .16 * B.rng.random(), .072, MID, HOT if k % 3 else TIP, 'head', 5, bend=(-math.cos(a) * .22, .22, .10), m=1)
    for k in range(9):  # omuz alevleri
        a = 2 * math.pi * k / 9
        B.tuft((math.cos(a) * .16, math.sin(a) * .13, 1.04), (math.cos(a), math.sin(a) + .2, .30), .20 + .08 * (k % 2), .055, DEEP, HOT, 'body', 4, bend=(0, .1, .35), m=1)
    # maske
    B.ell((0, -.105, 1.300), (.165, .118, .150), MASK, 'head', 10, 6, colf=lambda u: mix(hexc(MASK_D), hexc('#33206a'), max(0, .5 + .5 * u.z)))
    for s in (1, -1):
        B.plate([(.024 * s, -.226, 1.285), (.070 * s, -.222, 1.278), (.122 * s, -.180, 1.335), (.112 * s, -.186, 1.352), (.064 * s, -.224, 1.322)][::s], '#ffe27a', 'head', .012, m=1)
        B.tuft((.092 * s, -.120, 1.405), (.55 * s, -.25, 1), .20, .034, GOLD, '#fff0c0', 'head', 5, bend=(.05 * s, .30, .06))
        B.loft([dict(p=(.168 * s, -.080, 1.255), r=.010), dict(p=(.182 * s, -.085, 1.235), r=.022), dict(p=(.186 * s, -.086, 1.205), r=.006)], 5, GOLD, w='head')
    zz = [(-.095, 1.232), (-.060, 1.205), (-.030, 1.226), (0, 1.198), (.030, 1.226), (.060, 1.205), (.095, 1.232)]
    for a, b in zip(zz, zz[1:]):
        ya, yb = -.222 + abs(a[0]) ** 2 * 3.2, -.222 + abs(b[0]) ** 2 * 3.2
        B.loft([dict(p=(a[0], ya, a[1]), r=(.011, .006)), dict(p=(b[0], yb, b[1]), r=(.011, .006))], 4, '#ff9d4a', w='head', ref=(0, 0, 1), m=1)
    B.ell((0, -.212, 1.385), (.020, .012, .026), '#ff6f4a', 'head', 6, 4, m=1)
    # eller (boşlukta süzülür)
    for s, L in ((1, 'L'), (-1, 'R')):
        H = f'hand{L}'
        c = V((.38 * s, -.22, .98))
        B.loft([dict(p=c + V((-.03 * s, .17, .05)), r=.006, c=TIP), dict(p=c + V((-.01 * s, .09, .02)), r=.034, c=HOT), dict(p=c, r=(.062, .044), c=MID), dict(p=c + V((.005 * s, -.055, -.005)), r=(.052, .036), c=DEEP)], 7, w=H, m=1, ref=(1, 0, 0))
        for k in range(4):
            x = -.040 + .027 * k
            B.tuft(c + V((x, -.055, .0)), (x * 5, -1, -.25), .125, .015, MASK, '#ffe9b0', H, 4, bend=(0, 0, -.4))
        B.tuft(c + V((-.05 * s, -.01, -.01)), (-.8 * s, -.7, -.1), .10, .015, MASK, '#ffe9b0', H, 4, bend=(0, 0, -.3))
    return B


reset()
rig = make_rig('cin', BONES)
ob = finish(build(), 'cin', rig, ao=.5, ao_dist=.18, rays=24, jitter=.04, ground=False)
export([rig, ob], 'cin.glb')
preview([ob], 'cin', angles=(0, 35, 90, 180), size=1.9, gap=.62, cam_h=.50)
