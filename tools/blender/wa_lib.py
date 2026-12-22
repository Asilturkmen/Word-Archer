"""Word Archer — küçük prosedürel modelleme kütüphanesi (Blender 5.x, arayüzsüz çalışır).

Bütün modeller kodla kurulur: kesit kesit örülen gövdeler (loft), elipsoidler, tutamlar...
Her tepe noktasının kendi rengi ve kemik ağırlığı vardır; doku dosyası kullanılmaz.
Gölge (ambient occlusion) ışın atılarak hesaplanır ve doğrudan renge işlenir.

Eksenler: Blender Z-yukarı, karakterler -Y yönüne bakar  ->  three.js'te +Z yönüne bakar.
"""
import bpy
import math
import os
import random
import sys
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'tools', 'blender', 'out')  # ham dosyalar; oyuna `npm run models` ile sıkıştırılıp girer
PREVIEW = os.environ.get('WA_PREVIEW')  # verilirse buraya önizleme resmi basılır

V = Vector


# ── renk ────────────────────────────────────────────────────
def hexc(h):
    """'#rrggbb' -> doğrusal (linear) RGB"""
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def scale(c, k):
    return tuple(max(0.0, x * k) for x in c)


def col(c):
    return hexc(c) if isinstance(c, str) else c


# ── kurucu ──────────────────────────────────────────────────
class Builder:
    """Tek bir mesh biriktirir: tepe, yüz, renk, kemik ağırlığı, malzeme."""

    def __init__(self, seed=1):
        self.v, self.vc, self.vw = [], [], []
        self.f, self.fc, self.fm = [], [], []
        self.rng = random.Random(seed)

    # -- düşük seviye --
    def vert(self, p, c, w):
        self.v.append(V(p))
        self.vc.append(col(c))
        if callable(w):
            w = w(V(p))
        self.vw.append(w if isinstance(w, dict) else {w: 1.0})
        return len(self.v) - 1

    def face(self, idx, c=None, m=0):
        self.f.append(tuple(idx))
        self.fc.append(col(c) if c is not None else None)
        self.fm.append(m)

    # -- kesitlerden gövde ör --
    def loft(self, secs, segs=8, c='#888888', w='root', m=0, ref=None, caps=(True, True),
             e=2.0, skip=None, wobble=None, phase=0.0):
        """secs: dict(p, r|(rx,ry), [c], [w], [e], [n], [a]) listesi. p yol boyunca merkez."""
        n = len(secs)
        P = [V(s['p']) for s in secs]
        rings = []
        for i, s in enumerate(secs):
            if 'n' in s:
                t = V(s['n']).normalized()
            else:
                a, b = P[max(0, i - 1)], P[min(n - 1, i + 1)]
                t = (b - a).normalized() if (b - a).length > 1e-6 else V((0, 0, 1))
            rf = V(ref) if ref else V((1, 0, 0))
            if abs(rf.dot(t)) > 0.95:
                rf = V((0, 1, 0))
            u = (rf - t * rf.dot(t)).normalized()
            v = t.cross(u)
            r = s['r']
            rx, ry = (r, r) if not isinstance(r, (tuple, list)) else r
            ex = s.get('e', e)
            ang0 = s.get('a', 0.0) + phase
            ring = []
            for j in range(segs):
                th = 2 * math.pi * j / segs + ang0
                cs, sn = math.cos(th), math.sin(th)
                x = math.copysign(abs(cs) ** (2 / ex), cs) * rx
                y = math.copysign(abs(sn) ** (2 / ex), sn) * ry
                k = 1.0
                dp = V((0, 0, 0))
                if wobble:
                    res = wobble(i, j, th)
                    if isinstance(res, tuple):
                        k, dp = res[0], V(res[1])
                    else:
                        k = res
                ring.append(self.vert(P[i] + u * x * k + v * y * k + dp, s.get('c', c), s.get('w', w)))
            rings.append(ring)
        for i in range(n - 1):
            fc = secs[i].get('c', c)
            for j in range(segs):
                if skip and skip(i, j):
                    continue
                a, b = rings[i], rings[i + 1]
                j2 = (j + 1) % segs
                self.face((a[j], a[j2], b[j2], b[j]), fc, secs[i].get('m', m))
        if caps[0]:
            self._cap(rings[0], P[0], secs[0], c, w, m, True)
        if caps[1]:
            self._cap(rings[-1], P[-1], secs[-1], c, w, m, False)
        return rings

    def _cap(self, ring, p, s, c, w, m, flip):
        ce = self.vert(p, s.get('c', c), s.get('w', w))
        k = len(ring)
        for j in range(k):
            a, b = ring[j], ring[(j + 1) % k]
            self.face((ce, b, a) if flip else (ce, a, b), s.get('c', c), s.get('m', m))

    # -- hazır şekiller --
    def ell(self, p, r, c='#888', w='root', segs=8, rings=5, rot=(0, 0, 0), m=0, cut=None, colf=None):
        """Elipsoid. cut=(z0,z1) birim küre üzerinde yalnız o dilim. colf(birim_nokta)->renk"""
        R = Euler(rot, 'XYZ').to_matrix()
        r = (r, r, r) if not isinstance(r, (tuple, list)) else r
        z0, z1 = cut or (-1, 1)
        a0, a1 = math.asin(max(-1, z0)), math.asin(min(1, z1))
        grid = []
        P = V(p)

        def mk(u):
            q = R @ V((u.x * r[0], u.y * r[1], u.z * r[2]))
            return self.vert(P + q, colf(u) if colf else c, w)

        for i in range(rings + 1):
            la = a0 + (a1 - a0) * i / rings
            cr, sr = math.cos(la), math.sin(la)
            if cr < 1e-3:
                grid.append([mk(V((0, 0, sr)))])
            else:
                off = (i % 2) * math.pi / segs
                grid.append([mk(V((cr * math.cos(2 * math.pi * j / segs + off), cr * math.sin(2 * math.pi * j / segs + off), sr))) for j in range(segs)])
        fcol = None if colf else c
        for i in range(rings):
            a, b = grid[i], grid[i + 1]
            for j in range(segs):
                j2 = (j + 1) % segs
                if len(a) == 1 and len(b) == 1:
                    continue
                if len(a) == 1:
                    self.face((a[0], b[j2], b[j]), fcol, m)
                elif len(b) == 1:
                    self.face((a[j], a[j2], b[0]), fcol, m)
                else:
                    # zikzak (kaydırılmış) halkalar -> düzgün üçgenler
                    if i % 2 == 0:
                        self.face((a[j], a[j2], b[j]), fcol, m)
                        self.face((a[j2], b[j2], b[j]), fcol, m)
                    else:
                        self.face((a[j], b[j2], b[j]), fcol, m)
                        self.face((a[j], a[j2], b[j2]), fcol, m)
        return grid

    def box(self, p, s, c='#888', w='root', rot=(0, 0, 0), taper=1.0, m=0, bev=0.0):
        """Kutu; taper üst yüzü daraltır, bev köşeleri kırar."""
        R = Euler(rot, 'XYZ').to_matrix()
        P = V(p)
        hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2
        tx, ty = taper if isinstance(taper, (tuple, list)) else (taper, taper)
        if bev <= 0:
            pts = []
            for z, kx, ky in ((-hz, 1, 1), (hz, tx, ty)):
                for x, y in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)):
                    pts.append(self.vert(P + R @ V((x * kx, y * ky, z)), c, w))
            for q in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
                self.face([pts[i] for i in q], c, m)
            return
        rings = []
        for z, k in ((-hz, 0), (-hz + bev, 1), (hz - bev, 1), (hz, 0)):
            f = (z + hz) / (2 * hz)
            kx, ky = 1 + (tx - 1) * f, 1 + (ty - 1) * f
            b = bev if k else bev * 1.9
            X, Y = hx * kx, hy * ky
            ring = []
            for x, y in ((-X + b, -Y), (X - b, -Y), (X, -Y + b), (X, Y - b), (X - b, Y), (-X + b, Y), (-X, Y - b), (-X, -Y + b)):
                if not k:
                    x, y = x * (1 - bev / max(X, 1e-4) * 0.6), y * (1 - bev / max(Y, 1e-4) * 0.6)
                ring.append(self.vert(P + R @ V((x, y, z)), c, w))
            rings.append(ring)
        self.face(rings[0][::-1], c, m)
        self.face(rings[-1], c, m)
        for a, b in zip(rings, rings[1:]):
            for j in range(8):
                j2 = (j + 1) % 8
                self.face((a[j], a[j2], b[j2], b[j]), c, m)

    def tuft(self, p, d, length, r, c='#888', tip=None, w='root', sides=4, bend=None, m=0, flat=1.0):
        """Tutam / diken / boynuz ucu: tabandan uca sivrilen piramit (isteğe bağlı kıvrım)."""
        d = V(d).normalized()
        rf = V((0, 0, 1)) if abs(d.z) < 0.9 else V((0, 1, 0))
        u = (rf - d * rf.dot(d)).normalized()
        v = d.cross(u)
        P = V(p)
        base = [self.vert(P + (u * math.cos(2 * math.pi * j / sides) * flat + v * math.sin(2 * math.pi * j / sides)) * r, c, w) for j in range(sides)]
        tipc = tip or c
        end = P + d * length + (V(bend) * length if bend else V((0, 0, 0)))
        if bend:
            mid = P + d * length * 0.55 + V(bend) * length * 0.18
            ring = [self.vert(mid + (u * math.cos(2 * math.pi * j / sides) * flat + v * math.sin(2 * math.pi * j / sides)) * r * 0.62, mix(col(c), col(tipc), 0.4), w) for j in range(sides)]
            for j in range(sides):
                j2 = (j + 1) % sides
                self.face((base[j], base[j2], ring[j2], ring[j]), None, m)
            base = ring
        t = self.vert(end, tipc, w)
        for j in range(sides):
            self.face((base[j], base[(j + 1) % sides], t), None, m)

    def plate(self, pts, c='#888', w='root', thick=0.01, m=0, n=None):
        """İnce levha: düzlemsel çokgen + kalınlık."""
        P = [V(p) for p in pts]
        nn = V(n).normalized() if n else (P[1] - P[0]).cross(P[2] - P[0]).normalized()
        a = [self.vert(p + nn * thick / 2, c, w) for p in P]
        b = [self.vert(p - nn * thick / 2, c, w) for p in P]
        self.face(a, c, m)
        self.face(b[::-1], c, m)
        k = len(P)
        for j in range(k):
            j2 = (j + 1) % k
            self.face((a[j2], a[j], b[j], b[j2]), c, m)

    def curl(self, p, r0, r1, turns, tube0, tube1, axis='x', c='#888', tip=None, w='root', steps=14, segs=6, start=0.0, drift=(0, 0, 0), sgn=1, m=0):
        """Kıvrılan boynuz: sarmal yol boyunca incelen boru."""
        secs = []
        for i in range(steps + 1):
            t = i / steps
            ang = start + sgn * turns * 2 * math.pi * t
            r = r0 + (r1 - r0) * t
            y, z = math.cos(ang) * r, math.sin(ang) * r
            q = {'x': V((0, y, z)), 'y': V((y, 0, z)), 'z': V((y, z, 0))}[axis]
            secs.append(dict(p=V(p) + q + V(drift) * t, r=tube0 + (tube1 - tube0) * t, c=mix(col(c), col(tip or c), t)))
        self.loft(secs, segs, w=w, m=m)

    # -- toplu işlemler --
    def mark(self):
        return len(self.v)

    def move(self, start, M):
        for i in range(start, len(self.v)):
            self.v[i] = M @ self.v[i]

    def jitter(self, start, amt, axis=(1, 1, 1)):
        for i in range(start, len(self.v)):
            self.v[i] += V([(self.rng.random() * 2 - 1) * amt * axis[k] for k in range(3)])


