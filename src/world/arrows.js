// Oklar: çözümsel yörünge (hedef hareket etse de tam isabet), şerit iz, saplanma.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial, Sprite, SpriteMaterial, Vector3 } from 'three'
import { makeMaterial } from './materials.js'
import { zBasis } from './archer.js'
import { clamp } from './util.js'

const MAX = 34, SEG = 12
// Kombo kademesine göre ok rengi
export const TIER_COLOR = ['#fff0cc', '#fff0cc', '#2fe3d6', '#6a95ff', '#ffbe3a']
const A = new Vector3(), B = new Vector3(), D = new Vector3(), S = new Vector3(), UP = new Vector3(0, 1, 0), P = new Vector3()

export class Arrows {
  constructor(scene, assets, halo) {
    this.scene = scene
    this.geo = null
    assets.parts('archer', 'arrow').forEach((p) => { this.geo = p.geometry })
    this.mat = makeMaterial({ rim: 1 })
    this.free = Array.from({ length: MAX }, () => {
      const mesh = new Mesh(this.geo, this.mat); mesh.visible = false; scene.add(mesh)
      const glow = new Sprite(new SpriteMaterial({ map: halo, blending: AdditiveBlending, depthWrite: false, transparent: true })); glow.visible = false; scene.add(glow)
      return { mesh, glow, a: new Vector3(), b: new Vector3(), pos: new Vector3(), c: new Color() }
    })
    this.live = []
    this.ground = []
    const n = MAX * SEG * 2
    this.pos = new BufferAttribute(new Float32Array(n * 3), 3); this.col = new BufferAttribute(new Float32Array(n * 4), 4)
    this.pos.setUsage(DynamicDrawUsage); this.col.setUsage(DynamicDrawUsage)
    const idx = []
    for (let a = 0; a < MAX; a++) for (let i = 0; i < SEG - 1; i++) { const k = (a * SEG + i) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
    const g = new BufferGeometry(); g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(idx)
    this.trail = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      vertexShader: 'attribute vec4 color; varying vec4 c; void main(){ c = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec4 c; void main(){ gl_FragColor = c; }',
    }))
    this.trail.frustumCulled = false
    this.trail.renderOrder = 11
    scene.add(this.trail)
  }

  // target(out): hedefin o anki konumunu yazar; onHit(dir, pos)
  shoot(from, target, { tier = 1, time = null, arc = 0.03, onHit = null, delay = 0, width = 1, stick = 0 } = {}) {
    const o = this.free.pop()
    target(o ? o.b : A)
    if (!o) { onHit?.(D.set(0, 0, -1), A); return null } // havuz dolu: etki yine de işlesin
    o.a.copy(from); o.target = target; o.onHit = onHit; o.delay = delay; o.t = 0; o.width = width; o.stick = stick
    const d = o.a.distanceTo(o.b)
    o.d = time ?? clamp(d / 105, 0.13, 0.36)
    o.arc = d * arc
    o.tier = tier
    o.c.set(TIER_COLOR[tier] || TIER_COLOR[1])
    o.done = false; o.fade = 1
    o.mesh.visible = delay <= 0
    o.glow.visible = delay <= 0
    o.glow.material.color.copy(o.c).multiplyScalar(1.4)
    o.glow.scale.setScalar(0.45 + tier * 0.22)
    this.live.push(o)
    return o
  }

  at(o, s, out) {
    out.lerpVectors(o.a, o.b, s)
    out.y += 4 * o.arc * s * (1 - s)
    return out
  }

  update(dt, camera) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const o = this.live[i]
      if (o.delay > 0) { o.delay -= dt; if (o.delay <= 0) { o.mesh.visible = o.glow.visible = true } else continue }
      if (!o.done) {
        o.target(o.b)
        o.t = Math.min(1, o.t + dt / o.d)
        this.at(o, o.t, o.pos)
        this.at(o, Math.max(0, o.t - 0.06), A)
        D.subVectors(o.pos, A).normalize()
        zBasis(D, Math.abs(D.y) > 0.98 ? S.set(1, 0, 0) : UP, o.mesh.quaternion)
        o.mesh.position.copy(o.pos).addScaledVector(D, -0.75)
        o.glow.position.copy(o.pos)
        if (o.t >= 1) {
          o.done = true
          o.mesh.visible = o.glow.visible = false
          o.dir = o.dir ? o.dir.copy(D) : D.clone()
          o.onHit?.(o.dir, o.pos, o)
          if (o.stick) this.plant(o)
        }
      } else { o.fade -= dt / 0.20; if (o.fade <= 0) { this.live.splice(i, 1); this.free.push(o); o.fade = 0 } }
    }
    for (let i = this.ground.length - 1; i >= 0; i--) {
      const g = this.ground[i]
      g.t -= dt
      if (g.t < 0.4) g.m.scale.setScalar(Math.max(0.001, g.t / 0.4))
      if (g.t <= 0) { g.m.removeFromParent(); this.ground.splice(i, 1) }
    }
    this._trails(camera)
  }

  // yere saplanan süs oku
  plant(o) {
    const m = new Mesh(this.geo, this.mat)
    m.position.copy(o.mesh.position).addScaledVector(o.dir, 0.18); m.quaternion.copy(o.mesh.quaternion)
    this.scene.add(m)
    this.ground.push({ m, t: o.stick })
  }

  // büyük düşmana saplanan ok: kemiğe bağlanır
  stickTo(view, bone, o) {
    const m = new Mesh(this.geo, this.mat)
    m.position.copy(o.mesh.position).addScaledVector(o.dir, 0.42); m.quaternion.copy(o.mesh.quaternion)
    m.updateMatrixWorld()
    bone.updateWorldMatrix(true, false)
    bone.attach(m)
    view.stuck.push(m)
    if (view.stuck.length > 9) view.stuck.shift().removeFromParent()
  }

  _trails(camera) {
    const pos = this.pos.array, col = this.col.array
    pos.fill(0); col.fill(0)
    let a = 0
    for (const o of this.live) {
      if (o.delay > 0 || a >= MAX) continue
      const len = 0.62, head = o.t, tail = Math.max(0, head - len * (o.done ? o.fade : 1))
      for (let i = 0; i < SEG; i++) {
        const u = i / (SEG - 1), s = tail + (head - tail) * u
        this.at(o, s, P)
        this.at(o, Math.min(1, s + 0.02), A); this.at(o, Math.max(0, s - 0.02), B)
        D.subVectors(A, B); S.subVectors(camera.position, P)
        const dist = S.length()
        D.cross(S).normalize()
        const w = (0.016 + dist * 0.0011) * o.width * (0.7 + o.tier * 0.28) * u
        const k = (a * SEG + i) * 2
        for (const e of [0, 1]) {
          const j = (k + e) * 3, q = (k + e) * 4, g = e ? w : -w
          pos[j] = P.x + D.x * g; pos[j + 1] = P.y + D.y * g; pos[j + 2] = P.z + D.z * g
          const f = Math.pow(u, 1.7) * o.fade
          col[q] = o.c.r * 1.7; col[q + 1] = o.c.g * 1.7; col[q + 2] = o.c.b * 1.7; col[q + 3] = f * 0.9
        }
      }
      a++
    }
    this.pos.needsUpdate = this.col.needsUpdate = true
  }

  clear() {
    for (const o of this.live) { o.mesh.visible = o.glow.visible = false; this.free.push(o) }
    this.live.length = 0
    for (const g of this.ground) g.m.removeFromParent()
    this.ground.length = 0
  }
}
