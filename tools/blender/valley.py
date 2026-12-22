"""Vadi: Kapadokya benzeri tüf vadi, peribacaları, uzak kale kaya ve okçunun durduğu taş teras.

Blender ekseni: +Y vadinin derini (three.js -Z). Düşmanlar +Y'den gelir, teras y<1.2'dedir.
Yükseklik fonksiyonu public/models/valley.json olarak da yazılır (düşmanlar zemine basar).
"""
import json, os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from wa_lib import *

T0, T1, T2, T3 = hexc('#f3cfa6'), hexc('#e7ad8a'), hexc('#d88f79'), hexc('#bf7672')
CAP, CAP_L = hexc('#6f4f5c'), hexc('#9c7277')
SAND, GRASS, GRASS2, EARTH = hexc('#e6c396'), hexc('#a8a45f'), hexc('#cbb066'), hexc('#c98d6f')
rnd = random.Random(41)


def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def path_x(y):
    return 1.8 + 2.4 * math.sin(y * .085 + .4) * ss(6, 28, y)


def height(x, y):
    fl = -1.9 + 1.1 * ss(16, 60, y) + 3.0 * ss(58, 115, y)
    d = abs(x - path_x(y))
    w = 8.2 - 1.8 * ss(10, 50, y)
    side = max(0.0, d - w)
    und = .07 * math.sin(x * .9 + y * .5) + .06 * math.sin(y * .8 - x * .35)
    wall = 5.6 * (1 - math.exp(-side * .115)) * (.78 + .22 * math.sin(y * .19 + (2.0 if x > 0 else 0)))
    rough = ss(0, 5, side) * (.45 * math.sin(x * .7 + y * .33) + .35 * math.sin(y * .62 - x * .41 + 1.3))
    return fl + und + wall + rough


def strata(z, k=0.0, seed=0.0):
    """yüksekliğe göre tüf katmanları"""
    b = .5 + .5 * math.sin(z * 1.55 + seed + .6 * math.sin(z * .6 + seed * 2))
    base = mix(T1, T2, b)
    base = mix(base, T0, ss(2.5, 11, z) * .65)
    if math.sin(z * 4.3 + seed * 3) > .82:
        base = mix(base, T3, .55)
    return scale(base, 1 + k)


def window(B, p, nrm, w, h, lit, frame=True):
    """yüzeye gömülü kemerli pencere"""
    n = V((nrm.x, nrm.y, 0)).normalized()
    u = V((0, 0, 1)).cross(n)
    pts = [(-w, 0), (w, 0), (w, h * .6), (w * .62, h * .9), (0, h), (-w * .62, h * .9), (-w, h * .6)]
    if frame:
        B.plate([p + n * .03 + u * (a * 1.45) + V((0, 0, b * 1.16 - .05)) for a, b in pts], '#f6e6cd', 'root', .10, n=n)
    B.plate([p + n * .085 + u * a + V((0, 0, b)) for a, b in pts], '#ffb347' if lit else '#3a2238', 'root', .02, m=1 if lit else 0, n=n)


