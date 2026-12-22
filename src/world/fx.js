// Parçacıklar: kıymıklar, toz, halkalar, uçuşan harfler. Hepsi sabit havuz, kare başına bellek yok.
import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RingGeometry, ShaderMaterial, TetrahedronGeometry, Vector3,
} from 'three'
import { clamp, easeOut, lerp, rand } from './util.js'

const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), C = new Color(), AX = new Vector3()

class Pool {
  constructor(scene, geo, mat, n) {
    this.n = n
    this.mesh = new InstancedMesh(geo, mat, n)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.items = Array.from({ length: n }, () => ({ life: 0, max: 1, p: new Vector3(), v: new Vector3(), ax: new Vector3(0, 1, 0), a: 0, w: 0, s: 1, g: 9, drag: 1, grow: 0, tex: 0 }))
    M.makeScale(0, 0, 0)
    for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, M); this.mesh.setColorAt(i, C.set(1, 1, 1)) }
    this.mesh.instanceColor.setUsage(DynamicDrawUsage)
    this.at = 0
    scene.add(this.mesh)
  }
  emit(color) {
    const i = this.at; this.at = (this.at + 1) % this.n
    this.mesh.setColorAt(i, color)
    this.mesh.instanceColor.needsUpdate = true
    return this.items[i]
  }
  update(dt) {
    let any = false
    for (let i = 0; i < this.n; i++) {
      const o = this.items[i]
      if (o.life <= 0) continue
      any = true
      o.life -= dt
      const k = clamp(o.life / o.max)
      o.v.y -= o.g * dt
      o.v.multiplyScalar(Math.exp(-o.drag * dt))
      o.p.addScaledVector(o.v, dt)
      if (o.floor != null && o.p.y < o.floor) { o.p.y = o.floor; o.v.y = Math.abs(o.v.y) * 0.35; o.v.x *= 0.7; o.v.z *= 0.7 }
      o.a += o.w * dt
      const s = o.life <= 0 ? 0 : o.grow ? o.s * (0.35 + 0.65 * easeOut((1 - k) * 2.2)) * Math.min(1, k * 2.4) : o.s * Math.min(1, k * 2)
      S.setScalar(s)
      if (o.stretch) S.y *= 1 + o.stretch * o.v.length()
      Q.setFromAxisAngle(o.ax, o.a)
      if (o.stretch) Q.setFromUnitVectors(UPV, AX.copy(o.v).normalize())
      this.mesh.setMatrixAt(i, M.compose(o.p, Q, S))
    }
    if (any || this.dirty) this.mesh.instanceMatrix.needsUpdate = true
    this.dirty = any
  }
}
const UPV = new Vector3(0, 1, 0)

