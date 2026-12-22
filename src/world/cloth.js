// Verlet kumaş: pelerin (ızgara) ve atkı kuyruğu (zincir). Küçük, sabit adımlı, kararlı.
import { BufferAttribute, BufferGeometry, CanvasTexture, DynamicDrawUsage, Mesh, SRGBColorSpace, Vector3 } from 'three'
import { makeMaterial } from './materials.js'

const STEP = 1 / 60
const V = new Vector3(), A = new Vector3(), B = new Vector3(), T = new Vector3(), S = new Vector3()

class Verlet {
  constructor(n) { this.n = n; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.links = []; this.acc = 0; this.fresh = true }
  link(a, b, d, k = 1) { this.links.push([a, b, d, k]) }
  // pins: Map(index -> Vector3 dünya), bodies: [{a,b,r}] kapsüller, wind(i, out)
  step(dt, pins, bodies, wind, floor, iters = 5) {
    const { p, q, n } = this
    if (this.fresh) return
    this.acc = Math.min(this.acc + dt, STEP * 3)
    while (this.acc >= STEP) {
      this.acc -= STEP
      for (let i = 0; i < n; i++) {
        if (pins.has(i)) continue
        const k = i * 3
        wind(i, V)
        for (let c = 0; c < 3; c++) {
          const x = p[k + c], v = (x - q[k + c]) * 0.965
          q[k + c] = x
          p[k + c] = x + Math.max(-0.12, Math.min(0.12, v)) + (V.getComponent(c) - (c === 1 ? 9.8 : 0)) * STEP * STEP
        }
      }
      for (let it = 0; it < iters; it++) {
        for (const [i, v] of pins) { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z }
        for (const [a, b, d, s] of this.links) {
          const i = a * 3, j = b * 3
          const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2]
          const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6
          const f = ((l - d) / l) * 0.5 * s
          p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f
          p[j] -= dx * f; p[j + 1] -= dy * f; p[j + 2] -= dz * f
        }
        for (let i = 0; i < n; i++) {
          if (pins.has(i)) continue
          const k = i * 3
          V.set(p[k], p[k + 1], p[k + 2])
          for (const c of bodies) {
            A.subVectors(c.b, c.a); B.subVectors(V, c.a)
            const t = Math.max(0, Math.min(1, B.dot(A) / A.lengthSq()))
            B.copy(c.a).addScaledVector(A, t)
            T.subVectors(V, B)
            const l = T.length()
            if (l < c.r) V.copy(B).addScaledVector(T, c.r / (l || 1e-6))
          }
          if (V.y < floor) V.y = floor
          p[k] = V.x; p[k + 1] = V.y; p[k + 2] = V.z
        }
      }
    }
  }
}

function gridGeometry(cols, rows, points) {
  const g = new BufferGeometry()
  const pos = new BufferAttribute(points, 3); pos.setUsage(DynamicDrawUsage)
  const uv = new Float32Array(cols * rows * 2), idx = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      uv[(r * cols + c) * 2] = c / (cols - 1); uv[(r * cols + c) * 2 + 1] = 1 - r / (rows - 1)
      if (r && c) {
        const a = (r - 1) * cols + c - 1, b = a + 1, d = r * cols + c - 1, e = d + 1
        ;(r + c) % 2 ? idx.push(a, d, b, b, d, e) : idx.push(a, d, e, a, e, b)
      }
    }
  }
  g.setAttribute('position', pos); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(idx)
  g.setAttribute('normal', new BufferAttribute(new Float32Array(cols * rows * 3).fill(0.577), 3)) // düz gölgeleme türevden gelir
  return g
}

// Çintemani desenli lal pelerin
function capeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384
  const g = c.getContext('2d')
  g.fillStyle = '#b3261d'; g.fillRect(0, 0, 256, 384)
  g.fillStyle = '#c93527'; for (let i = 0; i < 12; i++) g.fillRect(0, i * 32, 256, 16)
  const dot = (x, y, r) => { g.fillStyle = '#f0c060'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#b3261d'; g.beginPath(); g.arc(x + r * 0.22, y + r * 0.22, r * 0.58, 0, 7); g.fill(); g.fillStyle = '#f0c060'; g.beginPath(); g.arc(x + r * 0.34, y + r * 0.34, r * 0.22, 0, 7); g.fill() }
  const wave = (x, y) => { g.strokeStyle = '#f0c060'; g.lineWidth = 5; g.lineCap = 'round'; for (const d of [0, 11]) { g.beginPath(); g.moveTo(x - 28, y + d); g.bezierCurveTo(x - 14, y - 11 + d, x + 14, y + 11 + d, x + 28, y + d); g.stroke() } }
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { const x = 64 + k * 128, y = 62 + r * 82; dot(x, y - 16, 12); dot(x - 15, y + 8, 12); dot(x + 15, y + 8, 12); wave(x + (k ? -64 : 64), y + 40) }
  g.fillStyle = '#f1e4c9'; g.fillRect(0, 0, 14, 384); g.fillRect(242, 0, 14, 384); g.fillRect(0, 352, 256, 32)
  g.fillStyle = '#28508f'; g.fillRect(14, 0, 4, 384); g.fillRect(238, 0, 4, 384); g.fillRect(0, 346, 256, 6); g.fillRect(0, 372, 256, 5)
  g.fillStyle = '#1fa89f'; for (let i = 0; i < 12; i++) { g.save(); g.translate(11 + i * 21.5, 362); g.rotate(Math.PI / 4); g.fillRect(-4.5, -4.5, 9, 9); g.restore() }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  return t
}