# ── iskelet ─────────────────────────────────────────────────
def make_rig(name, bones):
    """bones: (ad, baş, uç, ebeveyn|None) listesi"""
    arm = bpy.data.armatures.new(name + '_rig')
    ob = bpy.data.objects.new(name + '_rig', arm)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    for n, h, t, par in bones:
        b = arm.edit_bones.new(n)
        b.head, b.tail = V(h), V(t)
        b.roll = 0
        if par:
            b.parent = arm.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


# ── malzemeler ──────────────────────────────────────────────
def material(name, glow=0.0, rough=0.9):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None) or nt.nodes.new('ShaderNodeBsdfPrincipled')
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Col'
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    if glow:
        nt.links.new(vc.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = glow
    return m


MATS = [('body', 0.0, 0.92), ('glow', 4.0, 0.5), ('metal', 0.0, 0.35)]
SHADE = hexc('#3a2f5c')  # gölgeler siyaha değil mora döner


def _hemi(n, k, rng):
    """n etrafında kosinüs ağırlıklı k yön"""
    rf = V((1, 0, 0)) if abs(n.x) < 0.9 else V((0, 1, 0))
    u = n.cross(rf).normalized()
    v = n.cross(u)
    out = []
    for i in range(k):
        r = math.sqrt((i + 0.5) / k)
        th = i * 2.399963 + rng.random() * 0.3
        out.append((u * r * math.cos(th) + v * r * math.sin(th) + n * math.sqrt(max(0, 1 - r * r))).normalized())
    return out


def finish(B, name, rig=None, ao=0.75, ao_dist=0.6, rays=40, jitter=0.05, ground=True, tint=0.55, grad=None, extra=None):
    """Kurucudan Blender nesnesi üret; gölgeyi renge pişir, kemiklere bağla."""
    nv = len(B.v)
    nrm = [V((0, 0, 0)) for _ in range(nv)]
    for f in B.f:
        p = [B.v[i] for i in f]
        n = (p[1] - p[0]).cross(p[2] - p[0])
        if n.length < 1e-12 and len(p) > 3:
            n = (p[2] - p[0]).cross(p[3] - p[0])
        for i in f:
            nrm[i] += n
    occ = [1.0] * nv
    if ao > 0:
        polys = [list(f) for f in B.f]
        verts = list(B.v)
        if extra:
            off = len(verts)
            verts += extra[0]
            polys += [[i + off for i in f] for f in extra[1]]
        tree = BVHTree.FromPolygons(verts, polys)
        rng = random.Random(7)
        for i in range(nv):
            n = nrm[i]
            if n.length < 1e-10:
                continue
            n = n.normalized()
            o = B.v[i] + n * 0.004
            hit = 0.0
            for d in _hemi(n, rays, rng):
                dist = None
                h = tree.ray_cast(o, d, ao_dist)
                if h[0] is not None:
                    dist = h[3]
                if ground and d.z < -1e-3 and o.z > 0:
                    g = -o.z / d.z
                    if g < ao_dist and (dist is None or g < dist):
                        dist = g
                if dist is not None:
                    hit += 1 - (dist / ao_dist) ** 0.8
            occ[i] = 1 - ao * min(1.0, hit / rays * 1.25)

    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in B.v], [], B.f)
    for mn, gl, ro in MATS:
        me.materials.append(material(mn, gl, ro))
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    li = 0
    rng = random.Random(11)
    for fi, poly in enumerate(me.polygons):
        poly.material_index = B.fm[fi]
        poly.use_smooth = False
        jt = 1 + (rng.random() * 2 - 1) * jitter
        for vi in poly.vertices:
            base = B.fc[fi] if B.fc[fi] is not None else B.vc[vi]
            if B.fm[fi] == 1:
                c = base
            else:
                k = occ[vi]
                dark = tuple(base[a] * (SHADE[a] * 1.6) + base[a] * 0.18 for a in range(3))
                c = mix(mix(scale(base, k), dark, tint * (1 - k)), base, max(0, k - 0.0) * 0.0)
                c = scale(c, jt)
                if grad:
                    c = grad(c, B.v[vi])
            ca.data[li].color = (min(1, c[0]), min(1, c[1]), min(1, c[2]), 1.0)
            li += 1
    me.color_attributes.active_color = ca
    me.validate(clean_customdata=False)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if rig:
        names = [b.name for b in rig.data.bones]
        vg = {n: ob.vertex_groups.new(name=n) for n in names}
        for i, w in enumerate(B.vw):
            tot = sum(w.values()) or 1
            for bn, x in w.items():
                if bn not in vg:
                    raise KeyError(f'{name}: bilinmeyen kemik {bn}')
                vg[bn].add([i], x / tot, 'REPLACE')
        ob.parent = rig
        md = ob.modifiers.new('Armature', 'ARMATURE')
        md.object = rig
    return ob


