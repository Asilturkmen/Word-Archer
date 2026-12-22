"""Okçu: kürk kenarlı börk, firuze atkı, kobalt kaftan, bel kuşağı, sadak + ayrı yay (gerilme morph'lu) ve ok."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

COBALT, COBALT_D = '#28508f', '#1b3768'
CREAM, FUR, FUR_T = '#f1e4c9', '#4a2f27', '#b9774a'
CORAL, CORAL_D = '#cf3f2c', '#97291f'
TURQ, TURQ_D = '#1fa89f', '#147a78'
GOLD, SKIN, HAIR = '#e7a93f', '#dfa47c', '#2b1d22'
LEATHER, BOOT, PANT = '#7b4a30', '#643a27', '#3a3350'


def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def body():
    B = Builder(3)
    # ── bacaklar: şalvar + çizme ──
    for s, L in ((1, 'L'), (-1, 'R')):
        U, D, F = f'legU_{L}', f'legL_{L}', f'foot_{L}'
        x = .098 * s
        B.loft([
            dict(p=(x * .9, .0, .90), r=(.105, .115), w='hips'),
            dict(p=(x, .0, .76), r=(.118, .125), w=U),
            dict(p=(x * 1.04, .0, .60), r=(.112, .118), w=U),
            dict(p=(x * 1.05, -.005, .49), r=(.092, .100), w={U: .5, D: .5}),
            dict(p=(x * 1.05, -.005, .41), r=(.074, .078), w=D),
        ], 8, PANT, phase=math.pi / 8)
        B.loft([
            dict(p=(x * 1.05, .0, .11), r=(.060, .070), w={D: .5, F: .5}),
            dict(p=(x * 1.05, .006, .22), r=(.064, .072), w=D),
            dict(p=(x * 1.05, .004, .34), r=(.080, .086), w=D),
            dict(p=(x * 1.05, .0, .43), r=(.092, .096), w=D, c=CORAL),
            dict(p=(x * 1.05, .0, .465), r=(.094, .098), w=D, c=CORAL),
        ], 8, BOOT, phase=math.pi / 8)
        B.loft([
            dict(p=(x * 1.05, .085, .055), r=(.045, .045), n=(0, -1, 0)),
            dict(p=(x * 1.07, .03, .070), r=(.060, .068), n=(0, -1, 0)),
            dict(p=(x * 1.12, -.06, .058), r=(.062, .056), n=(0, -1, 0)),
            dict(p=(x * 1.18, -.145, .046), r=(.055, .042), n=(0, -1, 0)),
            dict(p=(x * 1.20, -.205, .058), r=(.030, .026), n=(0, -1, .5)),
            dict(p=(x * 1.20, -.225, .095), r=(.010, .010), n=(0, -.2, 1)),
        ], 8, BOOT, w=F, ref=(1, 0, 0), phase=math.pi / 8)

    # ── kaftan ──
    def skirt(p):
        t = smooth(.88, .46, p.z)
        side = smooth(-.09, .09, p.x)
        return {'hips': 1 - .62 * t, 'legU_L': .62 * t * side + 1e-4, 'legU_R': .62 * t * (1 - side) + 1e-4}
    ph = math.pi / 12
    hemz = lambda i, j, th: (1 + .035 * (1 if j % 2 else -1), (0, 0, .012 * (1 if j % 2 else -1)))
    B.loft([
        dict(p=(0, .012, .43), r=(.285, .262), c=CREAM),
        dict(p=(0, .010, .475), r=(.278, .254), c=COBALT_D),
        dict(p=(0, .008, .60), r=(.250, .226), c=COBALT),
        dict(p=(0, .004, .74), r=(.220, .192)),
        dict(p=(0, .000, .87), r=(.186, .156)),
        dict(p=(0, .000, .93), r=(.166, .136)),
    ], 12, COBALT, w=skirt, phase=ph, caps=(False, False), skip=lambda i, j: j == 8 and i < 4,
        wobble=lambda i, j, th: hemz(i, j, th) if i < 3 else 1)
    # astar (iç yüz)
    B.loft([
        dict(p=(0, .000, .93), r=(.150, .122)),
        dict(p=(0, .006, .62), r=(.232, .208)),
        dict(p=(0, .010, .445), r=(.268, .246)),
    ], 12, CORAL_D, w=skirt, phase=ph, caps=(False, False), skip=lambda i, j: False)
    up = lambda p: {'spine': 1 - smooth(1.02, 1.18, p.z), 'chest': smooth(1.02, 1.18, p.z) + 1e-4}
    B.loft([
        dict(p=(0, .000, .92), r=(.164, .134), w='hips'),
        dict(p=(0, .000, 1.02), r=(.168, .132), w='spine'),
        dict(p=(0, -.004, 1.12), r=(.192, .142)),
        dict(p=(0, -.004, 1.21), r=(.208, .146)),
        dict(p=(0, .004, 1.285), r=(.198, .130)),
        dict(p=(0, .010, 1.335), r=(.130, .100)),
        dict(p=(0, .010, 1.375), r=(.076, .078)),
    ], 12, COBALT, w=up, phase=ph)
    # ön pat + çaprazlar (altın düğme şeritleri)
    B.plate([(-.026, -.137, .94), (.026, -.137, .94), (.030, -.151, 1.21), (.012, -.128, 1.32), (-.012, -.128, 1.32), (-.030, -.151, 1.21)], CREAM, up, .012)
    for z, y, k in ((1.23, -.150, .088), (1.165, -.150, .080), (1.10, -.146, .070), (1.04, -.140, .060)):
        B.box((0, y, z), (k * 2, .014, .016), GOLD, up, bev=0)
        for s in (1, -1):
            B.box((k * s, y + .006, z), (.022, .022, .026), GOLD, up, rot=(0, 0, math.pi / 4))
    # kuşak: üst üste iki dolam + sarkan uç
    for z, r, c in ((.915, .010, GOLD), (.955, .016, CORAL), (.995, .008, GOLD)):
        B.loft([dict(p=(0, 0, z - .024), r=(.168 + r * .6, .139 + r * .6)), dict(p=(0, 0, z), r=(.174 + r, .145 + r)), dict(p=(0, 0, z + .024), r=(.168 + r * .6, .139 + r * .6))], 12, c, w='hips' if z < .95 else 'spine', phase=ph)
    B.loft([dict(p=(.085, -.150, .93), r=(.034, .010)), dict(p=(.098, -.182, .80), r=(.040, .010)), dict(p=(.106, -.206, .68), r=(.046, .010), c=GOLD), dict(p=(.107, -.210, .655), r=(.047, .010), c=GOLD)], 4, CORAL, w=skirt, phase=math.pi / 4)
    B.ell((.080, -.158, .955), (.036, .026, .034), GOLD, 'hips', 6, 4)

    # ── kollar ──
    for s, L in ((1, 'L'), (-1, 'R')):
        U, D, H = f'armU_{L}', f'armL_{L}', f'hand_{L}'
        sh = V((.178 * s, .004, 1.278))
        d = V((.70 * s, 0, -.714)).normalized()
        q = lambda t: sh + d * t
        B.loft([
            dict(p=q(-.055), r=(.050, .060), w='chest'),
            dict(p=q(-.01), r=(.082, .088), w={'chest': .5, U: .5}),
            dict(p=q(.07), r=(.078, .080)),
            dict(p=q(.17), r=(.076, .078)),
            dict(p=q(.235), r=(.088, .090), w={U: .75, D: .25}, c=CREAM),
            dict(p=q(.262), r=(.092, .094), w={U: .65, D: .35}, c=CREAM),
        ], 8, COBALT, w=U, ref=(0, 1, 0), phase=math.pi / 8)
        B.loft([
            dict(p=q(.20), r=(.054, .056), w=U),
            dict(p=q(.275), r=(.052, .054), w={U: .5, D: .5}),
            dict(p=q(.35), r=(.050, .052)),
            dict(p=q(.44), r=(.043, .046)),
            dict(p=q(.51), r=(.037, .041)),
        ], 8, CREAM, w=D, ref=(0, 1, 0), phase=math.pi / 8)
        # kolçak
        B.loft([
            dict(p=q(.335), r=(.056, .058), c=GOLD), dict(p=q(.352), r=(.058, .060), c=LEATHER),
            dict(p=q(.47), r=(.048, .051), c=GOLD), dict(p=q(.49), r=(.046, .049), c=GOLD),
        ], 8, LEATHER, w=D, ref=(0, 1, 0), phase=math.pi / 8)
        # el: yumruk (yayı/kirişi tutar)
        B.loft([
            dict(p=q(.500), r=(.034, .036)), dict(p=q(.530), r=(.040, .047)),
            dict(p=q(.575), r=(.043, .050)), dict(p=q(.606), r=(.030, .040)),
        ], 6, SKIN, w=H, ref=(0, 1, 0), e=2.8)
        tb = q(.545) + V((0, -.050, .012))
        B.loft([dict(p=tb, r=.016), dict(p=tb + d * .030 + V((0, -.014, .006)), r=.017), dict(p=tb + d * .062 + V((0, -.006, .002)), r=.011)], 5, SKIN, w=H)

    # ── baş ──
    B.loft([
        dict(p=(0, -.010, 1.385), r=(.060, .066)),
        dict(p=(0, -.022, 1.425), r=(.100, .108)),
        dict(p=(0, -.014, 1.49), r=(.127, .136)),
        dict(p=(0, -.006, 1.57), r=(.136, .142)),
        dict(p=(0, .004, 1.65), r=(.126, .134)),
        dict(p=(0, .010, 1.70), r=(.080, .090)),
    ], 12, SKIN, w='head', phase=ph, e=2.35)
    B.tuft((0, -.140, 1.560), (0, -.42, -1), .056, .021, '#d2936c', '#e6ad86', 'head', 4)  # burun
    for s in (1, -1):
        B.plate([(.022 * s, -.1500, 1.553), (.050 * s, -.1490, 1.533), (.090 * s, -.1300, 1.549), (.086 * s, -.1320, 1.574), (.050 * s, -.1495, 1.582)][::s], '#fdf3e2', 'head', .008)
        B.plate([(.036 * s, -.1555, 1.558), (.052 * s, -.1545, 1.538), (.068 * s, -.1470, 1.556), (.052 * s, -.1545, 1.578)][::s], '#1a1424', 'head', .008)
        B.plate([(.040 * s, -.1605, 1.566), (.047 * s, -.1600, 1.561), (.047 * s, -.1600, 1.572)][::s], '#ffffff', 'head', .004)
        B.box((.056 * s, -.147, 1.604), (.072, .016, .015), HAIR, 'head', rot=(0, -.16 * s, .24 * s))
        B.ell((.134 * s, .010, 1.530), (.016, .028, .036), SKIN, 'head', 6, 4)
    # saç: arka ve şakaklar
    B.loft([
        dict(p=(0, .040, 1.36), r=(.085, .070)), dict(p=(0, .040, 1.44), r=(.128, .112)),
        dict(p=(0, .030, 1.54), r=(.146, .128)), dict(p=(0, .024, 1.64), r=(.142, .128)),
    ], 10, HAIR, w='head', phase=.1)
    for k in range(9):
        a = math.pi * (.08 + .84 * k / 8)
        B.tuft((math.cos(a) * .120, .036 + math.sin(a) * .100, 1.42), (math.cos(a) * .35, .25 + .3 * math.sin(a), -1), .13 + .03 * (k % 2), .034, HAIR, '#4a3038', {'head': .8, 'neck': .2}, 4)
    for s in (1, -1):
        B.tuft((.130 * s, -.050, 1.60), (.02 * s, -.10, -1), .115, .022, HAIR, '#4a3038', 'head', 4)

    # ── atkı ──
    fold = lambda i, j, th: 1 + .035 * math.sin(th * 3 + i * 1.7)
    B.loft([
        dict(p=(0, -.002, 1.318), r=(.140, .126), w='chest'), dict(p=(0, -.004, 1.350), r=(.178, .162), w='neck', c=TURQ_D),
        dict(p=(0, -.006, 1.392), r=(.182, .168), w='neck'), dict(p=(0, -.004, 1.425), r=(.150, .146), w='neck'),
    ], 12, TURQ, phase=ph, wobble=fold)
    B.loft([
        dict(p=(0, -.008, 1.398), r=(.136, .140), w='neck', c=TURQ_D), dict(p=(0, -.016, 1.430), r=(.158, .164), w='head'),
        dict(p=(0, -.018, 1.468), r=(.152, .162), w='head'), dict(p=(0, -.012, 1.500), r=(.134, .148), w='head', c=TURQ_D),
    ], 12, TURQ, phase=ph, wobble=lambda i, j, th: 1 + .028 * math.sin(th * 2 + i * 2.1 + 1))
    B.ell((.118, .110, 1.375), (.044, .040, .046), TURQ_D, 'neck', 7, 4)  # düğüm (kuyruğu oyunda kumaş olarak uçuşur)

    # ── börk ──
    B.loft([
        dict(p=(0, .000, 1.640), r=(.150, .156)), dict(p=(0, .004, 1.72), r=(.150, .154)),
        dict(p=(.004, .020, 1.80), r=(.118, .120)), dict(p=(.010, .056, 1.880), r=(.072, .072)),
        dict(p=(.020, .115, 1.930), r=(.030, .030)),
    ], 10, CORAL, w='head', phase=.1, wobble=lambda i, j, th: 1 + (.03 if j % 2 else -.02) * (i in (1, 2, 3)))
    B.loft([dict(p=(.002, .010, 1.752), r=(.143, .147), c=GOLD), dict(p=(.002, .013, 1.772), r=(.135, .138), c=GOLD)], 10, GOLD, w='head', phase=.1)
    B.ell((.022, .138, 1.938), .024, GOLD, 'head', 6, 4)
    B.loft([
        dict(p=(0, -.002, 1.622), r=(.146, .152)), dict(p=(0, -.002, 1.640), r=(.176, .184)),
        dict(p=(0, .000, 1.684), r=(.180, .186)), dict(p=(0, .002, 1.720), r=(.150, .156)),
    ], 14, FUR, w='head')
    for ring, (z, r, ln, dz, cnt) in enumerate(((1.700, .160, .060, .20, 20), (1.675, .176, .068, -.35, 24), (1.648, .170, .060, -.95, 24))):
        for k in range(cnt):
            a = 2 * math.pi * (k + ring * .5) / cnt + B.rng.random() * .15
            c, sn = math.cos(a), math.sin(a)
            tw = .85 + B.rng.uniform(-.25, .25)
            front = max(0, -sn) ** 2
            B.tuft((c * r, sn * r * 1.03, z + .012 * front), (c - sn * tw, sn + c * tw, dz + .5 * front + B.rng.uniform(-.2, .2)), ln * B.rng.uniform(.8, 1.3), .024, mix(hexc(FUR), hexc(FUR_T), B.rng.random() * .35), FUR_T, 'head', 3, flat=.7)
    # turna teleği
    f0 = V((.150, .050, 1.70))
    pts = [f0, f0 + V((.045, .035, .10)), f0 + V((.070, .090, .21)), f0 + V((.066, .165, .31)), f0 + V((.040, .250, .375))]
    wd = [.010, .034, .040, .030, .003]
    B.loft([dict(p=p, r=(.0035, wd[i]), c=(CREAM if i < 2 else (TURQ if i == 2 else CORAL))) for i, p in enumerate(pts)], 4, CREAM, w='head', ref=(1, -.55, 0))
    B.ell(f0 + V((.004, -.006, .0)), .024, TURQ, 'head', 6, 4)

    # ── sadak (sağ kalça) ──
    M0 = B.mark()
    B.loft([
        dict(p=(0, 0, -.25), r=(.036, .056), c=GOLD), dict(p=(0, 0, -.225), r=(.042, .064), c=COBALT_D),
        dict(p=(0, 0, .02), r=(.050, .076), c=TURQ), dict(p=(0, 0, .055), r=(.052, .079), c=COBALT_D),
        dict(p=(0, 0, .17), r=(.056, .084), c=GOLD), dict(p=(0, 0, .20), r=(.060, .088), c=GOLD),
    ], 8, COBALT_D, w='hips', phase=math.pi / 8, e=3)
    B.loft([dict(p=(0, 0, .199), r=(.052, .078)), dict(p=(0, 0, .2005), r=(.051, .077))], 8, '#221a2b', w='hips', phase=math.pi / 8, e=3)
    for k, (ax, ay, h, cc) in enumerate(((-.022, -.044, .17, CREAM), (.020, -.030, .20, CORAL), (-.020, -.006, .22, TURQ), (.022, .010, .18, CREAM), (-.018, .036, .20, CORAL), (.018, .048, .16, CREAM))):
        B.loft([dict(p=(ax, ay, .10), r=.0065), dict(p=(ax * 1.2, ay * 1.1, .20 + h), r=.0065)], 4, '#c79a62', w='hips')
        for r in (0, math.pi / 2):
            u = V((math.cos(r + k), math.sin(r + k), 0)) * .024
            o = V((ax * 1.15, ay * 1.08, 0))
            z0, z1 = .20 + h - .10, .20 + h - .012
            B.plate([o - u * .4 + V((0, 0, z0)), o + u * .4 + V((0, 0, z0)), o + u + V((0, 0, z0 + .03)), o + u + V((0, 0, z1)), o - u + V((0, 0, z1)), o - u + V((0, 0, z0 + .03))], cc, 'hips', .003)
    B.move(M0, Matrix.Translation((-.262, .050, .80)) @ Euler((.42, -.13, .12)).to_matrix().to_4x4())
    B.loft([dict(p=(-.20, -.085, .925), r=(.014, .006)), dict(p=(-.262, .01, .905), r=(.014, .006)), dict(p=(-.215, .105, .93), r=(.014, .006))], 4, LEATHER, w='hips', phase=math.pi / 4)
    # pelerin tokaları
    for s in (1, -1):
        B.ell((.128 * s, -.098, 1.292), (.030, .016, .030), GOLD, 'chest', 8, 4)
    return B


BONES = [
    ('root', (0, 0, 0), (0, 0, .2), None),
    ('hips', (0, 0, .86), (0, 0, .95), 'root'),
    ('spine', (0, 0, .95), (0, 0, 1.10), 'hips'),
    ('chest', (0, 0, 1.10), (0, 0, 1.32), 'spine'),
    ('neck', (0, 0, 1.32), (0, 0, 1.40), 'chest'),
    ('head', (0, 0, 1.40), (0, 0, 1.72), 'neck'),
]
for s, L in ((1, 'L'), (-1, 'R')):
    sh, d = V((.178 * s, .004, 1.278)), V((.70 * s, 0, -.714)).normalized()
    BONES += [
        (f'armU_{L}', sh, sh + d * .27, 'chest'), (f'armL_{L}', sh + d * .27, sh + d * .52, f'armU_{L}'),
        (f'hand_{L}', sh + d * .52, sh + d * .61, f'armL_{L}'),
        (f'legU_{L}', (.095 * s, 0, .86), (.103 * s, -.004, .49), 'hips'), (f'legL_{L}', (.103 * s, -.004, .49), (.103 * s, 0, .10), f'legU_{L}'),
        (f'foot_{L}', (.103 * s, 0, .10), (.12 * s, -.16, .045), f'legL_{L}'),
    ]


def limb(pts, s):
    """(y, z, genişlik, kalınlık, renk) noktaları -> bir kol"""
    return [dict(p=(0, y, z * s), r=(w, t), c=c) for y, z, w, t, c in pts]


def bow_builder(drawn):
    B = Builder(5)
    BONE, LAC, BAND = '#f3e7cd', CORAL, GOLD
    rest = [(0, 0, .019, .017, TURQ), (.002, .055, .018, .016, BAND), (.006, .070, .019, .015, LAC), (.030, .165, .023, .012, LAC), (.072, .280, .024, .010, LAC), (.112, .385, .021, .010, BAND), (.120, .405, .019, .011, BONE), (.132, .470, .015, .012, BONE), (.112, .555, .012, .012, BONE), (.060, .635, .009, .010, LAC), (.040, .655, .007, .008, LAC)]
    full = [(0, 0, .019, .017, TURQ), (.003, .055, .018, .016, BAND), (.010, .069, .019, .015, LAC), (.058, .156, .023, .012, LAC), (.140, .246, .024, .010, LAC), (.226, .312, .021, .010, BAND), (.243, .324, .019, .011, BONE), (.298, .366, .015, .012, BONE), (.348, .432, .012, .012, BONE), (.368, .520, .009, .010, LAC), (.368, .545, .007, .008, LAC)]
    pts = full if drawn else rest
    for s in (1, -1):
        B.loft(limb(pts, s), 6, LAC, w='root', ref=(1, 0, 0), e=2.4)
    # kabza sargısı
    for k in range(5):
        z = -.040 + k * .020
        B.loft([dict(p=(0, 0, z - .009), r=(.0215, .0195)), dict(p=(0, 0, z + .009), r=(.0215, .0195))], 6, CREAM if k % 2 else TURQ_D, w='root')
    return B


def bow():
    A, D = bow_builder(False), bow_builder(True)
    ob = finish(A, 'bow', ao=.45, ao_dist=.12, ground=False, jitter=.03)
    ob.shape_key_add(name='Basis')
    k = ob.shape_key_add(name='draw')
    for i, p in enumerate(D.v):
        k.data[i].co = p
    return ob


def arrow():
    """Ucu -Y yönünde (three.js'te +Z), gezi (nock) orijinde."""
    B = Builder(6)
    B.loft([dict(p=(0, 0, 0), r=.0075), dict(p=(0, -.70, 0), r=.0075)], 5, '#cfa169', w='root')
    B.loft([dict(p=(0, .012, 0), r=.011), dict(p=(0, -.030, 0), r=.011)], 5, CORAL, w='root')
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2
        u = V((math.cos(a), 0, math.sin(a)))
        B.plate([V((0, -.035, 0)), V((0, -.20, 0)), u * .012 + V((0, -.20, 0)), u * .040 + V((0, -.12, 0)), u * .040 + V((0, -.035, 0))], (CREAM, TURQ, CREAM)[k], 'root', .004)
    B.loft([dict(p=(0, -.68, 0), r=(.012, .012), c=GOLD), dict(p=(0, -.71, 0), r=(.013, .012), c='#cfd8e0'), dict(p=(0, -.745, 0), r=(.030, .010)), dict(p=(0, -.85, 0), r=(.001, .001))], 4, '#cfd8e0', w='root', ref=(1, 0, 0))
    return finish(B, 'arrow', ao=.35, ao_dist=.08, ground=False, jitter=.03)


reset()
rig = make_rig('archer', BONES)
ob = finish(body(), 'archer', rig, ao=.85, ao_dist=.30, rays=48, jitter=.05)
bw, ar = bow(), arrow()
export([rig, ob, bw, ar], 'archer.glb')
if PREVIEW:
    bw.location = (.62, -.1, 1.0)
    ar.location = (.62, .02, 1.0)
    preview([ob, bw, ar], 'archer', angles=(0, 35, 90, 215), size=1.95, gap=.92, cam_h=.52)