export class Cape {
  constructor(scene, { cols = 9, rows = 11, length = 0.98, top = 0.40, bottom = 0.92 } = {}) {
    Object.assign(this, { cols, rows })
    const sim = this.sim = new Verlet(cols * rows)
    const id = (r, c) => r * cols + c
    const w = (r) => (top + (bottom - top) * Math.pow(r / (rows - 1), 0.8)) / (cols - 1)
    const h = length / (rows - 1)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (c) sim.link(id(r, c - 1), id(r, c), w(r))
        if (r) {
          sim.link(id(r - 1, c), id(r, c), h)
          if (c) { const d = Math.hypot(h, (w(r) + w(r - 1)) / 2); sim.link(id(r - 1, c - 1), id(r, c), d, 0.5); sim.link(id(r - 1, c), id(r, c - 1), d, 0.5) }
        }
        if (r > 1) sim.link(id(r - 2, c), id(r, c), h * 2, 0.16)
        if (c > 1) sim.link(id(r, c - 2), id(r, c), w(r) * 2, 0.12)
      }
    }
    this.pins = new Map()
    this.local = []
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1
      this.local.push(new Vector3(u * 0.185, 1.335 - 0.035 * u * u, -0.105 + 0.085 * u * u))
      this.pins.set(c, new Vector3())
    }
    this.mesh = new Mesh(gridGeometry(cols, rows, sim.p), makeMaterial({ vertexColors: false, map: capeTexture(), double: true, rim: 0.9 }))
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true
    scene.add(this.mesh)
  }

  // toWorld(local, out): göğüs kemiğine bağlı nokta -> dünya
  update(dt, time, toWorld, bodies, back, gust, floor) {
    const { sim, cols, rows } = this
    this.local.forEach((l, c) => toWorld(l, this.pins.get(c)))
    if (sim.fresh) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const p = this.pins.get(c), k = (r * cols + c) * 3
        V.copy(p).addScaledVector(back, r * 0.02 + 0.02); V.y -= r * 0.09
        sim.p[k] = sim.q[k] = V.x; sim.p[k + 1] = sim.q[k + 1] = V.y; sim.p[k + 2] = sim.q[k + 2] = V.z
      }
      sim.fresh = false
    }
    sim.step(dt, this.pins, bodies, (i, o) => {
      const r = Math.floor(i / cols) / rows, c = (i % cols) / cols
      const f = 0.6 + 0.4 * Math.sin(time * 2.1 + c * 2.5 - r * 4) + 0.35 * Math.sin(time * 4.7 - r * 7 + c * 3)
      o.copy(gust).multiplyScalar(f * (0.3 + r))
    }, floor, 5)
    this.mesh.geometry.attributes.position.needsUpdate = true
  }
}

// Atkı kuyruğu: nokta zinciri + genişliği olan şerit
export class Tail {
  constructor(scene, { n = 9, length = 0.78, width = 0.13, color = '#1fa89f', edge = '#f1e4c9' } = {}) {
    this.n = n; this.width = width
    const sim = this.sim = new Verlet(n)
    const h = length / (n - 1)
    for (let i = 1; i < n; i++) sim.link(i - 1, i, h)
    for (let i = 2; i < n; i++) sim.link(i - 2, i, h * 2, 0.12)
    this.pins = new Map([[0, new Vector3()]])
    this.pos = new Float32Array(n * 2 * 3)
    const c = document.createElement('canvas'); c.width = 32; c.height = 128
    const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 32, 128); g.fillStyle = edge; g.fillRect(0, 108, 32, 5); g.fillRect(0, 117, 32, 4); g.fillStyle = '#147a78'; g.fillRect(0, 0, 3, 128); g.fillRect(29, 0, 3, 128)
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
    this.mesh = new Mesh(gridGeometry(2, n, this.pos), makeMaterial({ vertexColors: false, map: t, double: true, rim: 0.9 }))
    this.mesh.frustumCulled = false; this.mesh.castShadow = true
    scene.add(this.mesh)
  }

  update(dt, time, anchor, bodies, side, gust, floor) {
    const { sim, n } = this
    this.pins.get(0).copy(anchor)
    if (sim.fresh) {
      for (let i = 0; i < n; i++) { sim.p[i * 3] = sim.q[i * 3] = anchor.x; sim.p[i * 3 + 1] = sim.q[i * 3 + 1] = anchor.y - i * 0.09; sim.p[i * 3 + 2] = sim.q[i * 3 + 2] = anchor.z + i * 0.01 }
      sim.fresh = false
    }
    sim.step(dt, this.pins, bodies, (i, o) => { const r = i / n; o.copy(gust).multiplyScalar((0.9 + 0.6 * Math.sin(time * 3.3 - r * 6) + 0.5 * Math.sin(time * 7.1 - r * 9)) * (0.5 + r) * 1.25); o.y += Math.sin(time * 5 - r * 8) * 2.4 * r }, floor, 8)
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3
      T.set(sim.p[b] - sim.p[a], sim.p[b + 1] - sim.p[a + 1], sim.p[b + 2] - sim.p[a + 2]).normalize()
      S.copy(side).addScaledVector(T, -side.dot(T)).normalize()
      const w = this.width * (0.32 + 0.68 * Math.min(1, i / 3)) * 0.5
      for (const s of [0, 1]) {
        const k = (i * 2 + s) * 3, d = s ? w : -w
        this.pos[k] = sim.p[i * 3] + S.x * d; this.pos[k + 1] = sim.p[i * 3 + 1] + S.y * d; this.pos[k + 2] = sim.p[i * 3 + 2] + S.z * d
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true
  }
}