def chimney(B, x, y, h, r, cap=True, win=0, dov=False, seed=None, z0=None, lean=None):
    s = seed if seed is not None else rnd.random() * 9
    z0 = height(x, y) - .8 if z0 is None else z0
    lx, ly = lean or (rnd.uniform(-.06, .06), rnd.uniform(-.05, .05))
    n = 11
    prof = [(0, 1.30), (.08, 1.12), (.22, .92), (.40, .74), (.58, .60), (.74, .47), (.86, .36), (.93, .30)]
    rings, secs = [], []
    ph = [rnd.random() * 6.28 for _ in range(4)]

    def rad(t, th):
        base = 0
        for (a, ra), (b, rb) in zip(prof, prof[1:]):
            if a <= t <= b:
                base = ra + (rb - ra) * (t - a) / (b - a)
        base = base or prof[-1][1]
        return r * base * (1 + .13 * math.sin(th * 2 + ph[0] + t * 2) + .08 * math.sin(th * 3 + ph[1] - t * 5) + .05 * math.sin(th * 5 + ph[2]))
    lv = [0, .07, .16, .27, .38, .50, .61, .72, .82, .93]
    for t in lv:
        c = V((x + lx * h * t, y + ly * h * t, z0 + h * t))
        rings.append([B.vert(c + V((math.cos(2 * math.pi * j / n) * rad(t, 2 * math.pi * j / n), math.sin(2 * math.pi * j / n) * rad(t, 2 * math.pi * j / n), rnd.uniform(-.05, .05) * h * .25 * (0 < t < .9))), strata(z0 + h * t, 0, s), 'root') for j in range(n)])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            j2 = (j + 1) % n
            B.face((a[j], a[j2], b[j2]) if (j % 2) else (a[j], a[j2], b[j]))
            B.face((a[j], b[j2], b[j]) if (j % 2) else (a[j2], b[j2], b[j]))
    top = V((x + lx * h * .93, y + ly * h * .93, z0 + h * .93))
    rt = r * .30
    if cap:
        k = rnd.uniform(1.5, 2.0)
        tl = (rnd.uniform(-.14, .14), rnd.uniform(-.14, .14), 0)
        M = B.mark()
        B.loft([dict(p=(0, 0, -.10 * r), r=rt * .95, c=CAP), dict(p=(0, 0, .02 * r), r=rt * k, c=CAP), dict(p=(0, 0, .20 * r), r=rt * k * 1.02, c=CAP_L), dict(p=(0, 0, .42 * r), r=rt * k * .72, c=CAP_L), dict(p=(0, 0, .56 * r), r=rt * k * .25, c=CAP_L)], 9, CAP, wobble=lambda i, j, th: 1 + .10 * math.sin(j * 2.4 + s * 3 + i * .7))
        B.move(M, Matrix.Translation(top) @ Euler(tl).to_matrix().to_4x4())
    else:
        B.loft([dict(p=top, r=rt, c=strata(top.z, 0, s)), dict(p=top + V((0, 0, h * .07)), r=rt * .3, c=strata(top.z + 1, .05, s))], n, strata(top.z, 0, s))
    for k in range(win):
        a = -math.pi / 2 + rnd.uniform(-.85, .85)
        t = .12 + .62 * (k + rnd.random() * .5) / max(1, win)
        rr = rad(t, a % (2 * math.pi))
        p = V((x + lx * h * t + math.cos(a) * rr, y + ly * h * t + math.sin(a) * rr, z0 + h * t))
        window(B, p, V((math.cos(a), math.sin(a), 0)), .20 if t < .2 else .15, .62 if t < .2 else .42, rnd.random() < .72)
    if dov:  # güvercinlik: küçük göz dizisi
        a = -math.pi / 2 + rnd.uniform(-.4, .4)
        for q in range(3):
            t = .60 + q * .045
            for u in range(4):
                aa = a + (u - 1.5) * .20 / max(.6, r * .4)
                rr = rad(t, aa % (2 * math.pi)) + .02
                p = V((x + lx * h * t + math.cos(aa) * rr, y + ly * h * t + math.sin(aa) * rr, z0 + h * t))
                d = V((math.cos(aa), math.sin(aa), 0))
                uu = V((0, 0, 1)).cross(d)
                B.plate([p + d * .03 - uu * .07, p + d * .03 + uu * .07, p + d * .03 + uu * .07 + V((0, 0, .15)), p + d * .03 - uu * .07 + V((0, 0, .15))], '#3a2238', 'root', .02, n=d)


def boulder(B, x, y, r, z=None, c=None, sq=.7):
    z = height(x, y) if z is None else z
    s = rnd.random() * 9
    m = B.mark()
    B.ell((x, y, z + r * .22), (r, r * rnd.uniform(.8, 1.1), r * sq), c or strata(z + 1, 0, s), 'root', 7, 4, rot=(rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), rnd.random() * 6))
    B.jitter(m, r * .12)


