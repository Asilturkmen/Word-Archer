"""Gulyabani: ıssız yolların dev ihtiyarı. Sakalı dizine iner, başından kuru dallar büyümüş, asasında yeşil bir fener, ayakları terstir."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

ROBE, ROBE_D, PATCH, PATCH2 = '#35506a', '#1f2f49', '#8a5b6e', '#b98a56'
BEARD, BEARD_T, BEARD_D = '#a8a9c4', '#f1eee6', '#6f6f96'
SKIN, SKIN_D, HAT, WOOD, BONE = '#9c7f96', '#6d5572', '#7b3b52', '#6f4c38', '#eadfc2'
BONES = [
    ('root', (0, 0, 0), (0, 0, .3), None),
    ('hips', (0, .05, 1.05), (0, .02, 1.40), 'root'),
    ('chest', (0, .02, 1.40), (0, -.22, 2.05), 'hips'),
    ('head', (0, -.34, 2.18), (0, -.56, 2.62), 'chest'),
    ('hat', (0, -.46, 2.56), (0, -.40, 3.20), 'head'),
    ('beard1', (0, -.66, 2.12), (0, -.72, 1.50), 'head'), ('beard2', (0, -.72, 1.50), (0, -.66, .75), 'beard1'),
]
ARM = {}
for s, L in ((1, 'L'), (-1, 'R')):
    a, b, c = V((.47 * s, -.12, 2.02)), V((.78 * s, -.22, 1.48)), V((.80 * s, -.62, 1.30))
    ARM[L] = (a, b, c)
    BONES += [(f'armU_{L}', a, b, 'chest'), (f'armL_{L}', b, c, f'armU_{L}'), (f'hand_{L}', c, c + V((0, -.24, -.04)), f'armL_{L}'),
              (f'legU_{L}', (.25 * s, .05, 1.0), (.27 * s, .02, .55), 'hips'), (f'legL_{L}', (.27 * s, .02, .55), (.27 * s, .05, .08), f'legU_{L}')]


def build():
    B = Builder(21)

    def robe(p):
        t = max(0, min(1, (1.0 - p.z) / .85))
        sd = max(0, min(1, .5 + p.x * 2.2))
        return {'hips': 1 - .75 * t, 'legU_L': .75 * t * sd + 1e-4, 'legU_R': .75 * t * (1 - sd) + 1e-4}

    def wob(i, j, th):
        k = 1 + .055 * (1 if j % 2 else -1) * (1 - i * .12)
        return (k, (0, 0, (-.09 if j % 3 == 0 else .07 * ((j * 5) % 4)))) if i == 0 else k
    B.loft([
        dict(p=(0, .08, .16), r=(.60, .56), c=ROBE_D), dict(p=(0, .07, .42), r=(.56, .52), c=ROBE), dict(p=(0, .05, .80), r=(.52, .48)),
        dict(p=(0, .03, 1.12), r=(.50, .46)), dict(p=(0, .0, 1.36), r=(.49, .44)),
    ], 16, ROBE, w=robe, caps=(False, False), wobble=wob)
    B.loft([dict(p=(0, .05, 1.0), r=(.42, .38)), dict(p=(0, .08, .22), r=(.55, .51))], 16, '#131a2e', w=robe, caps=(True, False))
    B.loft([
        dict(p=(0, .0, 1.32), r=(.50, .45), w={'hips': .6, 'chest': .4}), dict(p=(0, -.04, 1.58), r=(.52, .45)), dict(p=(0, -.08, 1.84), r=(.55, .43)),
        dict(p=(0, -.12, 2.06), r=(.50, .37)), dict(p=(0, -.20, 2.22), r=(.32, .28)), dict(p=(0, -.28, 2.30), r=(.18, .18)),
    ], 14, ROBE, w='chest', wobble=lambda i, j, th: 1 + .03 * (1 if j % 2 else -1))
    # yamalar
    for (x, y, z, rz, c, k) in ((.30, -.40, .72, .55, PATCH, .22), (-.36, -.34, .52, -.70, PATCH2, .18), (.06, .455, 1.0, 3.14, PATCH, .24), (-.29, .30, 1.72, 2.5, PATCH2, .20), (.45, .22, 1.60, 1.95, PATCH, .18), (.36, .40, .55, 2.40, PATCH2, .20)):
        B.box((x * 1.06, y * 1.06, z), (k, .03, k * 1.15), c, robe if z < 1.2 else 'chest', rot=(0, .12, rz))
    # kemer: ip + çıngıraklar
    B.loft([dict(p=(0, .0, 1.30), r=(.505, .455)), dict(p=(0, .0, 1.345), r=(.535, .485)), dict(p=(0, .0, 1.39), r=(.505, .455))], 16, '#a5713f', w={'hips': .7, 'chest': .3})
    for k in range(7):
        a = -math.pi / 2 + (k - 3) * .42
        p = V((math.cos(a) * .55, math.sin(a) * .50, 1.24))
        B.ell(p, (.055, .055, .065), '#e2a94a', {'hips': .7, 'chest': .3}, 7, 4)
        B.box(p + V((0, 0, -.05)), (.075, .075, .018), '#8a5a2a', {'hips': .7, 'chest': .3})
    # baş
    B.ell((0, -.50, 2.36), (.26, .27, .27), SKIN, 'head', 10, 7, colf=lambda u: mix(hexc(SKIN_D), hexc(SKIN), max(0, min(1, .55 + u.z * .5))))
    B.loft([dict(p=(0, -.72, 2.45), r=(.050, .045)), dict(p=(0, -.83, 2.37), r=(.066, .060)), dict(p=(0, -.88, 2.27), r=(.080, .068)), dict(p=(0, -.86, 2.20), r=(.045, .040))], 7, '#b58a94', w='head', ref=(1, 0, 0))
    for s in (1, -1):
        B.ell((.105 * s, -.700, 2.435), (.072, .045, .058), '#1b0f1c', 'head', 8, 5)
        B.ell((.107 * s, -.728, 2.432), (.040, .028, .038), '#ff4d2a', 'head', 8, 5, m=1)
        for k in range(5):  # çalı kaşlar
            B.tuft((.045 * s + .036 * k * s, -.735 + .018 * k, 2.500 + .010 * k), (.55 * s, -.5, -.35 + .28 * k), .15, .038, BEARD_D, BEARD_T, 'head', 4, flat=.6)
        B.loft([dict(p=(.24 * s, -.46, 2.36), r=(.050, .024)), dict(p=(.34 * s, -.42, 2.42), r=(.070, .022)), dict(p=(.43 * s, -.38, 2.50), r=(.006, .006))], 6, SKIN, w='head', ref=(0, 0, 1))
        # bıyık
        for k in range(4):
            B.tuft((.03 * s + .035 * k * s, -.765 + .02 * k, 2.225 - .01 * k), (.75 * s, -.25, -.75 - .2 * k), .34 - .03 * k, .055, BEARD, BEARD_T, 'head', 4, bend=(.10 * s, -.05, -.25), flat=.6)
    # sakal: kat kat tutam

    def bw(p):
        t = max(0, min(1, (1.75 - p.z) / .6))
        h = max(0, min(1, (p.z - 2.0) / .2))
        return {'head': h + 1e-4, 'beard1': (1 - t) * (1 - h) + 1e-4, 'beard2': t * (1 - h) + 1e-4}
    B.loft([dict(p=(0, -.62, 2.22), r=(.24, .13)), dict(p=(0, -.68, 1.95), r=(.30, .13)), dict(p=(0, -.70, 1.55), r=(.26, .11)), dict(p=(0, -.68, 1.10), r=(.16, .08)), dict(p=(0, -.66, .72), r=(.03, .03))], 10, BEARD_D, w=bw)
    for row in range(9):
        z = 2.20 - row * .155
        hw = (.27, .32, .33, .31, .28, .24, .19, .14, .08)[row]
        cnt = (8, 9, 9, 8, 8, 7, 6, 5, 3)[row]
        for k in range(cnt):
            u = (k + .5 * (row % 2)) / max(1, cnt - 1) * 2 - 1
            u = max(-1, min(1, u))
            p = V((u * hw, -.76 + .13 * u * u - .02 * (row in (2, 3, 4)), z))
            c = mix(hexc(BEARD), hexc(BEARD_D), B.rng.random() * .6)
            B.tuft(p, (u * .30, -.10, -1), .40 + .10 * B.rng.random(), .072, c, BEARD_T, bw, 4, bend=(-u * .10, .05, 0), flat=.5)
    # yanak/ense saçı
    for k in range(14):
        a = -.25 + (math.pi + .5) * k / 13
        B.tuft((math.cos(a) * .25, -.46 + math.sin(a) * .20, 2.42), (math.cos(a) * .6, .3 + math.sin(a) * .5, -1), .42, .070, BEARD_D, BEARD, {'head': .7, 'chest': .3}, 4, flat=.6)
    # yabani saç + kuru daldan boynuzlar
    for k in range(30):
        a = k * 2.4
        r = .05 + .20 * math.sqrt(k / 30)
        B.tuft((math.cos(a) * r, -.46 + math.sin(a) * r, 2.62 - r * r * 1.6), (math.cos(a) * .8, math.sin(a) * .6 + .45, .55), .30 + .16 * B.rng.random(), .058, BEARD_D, BEARD_T if k % 2 else BEARD, 'head', 4, bend=(0, .15, -.35), flat=.6)
    for s in (1, -1):
        b0 = V((.13 * s, -.48, 2.58))
        path = [b0, b0 + V((.12 * s, .04, .20)), b0 + V((.34 * s, .08, .36)), b0 + V((.46 * s, .10, .62)), b0 + V((.40 * s, .10, .92)), b0 + V((.52 * s, .06, 1.16))]
        rad = (.062, .052, .046, .036, .026, .006)
        B.loft([dict(p=p, r=rad[k], c=mix(hexc(WOOD), hexc('#c7a184'), k / 6)) for k, p in enumerate(path)], 6, WOOD, w='hat', wobble=lambda i, j, th: 1 + .12 * math.sin(j * 2.2 + i * 1.6))
        for k, (dx, dz, l) in ((1, (.15, 1, .34)), (2, (1.1, .25, .40)), (3, (-.75, .8, .34)), (3, (.9, .7, .30)), (4, (-.8, .7, .26)), (4, (.9, .35, .24))):
            q = path[k]
            m1 = q + V((dx * s, -.10, dz)).normalized() * l * .55
            B.loft([dict(p=q, r=rad[k] * .72), dict(p=m1, r=rad[k] * .5), dict(p=m1 + V((dx * s * .5, -.05, dz + .5)).normalized() * l * .5, r=.005)], 5, WOOD, w='hat')
        for k in range(3):  # yosun sarkıtları
            q = path[2].lerp(path[3], .2 + .35 * k)
            B.tuft(q, (.05 * s, .02, -1), .22 + .07 * k, .030, '#6f8a56', '#a9c27c', 'hat', 4, flat=.5)
    # kollar
    for s, L in ((1, 'L'), (-1, 'R')):
        a, b, c = ARM[L]
        U, D, H = f'armU_{L}', f'armL_{L}', f'hand_{L}'
        B.loft([dict(p=a + V((-.14 * s, .02, .06)), r=.21, w='chest'), dict(p=a, r=.215, w={'chest': .4, U: .6}), dict(p=a.lerp(b, .5), r=.185), dict(p=b, r=.180, w={U: .5, D: .5}), dict(p=b.lerp(c, .55), r=.215, w=D), dict(p=b.lerp(c, .86), r=.255, w=D, c=PATCH)], 10, ROBE, w=U, ref=(0, 1, 0), caps=(True, False), wobble=lambda i, j, th: (1 + .05 * (1 if j % 2 else -1), (0, 0, -.06 * (j % 3 == 0) * (i == 5))))
        B.loft([dict(p=b.lerp(c, .4), r=.085), dict(p=c, r=.075)], 7, SKIN, w=D)
        B.ell(c + V((0, -.09, -.01)), (.105, .125, .085), SKIN, H, 8, 5)
        for k in range(4):
            x = -.075 + .05 * k
            q = c + V((x, -.17, .01))
            if s < 0:  # asayı kavrar
                B.loft([dict(p=c + V((.075, -.10 - .0, .07 - .05 * k)), r=.032), dict(p=c + V((.02, -.225, .075 - .05 * k)), r=.032), dict(p=c + V((-.075, -.20, .07 - .05 * k)), r=.028)], 5, SKIN, w=H)
            else:
                B.loft([dict(p=q, r=.030), dict(p=q + V((x * .6, -.10, -.04)), r=.028), dict(p=q + V((x * .9, -.17, -.12)), r=.022)], 5, SKIN, w=H)
                B.tuft(q + V((x * .9, -.165, -.11)), (x, -.5, -1), .11, .020, BONE, '#fff6df', H, 4)
        if s > 0:
            B.tuft(c + V((-.09, -.06, -.02)), (-.8, -.7, -.2), .17, .034, SKIN, BONE, H, 5)
    # asa + fener
    c = ARM['R'][2]
    sx, sy = c.x - .02, c.y - .165
    B.loft([dict(p=(sx + .03, sy, .02), r=.036), dict(p=(sx, sy, .60), r=.046), dict(p=(sx + .025, sy, 1.15), r=.040), dict(p=(sx - .01, sy, 1.75), r=.046), dict(p=(sx + .02, sy - .01, 2.35), r=.052), dict(p=(sx + .01, sy - .04, 2.72), r=.060), dict(p=(sx - .02, sy - .16, 2.90), r=.050), dict(p=(sx - .02, sy - .32, 2.90), r=.034), dict(p=(sx - .01, sy - .40, 2.80), r=.014)], 7, WOOD, w='hand_R', wobble=lambda i, j, th: 1 + .12 * math.sin(j * 2.1 + i * 1.7))
    for z, a, l in ((1.95, .6, .22), (2.45, 3.6, .26), (.95, 2.4, .16)):
        B.tuft((sx, sy, z), (math.cos(a), math.sin(a), .8), l, .026, WOOD, '#a9774f', 'hand_R', 4)
    lx, ly = sx - .015, sy - .32
    B.loft([dict(p=(lx, ly, 2.88), r=.006), dict(p=(lx, ly, 2.66), r=.006)], 4, '#2b2230', w='hand_R')
    B.loft([dict(p=(lx, ly, 2.66), r=.030), dict(p=(lx, ly, 2.62), r=.100), dict(p=(lx, ly, 2.60), r=.085)], 6, '#2b2230', w='hand_R')
    B.loft([dict(p=(lx, ly, 2.60), r=.066), dict(p=(lx, ly, 2.51), r=.080), dict(p=(lx, ly, 2.42), r=.060)], 6, '#8dff9a', w='hand_R', m=1)
    for k in range(6):
        a = 2 * math.pi * k / 6
        B.loft([dict(p=(lx + math.cos(a) * .078, ly + math.sin(a) * .078, 2.60), r=.009), dict(p=(lx + math.cos(a) * .090, ly + math.sin(a) * .090, 2.51), r=.009), dict(p=(lx + math.cos(a) * .070, ly + math.sin(a) * .070, 2.42), r=.009)], 4, '#2b2230', w='hand_R')
    B.loft([dict(p=(lx, ly, 2.42), r=.080), dict(p=(lx, ly, 2.38), r=.070), dict(p=(lx, ly, 2.34), r=.012)], 6, '#2b2230', w='hand_R')
    # ters ayaklar (topuk önde)
    for s, L in ((1, 'L'), (-1, 'R')):
        D = f'legL_{L}'
        B.loft([dict(p=(.27 * s, .04, .50), r=.12, w=f'legU_{L}'), dict(p=(.27 * s, .02, .14), r=.10, w=D)], 8, SKIN_D, w=D)
        B.loft([dict(p=(.27 * s, -.12, .075), r=(.085, .070), n=(0, 1, 0)), dict(p=(.27 * s, .04, .085), r=(.115, .085), n=(0, 1, 0)), dict(p=(.28 * s, .26, .065), r=(.135, .062), n=(0, 1, 0)), dict(p=(.29 * s, .38, .045), r=(.115, .042), n=(0, 1, 0))], 8, SKIN, w=D)
        for k in range(4):
            B.tuft((.20 * s + .058 * k * s, .40, .045), ((k - 1.5) * .15 * s, 1, -.1), .13, .030, SKIN, BONE, D, 4)
    return B


reset()
rig = make_rig('gulyabani', BONES)
ob = finish(build(), 'gulyabani', rig, ao=.85, ao_dist=.55, rays=30, jitter=.06)
export([rig, ob], 'gulyabani.glb')
preview([ob], 'gulyabani', angles=(0, 35, 90, 180), size=3.8, gap=.72, cam_h=.50)