# ── sahne / çıktı ───────────────────────────────────────────
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for d in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures):
        for x in list(d):
            d.remove(x)


def export(objs, fname):
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT, fname)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True, export_yup=True,
        export_apply=False, export_animations=False, export_morph=True, export_morph_normal=False,
        export_normals=False, export_texcoords=False, export_materials='EXPORT', export_vertex_color='ACTIVE',
        export_skins=True, export_all_influences=False, export_def_bones=False,
    )
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == 'MESH')
    print(f'WA_EXPORT {fname} {os.path.getsize(path) / 1024:.0f} KB  {tris} tris')


def preview(objs, name, angles=(0, 40, 90, 180), size=1.9, gap=1.5, res=(1200, 525), cam_h=0.55, bg='#6f6a86', pitch=4, sun=(0.9, 0.1, 0.6)):
    """Aynı modeli birkaç açıdan yan yana tek karede bas."""
    if not PREVIEW:
        return
    sc = bpy.context.scene
    meshes = [o for o in objs if o.type == 'MESH']
    tot = len(angles)
    for k, a in enumerate(angles):
        piv = bpy.data.objects.new(f'piv{k}', None)
        sc.collection.objects.link(piv)
        for o in meshes:
            d = o.copy()
            d.parent = piv
            d.matrix_parent_inverse = Matrix.Identity(4)
            for md in list(d.modifiers):
                d.modifiers.remove(md)
            sc.collection.objects.link(d)
        piv.rotation_euler = (0, 0, math.radians(a))
        piv.location = ((k - (tot - 1) / 2) * gap * size, 0, 0)
    for o in objs:
        o.hide_render = True
    me = bpy.data.meshes.new('ground')
    S = 60 * size
    me.from_pydata([(-S, -S, 0), (S, -S, 0), (S, S, 0), (-S, S, 0)], [], [(0, 1, 2, 3)])
    g = bpy.data.objects.new('ground', me)
    gm = bpy.data.materials.new('gnd')
    gm.use_nodes = True
    gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*hexc('#a98f86'), 1)
    me.materials.append(gm)
    sc.collection.objects.link(g)
    wd = bpy.data.worlds.new('w')
    sc.world = wd
    wd.use_nodes = True
    bgn = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND')
    bgn.inputs[0].default_value = (*hexc(bg), 1)
    bgn.inputs[1].default_value = 0.85

    def light(kind, loc, rot, energy, color):
        l = bpy.data.lights.new('l', kind)
        l.energy = energy
        l.color = hexc(color)
        o = bpy.data.objects.new('l', l)
        o.location = loc
        o.rotation_euler = rot
        sc.collection.objects.link(o)
        return o
    light('SUN', (0, 0, 5), sun, 4.2, '#ffd9b0')
    light('SUN', (0, 0, 5), (1.2, 0, 3.9), 1.6, '#ff9a6a')
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = gap * size * tot * 1.02
    co = bpy.data.objects.new('c', cam)
    p = math.radians(pitch)
    co.location = (0, -40 * math.cos(p), cam_h * size + 40 * math.sin(p))
    co.rotation_euler = (math.pi / 2 - p, 0, 0)
    sc.collection.objects.link(co)
    sc.camera = co
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 12
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(PREVIEW, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('WA_PREVIEW', sc.render.filepath)