def terrain():
    """Üçgen ağ: yakında sık, uzakta seyrek"""
    B = Builder(2)
    ys, y = [], 1.0
    while y < 122:
        ys.append(y)
        y += .85 + y * .022
    xs = []
    for i in range(-34, 35):
        u = i / 34
        xs.append(1.5 + 13 * u + 40 * u ** 3)
    idx = []
    for a, yy in enumerate(ys):
        row = []
        for b, xx in enumerate(xs):
            j = .24 + .010 * yy
            px, py = xx + rnd.uniform(-j, j), yy + rnd.uniform(-j, j) * .8
            row.append(B.vert((px, py, height(px, py)), GRASS, 'root'))
        idx.append(row)
    for a in range(len(ys) - 1):
        for b in range(len(xs) - 1):
            q = (idx[a][b], idx[a][b + 1], idx[a + 1][b + 1], idx[a + 1][b])
            tris = ((q[0], q[1], q[2]), (q[0], q[2], q[3])) if (a + b) % 2 else ((q[0], q[1], q[3]), (q[1], q[2], q[3]))
            for t in tris:
                P = [B.v[i] for i in t]
                c = (P[0] + P[1] + P[2]) / 3
                n = (P[1] - P[0]).cross(P[2] - P[0]).normalized()
                d = abs(c.x - path_x(c.y))
                pw = 2.5 + .5 * math.sin(c.y * .4) - .8 * ss(20, 60, c.y)
                g = mix(GRASS, GRASS2, .5 + .5 * math.sin(c.x * .5 + c.y * .23) * math.cos(c.y * .17 - c.x * .2))
                f = mix(SAND, g, ss(pw - .5, pw + 1.6, d))
                f = mix(f, EARTH, .30 * ss(.3, .9, .5 + .5 * math.sin(c.x * 1.3 - c.y * .9)))
                f = mix(f, strata(c.z, 0, 1.3), ss(.93, .72, n.z) if n.z < .93 else 0)
                B.face(t, f)
    return B


def rocks():
    B = Builder(9)
    L = [(-10.6, 13, 6.0, 1.8, 1, 4, 0), (-14.2, 19, 8.2, 2.4, 1, 6, 1), (-9.8, 23.5, 4.6, 1.35, 1, 2, 0), (-16.5, 28, 9.4, 2.7, 1, 7, 1), (-10.8, 33, 5.6, 1.6, 1, 3, 0), (-20, 37, 11.5, 3.3, 0, 8, 1), (-13.5, 43, 7.2, 2.0, 1, 3, 1), (-9.6, 51, 5.0, 1.4, 1, 2, 0),
         (14.6, 11.5, 6.8, 2.0, 1, 5, 0), (18.6, 18, 9.0, 2.7, 1, 7, 1), (13.9, 23, 4.8, 1.4, 1, 2, 0), (20.6, 28, 10.6, 3.0, 0, 8, 1), (15.0, 33, 6.0, 1.7, 1, 3, 1), (23, 40, 12, 3.5, 1, 8, 0), (15.2, 45, 6.4, 1.8, 1, 3, 0), (12.6, 54, 5.0, 1.4, 1, 1, 0),
         (-17.4, 10.5, 8.0, 2.4, 1, 5, 1), (23.5, 10, 8.8, 2.7, 0, 5, 1)]
    for x, y, h, r, cap, win, dov in L:
        chimney(B, x, y, h, r, bool(cap), win, bool(dov))
        if h > 8 and rnd.random() < .8:  # ikiz külah
            a = rnd.random() * 6.28
            chimney(B, x + math.cos(a) * r * 1.15, y + math.sin(a) * r * .9, h * rnd.uniform(.45, .65), r * .62, True, 1, False)
    for _ in range(34):  # uzaklar
        y = rnd.uniform(54, 104)
        s = 1 if rnd.random() < .5 else -1
        x = path_x(y) + s * rnd.uniform(11 + y * .06, 18 + y * .42)
        h = rnd.uniform(5, 10.5)
        chimney(B, x, y, h, h * rnd.uniform(.20, .27), rnd.random() < .75, rnd.choice((0, 1, 2)), False)
    for _ in range(46):
        y = rnd.uniform(3, 60)
        s = 1 if rnd.random() < .5 else -1
        x = path_x(y) + s * rnd.uniform(5.4, 12)
        boulder(B, x, y, rnd.uniform(.18, .75))
    for _ in range(26):  # yol kenarı çakılları
        y = rnd.uniform(3, 40)
        x = path_x(y) + (1 if rnd.random() < .5 else -1) * rnd.uniform(2.6, 4.6)
        boulder(B, x, y, rnd.uniform(.07, .18))
    return B