const GLYPHS = 'abcçdefgğhıijklmnoöpqrsştuüvwxyz'
export class Letters {
  constructor(scene, n = 110) {
    this.n = n
    const cv = this.cv = document.createElement('canvas'); cv.width = 512; cv.height = 256
    this.tex = new CanvasTexture(cv)
    this.draw()
    const g = new InstancedBufferGeometry().copy(new PlaneGeometry(1, 1))
    const at = (name, k) => { const a = new InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(DynamicDrawUsage); g.setAttribute(name, a); return a }
    this.iPos = at('iPos', 4); this.iUv = at('iUv', 3); this.iCol = at('iCol', 4)
    g.instanceCount = n
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { t: { value: this.tex } }, transparent: true, depthWrite: false, side: DoubleSide,
      vertexShader: `attribute vec4 iPos; attribute vec3 iUv; attribute vec4 iCol; varying vec2 vU; varying vec4 vC;
        void main(){ vU = (uv + iUv.xy) * vec2(.125, .25); vC = iCol; float c = cos(iUv.z), s = sin(iUv.z); vec2 q = mat2(c, s, -s, c) * position.xy * iPos.w;
        vec4 mv = viewMatrix * vec4(iPos.xyz, 1.); mv.xy += q; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform sampler2D t; varying vec2 vU; varying vec4 vC; void main(){ float a = texture2D(t, vU).a; if (a * vC.a < .02) discard; gl_FragColor = vec4(vC.rgb, a * vC.a); }',
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 20
    this.items = Array.from({ length: n }, () => ({ t: 1, d: 1, delay: 0, a: new Vector3(), b: new Vector3(), c: new Vector3(), s: 1, r: 0 }))
    this.at = 0
    scene.add(this.mesh)
  }
  draw() {
    const g = this.cv.getContext('2d')
    g.clearRect(0, 0, 512, 256)
    g.fillStyle = '#fff'; g.font = '800 46px "Kufam Variable", Kufam, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    ;[...GLYPHS].forEach((ch, i) => g.fillText(ch.toLocaleUpperCase('tr-TR'), 32 + (i % 8) * 64, 34 + Math.floor(i / 8) * 64))
    this.tex.needsUpdate = true
  }
  // Kelimenin harfleri `from`dan `to`ya (okçuya) süzülür
  fly(word, from, to, color, size = 0.6) {
    C.set(color)
    ;[...word.toLocaleLowerCase('tr-TR')].forEach((ch, k, all) => {
      const gi = GLYPHS.indexOf(ch)
      if (gi < 0) return
      const i = this.at; this.at = (this.at + 1) % this.n
      const o = this.items[i]
      o.t = 0; o.delay = k * 0.028; o.d = rand(0.62, 0.86); o.s = size; o.r = rand(-0.5, 0.5); o.sp = rand(-3, 3)
      o.a.copy(from); o.a.x += (k - all.length / 2) * size * 0.55
      o.c.copy(to)
      o.b.copy(from).add(P.set((k - all.length / 2) * 0.8 + rand(-1, 1), rand(1.6, 3.4), rand(0, 3)))
      this.iUv.setXYZ(i, gi % 8, 3 - Math.floor(gi / 8), 0)
      this.iCol.setXYZW(i, C.r * 1.9, C.g * 1.9, C.b * 1.9, 0)
    })
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const o = this.items[i]
      if (o.t >= 1) { if (!o.off) { this.iPos.setXYZW(i, 0, -99, 0, 0); o.off = true } continue }
      o.off = false
      if (o.delay > 0) { o.delay -= dt; this.iPos.setXYZW(i, o.a.x, o.a.y, o.a.z, o.s); this.iCol.setW(i, 1); continue }
      o.t += dt / o.d
      const t = clamp(o.t), e = t * t * (1.6 - 0.6 * t), u = 1 - e
      P.copy(o.a).multiplyScalar(u * u).addScaledVector(o.b, 2 * u * e).addScaledVector(o.c, e * e)
      this.iPos.setXYZW(i, P.x, P.y, P.z, o.s * lerp(1.15, 0.28, e))
      this.iUv.setZ(i, o.r * (1 - e) + o.sp * e * 0.3)
      this.iCol.setW(i, t > 0.9 ? (1 - t) * 10 : 1)
    }
    this.iPos.needsUpdate = this.iUv.needsUpdate = this.iCol.needsUpdate = true
  }
}

export class Fx {
  constructor(scene, env) {
    this.env = env
    this.shards = new Pool(scene, new TetrahedronGeometry(0.12), new MeshBasicMaterial({ color: '#ffffff' }), 420)
    this.puffs = new Pool(scene, new IcosahedronGeometry(0.5, 0), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), 150)
    this.sparks = new Pool(scene, new PlaneGeometry(0.035, 0.12), new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide, blending: AdditiveBlending, depthWrite: false, transparent: true }), 260)
    this.letters = new Letters(scene)
    this.rings = Array.from({ length: 14 }, () => {
      const m = new Mesh(RING, new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }))
      m.visible = false; m.userData = { t: 1, d: 1, s: 1 }
      m.renderOrder = 12
      scene.add(m)
      return m
    })
    this.ri = 0
  }

  shatter(p, colors, n = 16, speed = 4, dir = null, size = 1) {
    const floor = this.env.heightAt(p.x, p.z) + 0.04
    for (let i = 0; i < n; i++) {
      const hot = i % 3 === 0
      const o = this.shards.emit(C.set(colors[hot ? 1 : 0]).multiplyScalar(hot ? 2.0 : rand(0.7, 1.1)))
      o.p.copy(p).add(P.set(rand(-0.3, 0.3), rand(-0.4, 0.4), rand(-0.2, 0.2)).multiplyScalar(size))
      o.v.set(rand(-1, 1), rand(-0.2, 1.3), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.4, 1.2))
      if (dir) o.v.addScaledVector(dir, speed * 0.7)
      o.ax.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); o.w = rand(-14, 14); o.a = rand(0, 6)
      o.s = rand(0.45, 1.5) * size; o.g = 12; o.drag = 1.1; o.max = o.life = rand(0.55, 1.1); o.grow = 0; o.stretch = 0; o.floor = floor
    }
  }
  spark(p, color, n = 12, speed = 7, dir = null) {
    for (let i = 0; i < n; i++) {
      const o = this.sparks.emit(C.set(color).multiplyScalar(2.6))
      o.p.copy(p)
      o.v.set(rand(-1, 1), rand(-0.6, 1.2), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.35, 1.2))
      if (dir) o.v.addScaledVector(dir, speed * 0.5)
      o.s = rand(0.7, 1.5); o.g = 8; o.drag = 2.4; o.max = o.life = rand(0.22, 0.5); o.stretch = 0.32; o.grow = 0; o.floor = null; o.w = 0
    }
  }
  dust(p, n = 6, size = 1, color = null, up = 0.9) {
    if (color) C.set(color)
    else C.copy(this.env.hemi.color).lerp(this.env.sun.color, 0.35).multiply(DUST).multiplyScalar(0.85)
    for (let i = 0; i < n; i++) {
      const o = this.puffs.emit(C)
      o.p.copy(p).add(P.set(rand(-0.4, 0.4), rand(0, 0.2), rand(-0.3, 0.3)).multiplyScalar(size))
      o.v.set(rand(-1.2, 1.2), rand(0.2, up), rand(-0.8, 0.8)).multiplyScalar(size)
      o.ax.set(rand(-1, 1), 1, rand(-1, 1)).normalize(); o.a = rand(0, 6); o.w = rand(-1.5, 1.5)
      o.s = rand(0.4, 0.95) * size; o.g = -0.4; o.drag = 2.2; o.max = o.life = rand(0.45, 0.85); o.grow = 1; o.stretch = 0; o.floor = null
    }
  }
  // Kombo ve zaferde savrulan yapraklar
  petals(p, colors, n = 20, speed = 3) {
    for (let i = 0; i < n; i++) {
      const o = this.shards.emit(C.set(colors[i % colors.length]).multiplyScalar(1.25))
      o.p.copy(p).add(P.set(rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.5, 0.5)))
      o.v.set(rand(-1, 1), rand(0.6, 1.8), rand(-1, 1)).multiplyScalar(speed)
      o.ax.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); o.w = rand(-7, 7); o.a = rand(0, 6)
      o.s = rand(0.35, 0.8); o.g = 2.4; o.drag = 1.7; o.max = o.life = rand(1.2, 2.2); o.grow = 0; o.stretch = 0; o.floor = null
    }
  }
  ring(p, color, size = 3, d = 0.5, flat = true, cam = null) {
    const m = this.rings[this.ri]; this.ri = (this.ri + 1) % this.rings.length
    m.visible = true; m.position.copy(p)
    m.material.color.set(color).multiplyScalar(2)
    m.userData = { t: 0, d, s: size }
    if (flat) m.rotation.set(-Math.PI / 2, 0, 0)
    else if (cam) m.quaternion.copy(cam.quaternion)
  }
  update(dt) {
    this.shards.update(dt); this.puffs.update(dt); this.sparks.update(dt); this.letters.update(dt)
    for (const m of this.rings) {
      const u = m.userData
      if (!m.visible) continue
      u.t += dt / u.d
      if (u.t >= 1) { m.visible = false; continue }
      m.scale.setScalar(Math.max(0.01, u.s * easeOut(u.t)))
      m.material.opacity = Math.pow(1 - u.t, 1.8) * 0.8
    }
  }
}
const RING = new RingGeometry(0.80, 1, 40)
const DUST = new Color('#f0c8a4')
