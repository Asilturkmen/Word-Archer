"""Sahne eşyaları: kavak, ot, gelincik, lale, fener, puta (hedef), menzil taşı, balon, güvercin."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

CREAM, COBALT, COBALT_D, TURQ, CORAL, GOLD = '#f1e4c9', '#28508f', '#1b3768', '#1fa89f', '#cf3f2c', '#e7a93f'
reset()
out = []


def done(B, name, **k):
    k.setdefault('rays', 20)
    out.append(finish(B, name, jitter=k.pop('jitter', .05), **k))


# kavak ağacı
B = Builder(2)
B.loft([dict(p=(0, 0, -.2), r=.13), dict(p=(.02, 0, .8), r=.09), dict(p=(0, .02, 2.2), r=.05)], 6, '#8a6a5c')
for i in range(8):
    z = .95 + i * .62
    r = (.42, .60, .66, .62, .54, .42, .29, .15)[i]
    m = B.mark()
    B.ell((.05 * math.sin(i * 2.1), .05 * math.cos(i * 1.7), z), (r, r, .62), mix(hexc('#4f6b45'), hexc('#c2a24a'), .16 * i / 7 + B.rng.random() * .30), 'root', 7, 4, rot=(0, 0, i))
    B.jitter(m, .07)
done(B, 'poplar', ao=.7, ao_dist=.8)

# ot öbeği (kök orijinde; oyunda rüzgârla eğilir)
B = Builder(3)
for k in range(7):
    a = k * 2.4
    r = .03 + .05 * (k / 7)
    B.tuft((math.cos(a) * r, math.sin(a) * r, -.02), (math.cos(a) * .38, math.sin(a) * .38, 1), .26 + .20 * B.rng.random(), .020, '#7c7a45', '#e9cf86', 'root', 3, flat=.45)
done(B, 'grass', ao=0, jitter=.08)

# gelincik
B = Builder(4)
for ox, oy, h, t in ((0, 0, .42, .1), (.13, .06, .33, -.2), (-.10, .10, .28, .25)):
    top = V((ox + t * .2, oy, h))
    B.loft([dict(p=(ox, oy, -.02), r=.007), dict(p=(ox + t * .05, oy, h * .6), r=.006), dict(p=top, r=.005)], 4, '#6d7f43')
    for k in range(4):
        a = k * math.pi / 2 + ox * 9
        d = V((math.cos(a), math.sin(a), 0))
        u = V((-math.sin(a), math.cos(a), 0))
        B.plate([top, top + d * .05 - u * .045 + V((0, 0, .03)), top + d * .085 + V((0, 0, .055)), top + d * .05 + u * .045 + V((0, 0, .03))], '#e2452f' if k % 2 else '#c9301f', 'root', .006)
    B.ell(top + V((0, 0, .02)), .020, '#241726', 'root', 6, 4)
done(B, 'poppy', ao=.3, ao_dist=.08)

# İznik lalesi
B = Builder(5)
B.loft([dict(p=(0, 0, -.02), r=.013), dict(p=(.01, 0, .25), r=.011), dict(p=(0, 0, .42), r=.010)], 5, '#3f8f6a')
for s in (1, -1):
    B.loft([dict(p=(.01 * s, 0, .02), r=(.030, .006)), dict(p=(.09 * s, .01, .16), r=(.036, .006)), dict(p=(.14 * s, .02, .32), r=(.018, .004)), dict(p=(.13 * s, .02, .42), r=(.002, .002))], 4, '#2f7d5c', ref=(0, 1, 0))
for k in range(6):
    a = k * math.pi / 3
    d = V((math.cos(a), math.sin(a), 0))
    o = .012 if k % 2 else 0
    B.loft([dict(p=V((0, 0, .41)) + d * .012, r=(.020, .008)), dict(p=V((0, 0, .47)) + d * (.048 + o), r=(.036, .009)), dict(p=V((0, 0, .55)) + d * (.046 + o), r=(.030, .008)), dict(p=V((0, 0, .66 - .03 * (k % 2))) + d * (.030 + o * 2.6), r=(.002, .002))], 4, CORAL if k % 2 else '#a82a1f', ref=V((-math.sin(a), math.cos(a), 0)))
done(B, 'tulip', ao=.4, ao_dist=.1)

# fener direği
B = Builder(6)
B.loft([dict(p=(0, 0, 0), r=.13), dict(p=(0, 0, .10), r=.12), dict(p=(0, 0, .14), r=.05), dict(p=(0, 0, 1.0), r=.040), dict(p=(0, 0, 1.92), r=.034)], 7, '#5a4038')
B.loft([dict(p=(0, 0, 1.86), r=.026), dict(p=(.16, 0, 2.02), r=.024), dict(p=(.34, 0, 1.98), r=.020), dict(p=(.38, 0, 1.90), r=.012)], 6, '#5a4038')
B.loft([dict(p=(.38, 0, 1.90), r=.006), dict(p=(.38, 0, 1.80), r=.006)], 4, '#2b2230')
B.loft([dict(p=(.38, 0, 1.81), r=.020), dict(p=(.38, 0, 1.75), r=.125, c=GOLD), dict(p=(.38, 0, 1.73), r=.110)], 6, '#2b2230')
B.loft([dict(p=(.38, 0, 1.73), r=.082), dict(p=(.38, 0, 1.60), r=.098), dict(p=(.38, 0, 1.47), r=.072)], 6, '#ffb74a', m=1)
for k in range(6):
    a = 2 * math.pi * k / 6
    B.loft([dict(p=(.38 + math.cos(a) * r, math.sin(a) * r, z), r=.009) for z, r in ((1.73, .096), (1.60, .110), (1.47, .084))], 4, '#2b2230')
B.loft([dict(p=(.38, 0, 1.47), r=.098, c=GOLD), dict(p=(.38, 0, 1.44), r=.085), dict(p=(.38, 0, 1.38), r=.012)], 6, '#2b2230')
done(B, 'lantern', ao=.5, ao_dist=.2)

# puta: armut biçimli deri hedef, ziller
B = Builder(7)
for s in (1, -1):
    B.loft([dict(p=(.52 * s, .10, -.05), r=.045), dict(p=(.40 * s, .02, 1.05), r=.040), dict(p=(.30 * s, -.01, 1.95), r=.032)], 6, '#7a5340')
B.loft([dict(p=(0, .62, -.05), r=.045), dict(p=(0, .10, 1.80), r=.034)], 6, '#7a5340')
B.loft([dict(p=(-.44, .0, 1.86), r=.034), dict(p=(.44, .0, 1.86), r=.034)], 6, '#7a5340')


def pear(k, y, c, th):
    pts = []
    for j in range(16):
        a = 2 * math.pi * j / 16
        x, z = math.cos(a), math.sin(a)
        w = .43 - .17 * max(0, z) ** 1.2
        pts.append(V((x * w * k, y, 1.18 + z * .56 * k)))
    B.plate(pts[::-1], c, 'root', th, n=(0, -1, 0))


pear(1.0, -.075, '#8a5a3c', .10)
pear(.93, -.130, CREAM, .02)
pear(.74, -.142, COBALT, .02)
pear(.54, -.154, CREAM, .02)
pear(.34, -.166, CORAL, .02)
B.ell((0, -.180, 1.18), (.055, .02, .055), GOLD, 'root', 8, 4)
for k in range(5):
    x = -.30 + .15 * k
    B.ell((x, -.10, .66 - .05 * (1 - abs(x) * 2)), (.034, .034, .042), GOLD, 'root', 6, 4)
B.tuft((-.44, 0, 1.86), (-.4, 0, 1), .22, .040, CORAL, '#ff8a6a', 'root', 4, flat=.4)
B.tuft((.44, 0, 1.86), (.4, 0, 1), .22, .040, TURQ, '#8ae0d8', 'root', 4, flat=.4)
done(B, 'puta', ao=.6, ao_dist=.35)

# menzil taşı (rekor taşı)
B = Builder(8)
M, MD = '#efe6da', '#cdbfb6'
B.loft([dict(p=(0, 0, -.10), r=.48), dict(p=(0, 0, .10), r=.46), dict(p=(0, 0, .11), r=.38), dict(p=(0, 0, .26), r=.36)], 8, MD, phase=math.pi / 8)
B.loft([dict(p=(0, 0, .26), r=.23), dict(p=(0, 0, .34), r=.20), dict(p=(0, 0, 1.70), r=.165), dict(p=(0, 0, 1.76), r=.21), dict(p=(0, 0, 1.82), r=.21)], 8, M, phase=math.pi / 8)
B.loft([dict(p=(0, 0, 1.82), r=.13), dict(p=(0, 0, 1.90), r=.11), dict(p=(0, 0, 1.98), r=.20), dict(p=(0, 0, 2.12), r=.23), dict(p=(0, 0, 2.24), r=.16), dict(p=(0, 0, 2.32), r=.03)], 10, M, wobble=lambda i, j, th: 1 + .06 * (1 if j % 2 else -1) * (i in (2, 3, 4)))
B.box((0, -.176, 1.02), (.20, .02, .92), TURQ, 'root')
B.box((0, -.187, 1.02), (.165, .012, .86), M, 'root')
for k in range(6):
    B.box((B.rng.uniform(-.01, .01), -.194, 1.38 - k * .145), (.115 - .02 * (k % 2), .008, .030), GOLD if k == 0 else COBALT_D, 'root')
done(B, 'stone', ao=.6, ao_dist=.35)

# sıcak hava balonu
for nm, cs in (('balloon1', (CORAL, CREAM)), ('balloon2', (TURQ, CREAM)), ('balloon3', (COBALT, GOLD))):
    B = Builder(9)
    N = 12
    prof = [(1.05, .16), (1.35, .42), (1.85, .80), (2.45, 1.02), (3.05, 1.00), (3.55, .74), (3.86, .36), (3.96, .06)]
    R = [[B.vert((math.cos(2 * math.pi * j / N) * r, math.sin(2 * math.pi * j / N) * r, z), CREAM, 'root') for j in range(N)] for z, r in prof]
    for i in range(len(R) - 1):
        for j in range(N):
            c = cs[j % 2] if i != 3 else cs[(j + 1) % 2]
            B.face((R[i][j], R[i][(j + 1) % N], R[i + 1][(j + 1) % N], R[i + 1][j]), c, 0)
    B.face(R[-1], cs[0])
    for a in range(4):
        x, y = math.cos(a * math.pi / 2 + .78), math.sin(a * math.pi / 2 + .78)
        B.loft([dict(p=(x * .13, y * .13, .36), r=.010), dict(p=(x * .17, y * .17, 1.07), r=.010)], 3, '#4a3530')
    B.box((0, 0, .22), (.30, .30, .28), '#a9733f', 'root', taper=1.12)
    B.ell((0, 0, .98), (.07, .07, .16), '#ffb347', 'root', 6, 4, m=1)
    done(B, nm, ao=0, jitter=.03)

# güvercin (kanatlar |x| ile çırpılır)
B = Builder(10)
B.loft([dict(p=(0, .20, .0), r=(.050, .010)), dict(p=(0, .10, .0), r=(.035, .028)), dict(p=(0, .0, .0), r=(.050, .046)), dict(p=(0, -.09, .02), r=(.036, .036)), dict(p=(0, -.14, .05), r=(.028, .028)), dict(p=(0, -.19, .04), r=(.004, .004))], 6, '#d9d4e2', ref=(1, 0, 0))
for s in (1, -1):
    B.plate([(.02 * s, -.05, .02), (.17 * s, -.09, .02), (.36 * s, .02, .02), (.18 * s, .06, .02), (.02 * s, .08, .02)][::s], '#b9b3cc', 'root', .006, n=(0, 0, 1))
done(B, 'pigeon', ao=0, jitter=.02)

export(out, 'props.glb')
if PREVIEW:
    xs = {'poplar': -5.2, 'grass': -4.0, 'poppy': -3.4, 'tulip': -2.8, 'lantern': -2.2, 'puta': -.8, 'stone': .5, 'balloon1': 2.0, 'balloon2': 4.2, 'pigeon': 5.6}
    show = [o for o in out if o.name in xs]
    for o in out:
        if o.name not in xs:
            o.hide_render = True
    for o in show:
        o.location.x = xs[o.name]
        if o.name in ('grass', 'poppy', 'tulip', 'pigeon'):
            o.scale = (2, 2, 2)
    # parent'sız kopyalar için konumu mesh'e işle
    for o in show:
        o.data.transform(Matrix.Translation((o.location.x, 0, .6 if o.name == 'pigeon' else 0)) @ Matrix.Diagonal((*o.scale, 1)))
        o.location = (0, 0, 0)
        o.scale = (1, 1, 1)
    preview(show, 'props', angles=(0,), size=12, gap=1.02, cam_h=.22, res=(1200, 560), pitch=6)