def castle():
    """Uzaktaki kale kaya (Uçhisar'a selam)"""
    B = Builder(17)
    cx, cy = -17.0, 118.0
    for dx, dy, h, r in ((0, 0, 23, 9.5), (-7, -2, 15, 7), (7, 1, 17, 7), (2.4, -4, 20, 6), (-3.2, -4, 18.5, 5.6), (12, -3, 11, 5.5), (-12.5, -4, 10, 5.5)):
        chimney(B, cx + dx, cy + dy, h, r, False, 0, False, z0=0, lean=(0, 0))
    for k in range(60):
        a = rnd.uniform(-1.0, 1.0)
        z = rnd.uniform(4.5, 17)
        w = 9.4 * (1 - z / 27)
        p = V((cx + math.sin(a) * w * 1.1, cy - 8.6 + z * .22 - math.cos(a) * 1.2, z))
        window(B, p, V((math.sin(a) * .5, -1, 0)), .26, .78, rnd.random() < .7, False)
    return B


def ridges():
    """Ufuk platoları"""
    B = Builder(19)
    for y, zt, amp, c, sd in ((150, 8.5, 2.2, '#d39a86', 1.0), (190, 13.5, 3.2, '#b98a98', 2.4), (240, 20, 5, '#a08bab', 4.1)):
        cl = hexc(c)
        prev = None
        n = 46
        for i in range(n + 1):
            x = (i / n - .5) * y * 2.1
            zt2 = zt + amp * (math.sin(i * .55 + sd) + .6 * math.sin(i * 1.27 + sd * 2)) * .7
            zt2 = round(zt2 / 2.2) * 2.2 if i % 5 else zt2
            t = B.vert((x + rnd.uniform(-2, 2), y + rnd.uniform(-3, 3), zt2), cl, 'root')
            m = B.vert((x + rnd.uniform(-2, 2), y - 9 + rnd.uniform(-3, 3), zt2 * .45), scale(cl, .92), 'root')
            b = B.vert((x, y - 22, -4), scale(cl, .85), 'root')
            if prev:
                for (a0, a1), (b0, b1) in (((prev[0], prev[1]), (t, m)), ((prev[1], prev[2]), (m, b))):
                    B.face((a1, b1, b0))
                    B.face((a1, b0, a0))
            prev = (t, m, b)
    return B


