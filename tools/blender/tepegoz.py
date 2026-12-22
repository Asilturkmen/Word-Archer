"""Tepegöz: Dede Korkut'un tek gözlü devi. Patron. Gözkapakları kemiklidir; vurulunca kısar."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

SK, SK_D, SK_L, MOSS = '#8d8a63', '#565a4c', '#c3b088', '#5d7a4a'
BONE, BONE_D, HAIR, HIDE, HIDE_L = '#f0e2bf', '#b0946a', '#2a2035', '#7a4a38', '#b57b52'
WOOD, ROCK, GOLD = '#5f4639', '#a98683', '#f2b84b'
BONES = [
    ('root', (0, 0, 0), (0, 0, .5), None),
    ('hips', (0, .10, 1.55), (0, .06, 2.1), 'root'),
    ('chest', (0, .06, 2.1), (0, -.10, 3.3), 'hips'),
    ('head', (0, -.40, 3.35), (0, -.65, 4.35), 'chest'),
    ('jaw', (0, -.62, 3.36), (0, -1.25, 3.10), 'head'),
    ('eye', (0, -.98, 3.92), (0, -1.50, 3.92), 'head'),
    ('lidU', (0, -.98, 3.92), (0, -1.45, 4.10), 'head'), ('lidD', (0, -.98, 3.92), (0, -1.45, 3.74), 'head'),
]
ARM = {}
for s, L in ((1, 'L'), (-1, 'R')):
    a, b, c = V((1.05 * s, -.05, 3.10)), V((1.62 * s, -.05, 2.10)), V((1.58 * s, -.50, 1.20))
    ARM[L] = (a, b, c)
    BONES += [(f'armU_{L}', a, b, 'chest'), (f'armL_{L}', b, c, f'armU_{L}'), (f'hand_{L}', c, c + V((0, -.18, -.45)), f'armL_{L}'),
              (f'legU_{L}', (.48 * s, .10, 1.55), (.60 * s, -.02, .85), 'hips'), (f'legL_{L}', (.60 * s, -.02, .85), (.62 * s, .06, .18), f'legU_{L}')]


def build():
    B = Builder(33)
    skin = lambda z, k=0.0: mix(hexc(SK_D), hexc(SK), max(0, min(1, z / 3.2 + k)))
    # gövde
    W = lambda p: {'hips': max(0, min(1, (2.35 - p.z) / .6)) + 1e-4, 'chest': 1 - max(0, min(1, (2.35 - p.z) / .6)) + 1e-4}
    B.loft([
        dict(p=(0, .10, 1.20), r=(.62, .52), c=skin(1.2)), dict(p=(0, .08, 1.55), r=(.80, .68), c=skin(1.5)), dict(p=(0, .0, 1.95), r=(.90, .82), c=skin(1.9, .1)),
        dict(p=(0, .0, 2.35), r=(.96, .84), c=skin(2.3, .1)), dict(p=(0, -.02, 2.80), r=(1.14, .82), c=skin(2.8)), dict(p=(0, -.02, 3.20), r=(1.20, .74), c=skin(3.2)),
        dict(p=(0, -.05, 3.52), r=(.92, .58), c=skin(3.4)), dict(p=(0, -.12, 3.72), r=(.50, .40), c=skin(3.5)),
    ], 14, SK, w=W, phase=math.pi / 14, wobble=lambda i, j, th: 1 + .03 * math.sin(j * 2.3 + i * 1.3))
    B.ell((0, -.22, 2.02), (.80, .74, .62), SK_L, W, 12, 7)  # göbek
    for s in (1, -1):
        B.ell((.42 * s, -.58, 2.86), (.46, .24, .34), mix(hexc(SK), hexc(SK_L), .45), 'chest', 9, 5, rot=(.2, 0, .12 * s))
    B.ell((0, -.955, 1.96), (.055, .03, .055), SK_D, W, 6, 4)
    # sırt taşları + yosun
    for k in range(20):
        a = .25 + (math.pi - .5) * (k * .618 % 1)
        z = 2.25 + 1.35 * (k / 19)
        r = 1.10 - .35 * max(0, (z - 3.1))
        p = V((math.cos(a) * r, math.sin(a) * r * .70, z))
        B.tuft(p, (math.cos(a), math.sin(a), .55), .30 + .22 * B.rng.random(), .19, (ROCK if k % 3 else MOSS), ('#d9b7a8' if k % 3 else '#8fae62'), 'chest', 5)
    # baş
    B.ell((0, -.62, 3.92), (.74, .66, .70), SK, 'head', 12, 8, colf=lambda u: mix(hexc(SK_D), hexc(SK), max(0, min(1, .62 + u.z * .45 - u.y * .2))))
    B.ell((0, -.55, 3.46), (.68, .60, .40), SK, 'head', 11, 6, colf=lambda u: mix(hexc(SK_D), hexc(SK), max(0, min(1, .6 + u.z * .5))))
    # göz yuvası + göz
    B.ell((0, -.98, 3.92), (.455, .30, .455), '#2a1a26', 'head', 14, 6)
    B.ell((0, -.98, 3.92), (.40, .40, .40), '#ffeec6', 'eye', 14, 8)
    B.ell((0, -1.085, 3.92), (.235, .305, .235), '#f07a10', 'eye', 14, 6, m=1)
    B.ell((0, -1.175, 3.92), (.115, .230, .150), '#1c0b10', 'eye', 10, 6)
    B.ell((.085, -1.385, 4.005), (.040, .020, .040), '#fffdf2', 'eye', 6, 4, m=1)
    # kapaklar: üst ve alt yarım kabuk
    for bone, rot, c in (('lidU', (-.50, 0, 0), SK), ('lidD', (.62 + math.pi, 0, 0), SK_D)):
        B.ell((0, -.98, 3.92), (.445, .445, .445), c, bone, 14, 5, rot=rot, cut=(.12, 1))
    B.loft([dict(p=(-.56, -.98, 4.12), r=(.08, .09)), dict(p=(-.32, -1.28, 4.30), r=(.13, .15)), dict(p=(0, -1.36, 4.26), r=(.14, .16)), dict(p=(.32, -1.28, 4.30), r=(.13, .15)), dict(p=(.56, -.98, 4.12), r=(.08, .09))], 7, SK_D, w='head', ref=(0, 0, 1))
    for k in range(9):
        x = -.44 + .11 * k
        B.tuft((x, -1.33 + abs(x) * .55, 4.36 - abs(x) * .20), (x * .9, -.55, .75), .26, .060, HAIR, '#5a4468', 'head', 4, flat=.6)
    # burun, kulaklar, ağız
    B.ell((0, -1.30, 3.44), (.17, .15, .11), SK_L, 'head', 8, 5)
    for s in (1, -1):
        B.ell((.075 * s, -1.42, 3.40), (.040, .030, .035), '#2a1a26', 'head', 6, 4)
        B.loft([dict(p=(.68 * s, -.55, 3.86), r=(.15, .06)), dict(p=(.90 * s, -.46, 3.96), r=(.20, .05)), dict(p=(1.12 * s, -.36, 4.10), r=(.05, .03))], 7, SK, w='head', ref=(0, 0, 1))
        B.loft([dict(p=(.95 * s, -.47, 3.84), r=.015), dict(p=(.95 * s, -.50, 3.76), r=.070), dict(p=(.95 * s, -.50, 3.68), r=.015)], 7, GOLD, w='head')
    B.loft([dict(p=(-.46, -.92, 3.30), r=(.03, .03)), dict(p=(-.25, -1.16, 3.25), r=(.07, .05)), dict(p=(0, -1.22, 3.23), r=(.08, .05)), dict(p=(.25, -1.16, 3.25), r=(.07, .05)), dict(p=(.46, -.92, 3.30), r=(.03, .03))], 7, '#240d18', w='head', ref=(0, 0, 1))
    B.ell((0, -.78, 3.14), (.56, .50, .20), SK_D, 'jaw', 11, 5)
    for x, l, r in ((-.36, .42, .085), (.36, .46, .085), (-.17, .20, .060), (.17, .18, .060), (0, .15, .05)):
        B.tuft((x, -1.20 + abs(x) * .55, 3.22), (x * .35, -.25, 1), l, r, BONE_D, BONE, 'jaw', 5, bend=(x * .1, .12, 0))
    for k in range(4):
        x = -.21 + .14 * k
        B.tuft((x, -1.19 + abs(x) * .4, 3.33), (0, -.1, -1), .12, .045, BONE, BONE, 'head', 4)
    # saç: tepede ve ensede
    for k in range(26):
        a = k * 2.4
        r = .10 + .42 * math.sqrt(k / 26)
        B.tuft((math.cos(a) * r, -.52 + math.sin(a) * r, 4.56 - r * r * .55), (math.cos(a) * .7, math.sin(a) * .5 + .55, .9), .40 + .25 * B.rng.random(), .10, HAIR, '#6a4f7d', 'head', 4, bend=(0, .25, -.15), flat=.6)
    # kollar
    for s, L in ((1, 'L'), (-1, 'R')):
        a, b, c = ARM[L]
        U, D, H = f'armU_{L}', f'armL_{L}', f'hand_{L}'
        B.loft([dict(p=a + V((-.35 * s, .0, .10)), r=.44, w='chest'), dict(p=a + V((.05 * s, 0, .02)), r=.46, w={'chest': .4, U: .6}), dict(p=a.lerp(b, .45), r=.37), dict(p=b, r=.30, w={U: .5, D: .5}), dict(p=b.lerp(c, .35), r=.36, w=D), dict(p=b.lerp(c, .8), r=.31, w=D), dict(p=c, r=.25, w=D)], 10, SK, w=U, ref=(0, 1, 0), wobble=lambda i, j, th: 1 + .035 * math.sin(j * 1.9 + i))
        for k in range(5):
            t = .1 + .16 * k
            B.tuft(a.lerp(b, t) + V((.34 * s, .10, .08)), (s, .5, .5), .28, .13, ROCK if k % 2 else MOSS, '#d9b7a8', U, 5)
        B.loft([dict(p=b.lerp(c, .66), r=.335, c=HIDE_L), dict(p=b.lerp(c, .72), r=.355, c=HIDE), dict(p=b.lerp(c, .92), r=.31, c=HIDE_L), dict(p=b.lerp(c, .96), r=.30, c=HIDE_L)], 10, HIDE, w=D, ref=(0, 1, 0))
        B.ell(c + V((0, -.10, -.22)), (.29, .27, .29), SK, H, 9, 6)
        for k in range(3):
            ang = (-.5 + .5 * k)
            q = c + V((ang * .34, -.26, -.36))
            if s < 0:
                B.loft([dict(p=q, r=.115), dict(p=q + V((ang * .05, -.17, -.10)), r=.115), dict(p=q + V((ang * .02, -.12, -.30)), r=.095)], 6, SK, w=H)
            else:
                B.loft([dict(p=q, r=.115), dict(p=q + V((ang * .12, -.10, -.18)), r=.110), dict(p=q + V((ang * .14, -.05, -.36)), r=.085)], 6, SK, w=H)
                B.tuft(q + V((ang * .14, -.05, -.34)), (ang * .3, -.1, -1), .16, .062, BONE_D, BONE, H, 4)
        B.loft([dict(p=c + V((-.20 * s, -.14, -.18)), r=.10), dict(p=c + V((-.30 * s, -.28, -.30)), r=.095), dict(p=c + V((-.22 * s, -.38, -.40)), r=.07)], 6, SK, w=H)
        if s > 0:  # Dede Korkut'taki yüzük
            B.loft([dict(p=c + V((0, -.315, -.47)), r=.135), dict(p=c + V((0, -.345, -.53)), r=.135)], 9, GOLD, w=H)
    # gürz: kökünden sökülmüş ağaç + kaya
    c = ARM['R'][2] + V((0, -.32, -.42))
    B.loft([dict(p=c + V((.02, .62, .30)), r=.09), dict(p=c + V((0, .20, .10)), r=.115), dict(p=c + V((0, -.45, -.12)), r=.14), dict(p=c + V((-.03, -1.05, -.10)), r=.19), dict(p=c + V((-.03, -1.50, .02)), r=.24)], 8, WOOD, w='hand_R', wobble=lambda i, j, th: 1 + .10 * math.sin(j * 2.6 + i * 2))
    h = c + V((-.03, -1.62, .06))
    B.ell(h, (.44, .46, .42), ROCK, 'hand_R', 7, 5, rot=(.3, .5, .2))
    for k in range(9):
        a = k * 2.4
        z = 1 - 2 * (k + .5) / 9
        q = math.sqrt(1 - z * z)
        d = V((q * math.cos(a), q * math.sin(a), z))
        B.tuft(h + d * .34, d, .30, .13, '#8a6a70', '#e2c4b4', 'hand_R', 5)
    # post etek + kemer
    B.loft([dict(p=(0, .08, 1.52), r=(.86, .73)), dict(p=(0, .08, 1.62), r=(.92, .79)), dict(p=(0, .07, 1.74), r=(.90, .78))], 14, HIDE_L, w='hips', phase=math.pi / 14)
    for k in range(22):
        a = 2 * math.pi * k / 22
        B.tuft((math.cos(a) * .84, .08 + math.sin(a) * .71, 1.58), (math.cos(a) * .22, math.sin(a) * .22, -1), .62 + .22 * (k % 3 == 0) + .1 * B.rng.random(), .17, HIDE if k % 2 else '#5f382e', HIDE_L, 'hips', 4, flat=.45)
    B.ell((0, -.76, 1.60), (.20, .12, .19), BONE, 'hips', 9, 6)
    for s in (1, -1):
        B.ell((.075 * s, -.865, 1.62), (.045, .03, .05), '#2a1a26', 'hips', 6, 4)
        B.tuft((.17 * s, -.76, 1.70), (s, -.1, .55), .26, .055, BONE_D, BONE, 'hips', 5, bend=(0, 0, .3))
    # bacaklar
    for s, L in ((1, 'L'), (-1, 'R')):
        U, D = f'legU_{L}', f'legL_{L}'
        B.loft([dict(p=(.42 * s, .10, 1.60), r=.42, w='hips'), dict(p=(.52 * s, .04, 1.25), r=.42), dict(p=(.60 * s, -.02, .86), r=.33, w={U: .5, D: .5}), dict(p=(.62 * s, .02, .50), r=.34, w=D), dict(p=(.62 * s, .05, .20), r=.30, w=D)], 10, SK_D, w=U)
        B.ell((.64 * s, -.10, .15), (.36, .50, .17), SK_D, D, 10, 4)
        for k in range(3):
            B.tuft((.64 * s + (-.20 + .20 * k), -.54 + abs(k - 1) * .06, .12), ((k - 1) * .2, -1, -.15), .20, .085, BONE_D, BONE, D, 5)
        B.tuft((.60 * s, -.32, .90), (0, -1, .3), .20, .16, ROCK, '#d9b7a8', D, 5)
    return B


reset()
rig = make_rig('tepegoz', BONES)
ob = finish(build(), 'tepegoz', rig, ao=.9, ao_dist=1.0, rays=30, jitter=.06)
export([rig, ob], 'tepegoz.glb')
preview([ob], 'tepegoz', angles=(0, 35, 90, 180), size=4.9, gap=.98, cam_h=.50)