def terrace():
    """Okçunun durduğu teras: yassı taşlar, kırık korkuluk, kilim"""
    B = Builder(23)
    # ana kaya
    out = []
    for i in range(26):
        t = i / 25
        x = -8.4 + 15.6 * t
        y = 1.15 + .30 * math.sin(t * 9) + .22 * math.sin(t * 23 + 1) - 2.4 * ss(.86, 1, t) - 1.0 * ss(.10, 0, t)
        out.append((x, y))
    for lv, (z, dy, c) in enumerate(((-.02, 0, T0), (-.40, .14, T1), (-1.0, .02, T2), (-1.7, .30, T1), (-3.4, .55, T2))):
        row = [B.vert((x + rnd.uniform(-.08, .08) * (lv > 0), y + dy + rnd.uniform(-.12, .12) * (lv > 0), z + rnd.uniform(-.06, .06) * (lv > 0)), c, 'root') for x, y in out]
        if lv:
            for a in range(len(out) - 1):
                B.face((prev[a + 1], prev[a], row[a], row[a + 1]), mix(c, T3, .25 * rnd.random()))
        else:
            edge = row
        prev = row
    # üst yüz: düzensiz döşeme taşları
    base = [B.vert((x, -14, -.05), T1, 'root') for x, _ in out]
    top = [B.vert((x, y, -.05), T1, 'root') for x, y in out]
    for a in range(len(out) - 1):
        B.face((base[a], base[a + 1], top[a + 1], top[a]), scale(T2, .78))
    yy = 1.0
    row = 0
    while yy > -13:
        d = rnd.uniform(.62, .95)
        xx = -8.3 + (row % 2) * .4
        while xx < 7.0:
            w = rnd.uniform(.7, 1.35)
            lim = min(y for x, y in out if abs(x - (xx + w / 2)) < .9) if any(abs(x - (xx + w / 2)) < .9 for x, _ in out) else 0
            y1 = min(yy, lim - .04)
            y0 = yy - d
            if y1 - y0 > .22 and xx + w < 7.05:
                g = .035
                zt = rnd.uniform(-.012, .012)
                c = mix(mix(T0, T1, rnd.random()), hexc('#cfc0b4'), .35 * rnd.random())
                pts = [(xx + g, y0 + g), (xx + w - g, y0 + g + rnd.uniform(0, .05)), (xx + w - g - rnd.uniform(0, .06), y1 - g), (xx + g + rnd.uniform(0, .06), y1 - g - rnd.uniform(0, .05))]
                if not (-1.25 < xx + w / 2 < 1.25 and -1.35 < (y0 + y1) / 2 < .95):
                    zt += rnd.uniform(0, .02)
                a = [B.vert((x, y, zt), c, 'root') for x, y in pts]
                b = [B.vert((x, y, -.09), scale(c, .7), 'root') for x, y in pts]
                B.face(a, c)
                for k in range(4):
                    B.face((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]), scale(c, .8))
            xx += w
        yy -= d
        row += 1
    # kırık korkuluk (kenar taşları): ortası açık
    for x, y in out:
        if -8.2 < x < -2.6 or 4.4 < x < 6.6:
            h = rnd.uniform(.26, .60) * (1.25 if x < 0 else 1)
            B.box((x + rnd.uniform(-.05, .05), y - .30, h / 2 - .02), (.58, .42, h), mix(T0, T1, rnd.random()), 'root', rot=(0, 0, rnd.uniform(-.12, .12)), taper=.90, bev=.05)
    # testi, ok sepeti, minder
    def pot(x, y, k, c, c2):
        B.loft([dict(p=(x, y, 0), r=.10 * k), dict(p=(x, y, .10 * k), r=.17 * k), dict(p=(x, y, .24 * k), r=.19 * k, c=c2), dict(p=(x, y, .30 * k), r=.17 * k), dict(p=(x, y, .40 * k), r=.08 * k), dict(p=(x, y, .48 * k), r=.07 * k, c=c2), dict(p=(x, y, .52 * k), r=.10 * k)], 9, c, 'root')
    pot(-2.95, .10, 1.0, '#c9764f', '#f1e4c9')
    pot(-3.32, -.22, .72, '#1fa89f', '#f1e4c9')
    pot(-2.72, -.42, .52, '#c9764f', '#8d2a22')
    bx, by = -2.05, .22
    B.loft([dict(p=(bx, by, 0), r=.17), dict(p=(bx, by, .20), r=.21, c='#8a5a34'), dict(p=(bx, by, .24), r=.21), dict(p=(bx, by, .42), r=.23, c='#8a5a34'), dict(p=(bx, by, .47), r=.24)], 10, '#c08a50', 'root')
    for k in range(9):
        a = k * 2.4
        r = .13 * math.sqrt(k / 9)
        q0, q1 = V((bx + math.cos(a) * r, by + math.sin(a) * r, .10)), V((bx + math.cos(a) * r * 2.2, by + math.sin(a) * r * 2.2, .92 + .10 * math.sin(k * 3)))
        B.loft([dict(p=q0, r=.008), dict(p=q1, r=.008)], 4, '#cfa169', 'root')
        cc = ('#f1e4c9', '#1fa89f', '#cf3f2c')[k % 3]
        for e in (0, math.pi / 2):
            u = V((math.cos(e + k), math.sin(e + k), 0)) * .034
            dn = (q1 - q0).normalized()
            B.plate([q1 - dn * .16, q1 - dn * .13 + u, q1 - dn * .02 + u, q1, q1 - dn * .02 - u, q1 - dn * .13 - u], cc, 'root', .004)
    # kilim
    KZ = .030
    def quad(cx, cy, w, h, c, z=0.0, rot=0.0):
        r = Euler((0, 0, rot)).to_matrix()
        P = [r @ V((a * w / 2, b * h / 2, 0)) + V((cx, cy, KZ + z)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        B.face([B.vert(p, c, 'root') for p in P], c)
    m = B.mark()
    W, H = 2.35, 1.45
    B.box((0, 0, KZ / 2 - .004), (W, H, KZ), '#8d2a22', 'root')
    quad(0, 0, W - .02, H - .02, '#1f3f7d', .002)
    quad(0, 0, W - .20, H - .20, '#f1e4c9', .004)
    quad(0, 0, W - .27, H - .27, '#c63b2b', .006)
    for k in range(11):
        for s in (1, -1):
            quad(-1.02 + k * .204, s * (H / 2 - .055), .062, .062, '#e7a93f', .008, math.pi / 4)
    for k in range(3):
        cx = -.66 + k * .66
        for sz, c, z in ((.50, '#1f3f7d', .008), (.38, '#f1e4c9', .010), (.27, '#1fa89f', .012), (.13, '#e7a93f', .014)):
            quad(cx, 0, sz, sz, c, z, math.pi / 4)
        for s in (1, -1):
            quad(cx + .33 * (1 if k < 2 else 0) if k < 2 else cx, s * .36, .13, .13, '#f1e4c9', .009, math.pi / 4)
    for s in (1, -1):
        for k in range(15):
            y = -H / 2 + .05 + k * (H - .1) / 14
            B.tuft((s * W / 2, y, .014), (s, rnd.uniform(-.2, .2), -.05), .13, .018, '#f1e4c9', '#e4cfa6', 'root', 3, flat=.4)
    B.move(m, Matrix.Translation((0, -.12, 0)) @ Euler((0, 0, -.16)).to_matrix().to_4x4())
    return B


part = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'all'
reset()
objs = []
if part in ('all', 'valley'):
    bt, br = terrain(), rocks()
    rk = (list(br.v), [list(f) for f in br.f])
    a = [finish(bt, 'terrain', ao=.85, ao_dist=3.2, rays=12, jitter=.05, ground=False, extra=rk),
         finish(br, 'rocks', ao=.70, ao_dist=2.2, rays=12, jitter=.06, ground=False, extra=(list(bt.v), [list(f) for f in bt.f]))]
    export(a, 'valley.glb')
    objs += a
if part in ('all', 'terrace'):
    rnd.seed(41)  # tek başına da birlikte de aynı sonuç çıksın
    a = [finish(castle(), 'castle', ao=.5, ao_dist=7, rays=8, jitter=.05, ground=False),
         finish(ridges(), 'ridges', ao=0, jitter=.05, ground=False),
         finish(terrace(), 'terrace', ao=.8, ao_dist=.55, rays=16, jitter=.05, ground=False)]
    export(a, 'terrace.glb')
    objs += a
grid = dict(x0=-14, y0=0, dx=1, dy=1, nx=33, ny=80)
grid['h'] = [round(height(grid['x0'] + i, grid['y0'] + j), 3) for j in range(grid['ny']) for i in range(grid['nx'])]
grid['path'] = [round(path_x(j), 3) for j in range(grid['ny'])]
with open(os.path.join(ROOT, 'public', 'models', 'valley.json'), 'w') as f:
    json.dump(grid, f, separators=(',', ':'))

if PREVIEW and part == 'all':
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    b.inputs[0].default_value = (*hexc('#8d8fc0'), 1); b.inputs[1].default_value = .8
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 4.5; l.color = hexc('#ffc58a'); l.angle = .02
    lo = bpy.data.objects.new('s', l); sc.collection.objects.link(lo)
    d = V((-.42, -1, -.34)).normalized()
    lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = d.to_track_quat('-Z', 'Y')
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(32); cam.clip_end = 600
    co.location = (2.5, -9.6, 3.1)
    t = V((1.6, 16, .1)) - V(co.location)
    co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = t.to_track_quat('-Z', 'Y')
    sc.camera = co
    sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 8
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(PREVIEW, 'valley.png')
    bpy.ops.render.render(write_still=True)
