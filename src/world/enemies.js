// Düşman görselleri. Motor yalnız "tür, uzaklık, şerit" bilir; yürüyüş, sendeleme ve çözünme burada.
import { AdditiveBlending, Color, Group, Sprite, SpriteMaterial, Vector3 } from 'three'
import { FIELD, LANE_W } from '../game/kinds.js'
import { makeMaterial } from './materials.js'
import { Rig } from './rig.js'
import { Spring, clamp, damp, easeOutBack, lerp, smooth } from './util.js'

const { sin, cos, abs, max, PI } = Math

// scale, head: etiketin duracağı yükseklik, chest: okun saplanacağı yükseklik, stride: bir adım döngüsünde alınan yol
export const LOOK = {
  koncolos: { scale: 1.75, head: 1.46, chest: 0.62, stride: 1.5, glow: 2.2, tint: ['#5a3a4a', '#ff8a3c'] },
  hortlak: { scale: 1.3, head: 2.42, chest: 1.25, stride: 2.6, glow: 2.4, tint: ['#d9d2c4', '#8fe8d8'] },
  cin: { scale: 1.45, head: 2.18, chest: 1.05, stride: 3, glow: 1.7, tint: ['#2f7fe0', '#7fe8ff'], flame: true },
  gulyabani: { scale: 1.3, head: 3.75, chest: 1.6, stride: 2.4, glow: 2.4, tint: ['#3a5a68', '#a8f0a0'] },
  tepegoz: { scale: 1.42, head: 5.15, chest: 2.6, stride: 4.6, glow: 1.15, tint: ['#8a5a4a', '#ffb347'] },
  puta: { scale: 1.45, head: 2.22, chest: 1.2, stride: 1, glow: 1, tint: ['#f1e4c9', '#cf3f2c'] },
}

const ANIM = {
  koncolos(v, r, t, p) {
    const s = sin(p), c = cos(p), hop = abs(s)
    r.move('hips', 0, hop * 0.11 - 0.02, 0)
    r.rot('hips', 0.18 + v.lean, s * 0.16, c * 0.06)
    r.rot('chest', 0.06 + v.hit.x * -0.5, -s * 0.22, 0)
    r.rot('head', -0.22 + sin(p * 2) * 0.07 + v.hit.x * -0.35, sin(t * 2.3 + v.seed) * 0.2, sin(t * 1.7 + v.seed * 2) * 0.13)
    r.rot('jaw', 0.10 + 0.24 * max(0, sin(p * 0.5 + v.seed)) + abs(v.hit.x) * 0.5, 0, 0)
    for (const [L, k] of SIDES) {
      const q = p + (k > 0 ? 0 : PI)
      r.rot(`legU_${L}`, -sin(q) * 0.95 - 0.1, 0, 0)
      r.rot(`legL_${L}`, max(0, cos(q)) * 1.0, 0, 0)
      r.rot(`armU_${L}`, sin(q) * 0.75 - 0.35 - v.hit.x * 0.6, 0, k * (0.25 + 0.2 * sin(t * 5 + v.seed)))
      r.rot(`armL_${L}`, -0.35 + 0.3 * sin(q + 0.8), 0, 0)
      r.rot(`ear${L}`, -0.1 + 0.32 * sin(p * 2 - 0.9), 0, k * (0.10 + 0.22 * sin(p * 2 - 1.2)) + v.hit.x * 0.4 * k)
    }
  },
  hortlak(v, r, t, p) {
    const s = sin(p)
    r.move('hips', s * 0.05, sin(p * 2) * 0.045 + 0.03, 0)
    r.rot('hips', 0.05 + v.lean, s * 0.10, s * 0.09)
    r.rot('chest', 0.12 + sin(p * 2 - 0.4) * 0.05 - v.hit.x * 0.5, -s * 0.16, -s * 0.08)
    r.rot('head', 0.02 - v.hit.x * 0.4, sin(t * 0.9 + v.seed) * 0.18, 0.12 * sin(t * 1.25 + v.seed) - s * 0.07)
    r.rot('jaw', 0.16 + 0.16 * sin(t * 2.1 + v.seed) + abs(v.hit.x) * 0.5, 0, 0)
    r.rot('knot', 0.2 * sin(p * 2 - 1.1) + v.hit.x * 0.6, 0, 0.3 * sin(p - 0.8))
    r.rot('hemF', 0.24 * sin(p - 0.6) - 0.08, 0, 0.08 * s)
    r.rot('hemB', 0.28 * sin(p - 1.1) + 0.16, 0, 0.10 * s)
    for (const [L, k] of SIDES) {
      const q = p + k * 0.9
      r.rot(`armU_${L}`, -0.35 + 0.14 * sin(q) - v.hit.x * 0.7, 0, k * (0.06 + 0.06 * sin(t * 1.9 + k)))
      r.rot(`armL_${L}`, -0.18 + 0.16 * sin(q - 0.6), 0, 0)
      r.rot(`hand_${L}`, 0.25 + 0.3 * sin(q - 1.2), 0, 0)
    }
  },
  cin(v, r, t) {
    const b = t * 2.4 + v.seed
    r.move('body', 0.06 * sin(b * 0.7), 0.20 + 0.13 * sin(b), 0)
    r.rot('body', 0.16 + v.lean + 0.06 * sin(b + 1) - v.hit.x * 0.6, v.hit.x * 1.6, 0.14 * sin(b * 0.7 + 1))
    r.rot('head', -0.12 + 0.07 * sin(b * 1.3), 0.22 * sin(t * 1.1 + v.seed), 0.12 * sin(b * 0.7))
    r.rot('tail1', 0.32 + 0.16 * sin(b * 1.5), 0, 0.30 * sin(b * 1.2 - 0.6))
    r.rot('tail2', 0.25 + 0.2 * sin(b * 1.5 - 0.9), 0, 0.42 * sin(b * 1.2 - 1.5))
    for (const [L, k] of SIDES) {
      r.move(`hand${L}`, k * 0.05 * sin(b * 1.4), 0.12 * sin(b * 1.2 + k * 1.3), 0.10 + 0.10 * cos(b * 1.4 + k))
      r.rot(`hand${L}`, 0.3 * sin(b * 1.8 + k), 0, k * 0.3 * sin(b * 1.6))
    }
  },
  gulyabani(v, r, t, p) {
    const s = sin(p)
    r.move('hips', s * 0.05, abs(cos(p)) * 0.07 - 0.03, 0)
    r.rot('hips', 0.03 + v.lean, s * 0.10, -s * 0.05)
    r.rot('chest', 0.05 + 0.03 * sin(p * 2) - v.hit.x * 0.32, -s * 0.14, s * 0.05)
    r.rot('head', -0.05 + 0.04 * sin(p * 2 - 0.5) - v.hit.x * 0.3, 0.16 * sin(t * 0.7 + v.seed), 0.05 * s)
    r.rot('hat', 0.04 * sin(p * 2 - 1), 0, 0.05 * sin(p - 0.7) + v.hit.x * 0.12)
    r.rot('beard1', 0.07 * sin(p * 2 - 0.7) + v.hit.x * 0.4, 0, 0.12 * sin(p - 0.6))
    r.rot('beard2', 0.12 * sin(p * 2 - 1.5) + v.hit.x * 0.5, 0, 0.20 * sin(p - 1.3))
    for (const [L, k] of SIDES) {
      const q = p + (k > 0 ? 0 : PI)
      r.rot(`legU_${L}`, -sin(q) * 0.42, 0, 0)
      r.rot(`legL_${L}`, max(0, cos(q)) * 0.55, 0, 0)
    }
    r.rot('armU_L', sin(p) * 0.30 - 0.1 - v.hit.x * 0.5, 0, 0.06)
    r.rot('armL_L', -0.12 + 0.15 * sin(p - 0.5), 0, 0)
    r.rot('armU_R', -0.10 - sin(p) * 0.20, 0, 0)
    r.rot('armL_R', -0.05 + sin(p) * 0.10, 0, 0)
  },
  tepegoz(v, r, t, p) {
    const s = sin(p), c = cos(p)
    const roar = v.roar
    r.move('hips', s * 0.14, abs(c) * 0.16 - 0.08, 0)
    r.rot('hips', 0.02 + v.lean, s * 0.13, -s * 0.06)
    r.rot('chest', 0.06 + 0.04 * sin(p * 2) - v.hit.x * 0.20 - roar * 0.28, -s * 0.18, s * 0.06)
    r.rot('head', -0.02 + 0.03 * sin(p * 2 - 0.5) - v.hit.x * 0.22 - roar * 0.18, 0.12 * sin(t * 0.6), -s * 0.05)
    r.rot('jaw', 0.03 + 0.05 * sin(t * 1.4) + roar * 0.75 + abs(v.hit.x) * 0.25, 0, 0)
    const blink = smooth(0.94, 1, sin(t * 1.35 + v.seed)) * (1 - roar)
    const wide = roar * 0.25
    r.rot('lidU', blink * 0.62 + clamp(v.hit.x, 0, 1) * 0.5 - wide, 0, 0)
    r.rot('lidD', -blink * 0.35 - clamp(v.hit.x, 0, 1) * 0.3 + wide, 0, 0)
    r.rot('eye', 0.10 + v.eyeP, v.eyeY + 0.08 * sin(t * 2.7), 0)
    for (const [L, k] of SIDES) {
      const q = p + (k > 0 ? 0 : PI)
      r.rot(`legU_${L}`, -sin(q) * 0.44, 0, 0)
      r.rot(`legL_${L}`, max(0, cos(q)) * 0.62, 0, 0)
      r.rot(`armU_${L}`, sin(q) * (k > 0 ? 0.36 : 0.20) - 0.06 - roar * 0.5 - v.hit.x * 0.2, 0, k * (0.05 + roar * 0.5))
      r.rot(`armL_${L}`, -0.12 + 0.14 * sin(q - 0.6) - roar * 0.35, 0, 0)
    }
  },
}
const SIDES = [['L', 1], ['R', -1]]

class EnemyView {
  constructor(kind, assets, halo) {
    this.kind = kind
    this.look = LOOK[kind]
    this.group = new Group()
    this.stuck = []
    const opt = { dissolve: true, noise: kind === 'tepegoz' ? 2.6 : 5.5 }
    this.body = makeMaterial({ ...opt, rim: 1.25 })
    this.glow = makeMaterial({ ...opt, glow: this.look.glow, flame: !!this.look.flame })
    this.body.userData.u.uTint.value.set('#ffd9a8')
    this.glow.userData.u.uTint.value.set('#ffffff')
    for (const m of [this.body, this.glow]) m.userData.u.uEdge.value.set(this.look.tint[1])
    if (kind === 'puta') {
      this.model = new Group()
      for (const p of assets.parts('props', 'puta')) this.model.add(p.mesh.clone())
    } else this.model = assets.character(kind)
    this.model.traverse((o) => {
      if (!o.isMesh) return
      const g = o.material.name === 'glow'
      o.material = g ? this.glow : this.body
      o.castShadow = !g; o.receiveShadow = !g; o.frustumCulled = false
    })
    this.model.scale.setScalar(this.look.scale)
    this.group.add(this.model)
    this.rig = kind === 'puta' ? null : new Rig(this.model)
    this.hit = new Spring(kind === 'tepegoz' ? 60 : 110, kind === 'puta' ? 3.5 : 9)
    this.pos = new Vector3(); this.vel = new Vector3()
    if (kind === 'gulyabani' || kind === 'cin') {
      this.halo = new Sprite(new SpriteMaterial({ map: halo, color: new Color(kind === 'cin' ? '#3f9dff' : '#7dff9a'), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }))
      this.group.add(this.halo)
    }
  }

  reset(e) {
    this.e = e; this.id = e.id
    this.seed = (e.id * 2.399) % 6.28
    this.phase = this.seed; this.steps = 0
    this.state = 'in'; this.t = 0
    this.lean = 0; this.roar = 0; this.eyeP = 0; this.eyeY = 0
    this.flash = 0; this.freeze = 0
    this.hit.set(0)
    this.first = true
    this.dist = e.dist; this.lane = e.lane
    this.dead = false
    this.gone = false
    this.vel.set(0, 0, 0)
    this.model.rotation.set(0, 0, 0); this.model.position.set(0, 0, 0)
    for (const a of this.stuck) a.removeFromParent()
    this.stuck.length = 0
  }

  // Etiketin asılacağı ve okun gideceği noktalar
  head(out) { return out.copy(this.group.position).setY(this.group.position.y + this.look.head * this.look.scale * this.grow() + (this.kind === 'cin' ? 0.25 : 0)) }
  chest(out) { return out.copy(this.group.position).setY(this.group.position.y + this.look.chest * this.look.scale) }
  grow() { return this.state === 'in' ? clamp(this.t / 0.45) : 1 }

  struck(power, dir) {
    this.flash = 1
    this.hit.kick(this.kind === 'puta' ? 7 : 5 + power)
    if (this.kind === 'tepegoz') this.roar = max(this.roar, 0.35)
    if (dir && this.kind !== 'puta') this.vel.addScaledVector(dir, this.kind === 'tepegoz' ? 0.6 : 2.4)
  }

  die(dir, mode) {
    if (this.dead) return
    this.dead = true
    this.state = 'out'; this.t = 0
    this.mode = mode
    this.flash = 1.3
    const k = this.kind === 'tepegoz' ? 0.25 : 1
    this.vel.set(dir.x * 6 * k, (this.kind === 'cin' ? 2 : 4.2) * k, dir.z * 6 * k)
    this.spin = (this.seed > 3 ? 1 : -1) * 2.2 * k
  }
}

export class Enemies {
  constructor(scene, assets, env) {
    this.scene = scene; this.assets = assets; this.env = env
    this.pool = {}
    this.live = new Map() // motor kimliği -> görünüm
    this.all = new Set()
    this.onStep = null
  }

  warm(kind, n) { for (let i = 0; i < n; i++) { const v = new EnemyView(kind, this.assets, this.env.haloTex); v.group.visible = false; this.scene.add(v.group); (this.pool[kind] ||= []).push(v) } }

  spawn(e) {
    const list = (this.pool[e.kind] ||= [])
    let v = list.pop()
    if (!v) { v = new EnemyView(e.kind, this.assets, this.env.haloTex); this.scene.add(v.group) }
    v.reset(e)
    v.group.visible = true
    this.live.set(e.id, v)
    this.all.add(v)
    if (e.boss) v.roar = 1.4
    return v
  }

  get(id) { return this.live.get(id) }

  // Motor düşmanı sildi; görünüm ok ulaşana dek yaşar
  detach(id) { const v = this.live.get(id); this.live.delete(id); return v }

  release(v) {
    v.group.visible = false
    this.all.delete(v)
    this.pool[v.kind].push(v)
  }

  clear() { for (const v of [...this.all]) this.release(v); this.live.clear() }

  place(dist, lane, out) {
    const z = -(FIELD.reach + (dist - FIELD.reach) * 0.82) // sahne derinliği hafif sıkıştırılır: uzaktakiler okunur kalsın
    const w = LANE_W * lerp(0.60, 1, smooth(FIELD.reach, 17, dist))
    const x = this.env.pathX(z) + lane * w
    return out.set(x, this.env.heightAt(x, z), z)
  }

  update(dt, time, speedOf) {
    for (const v of [...this.all]) this._one(v, dt, time, speedOf)
  }

  _one(v, dt, time, speedOf) {
    const { look, e } = v
    v.t += dt
    v.flash = damp(v.flash, 0, 9, dt)
    v.hit.update(dt)
    v.roar = damp(v.roar, 0, 1.3, dt)
    const alive = v.state !== 'out' && v.state !== 'lunge'
    const speed = v.kind === 'puta' ? 0 : alive ? (speedOf ? speedOf(e) : 1.6) : 0
    // sahnedeki konum motorunkini yumuşakça izler (geri itilme, devin çekilmesi)
    if (alive) {
      if (!v.detached) v.dist = damp(v.dist, e.dist, v.first ? 1000 : 9, dt)
      else v.dist -= speed * dt * 0.5
    }
    v.first = false
    this.place(v.dist, v.lane, v.pos)
    v.phase += (speed / look.stride) * dt * PI * 2 * (v.kind === 'koncolos' ? 0.9 : 1)
    const G = v.group, m = v.model
    if (v.state === 'in') {
      const k = clamp(v.t / 0.55)
      m.scale.setScalar(look.scale * (v.kind === 'puta' ? easeOutBack(k) : lerp(0.7, 1, k)))
      if (k >= 1) { v.state = 'go'; m.scale.setScalar(look.scale) }
    }
    if (alive) {
      v.vel.multiplyScalar(Math.exp(-7 * dt))
      G.position.copy(v.pos).addScaledVector(v.vel, 0.12)
      if (v.kind === 'cin') G.position.x += sin(time * 1.3 + v.seed) * 0.55 * smooth(6, 12, v.dist)
      // okçuya doğru bak
      const yaw = Math.atan2(-G.position.x * 0.55, 0.5 - G.position.z)
      G.rotation.y = damp(G.rotation.y, yaw, 6, dt)
    } else if (v.state === 'out') {
      const T = v.kind === 'tepegoz' ? 1.5 : 0.62
      v.vel.y -= (v.kind === 'cin' ? 2 : 11) * dt
      G.position.addScaledVector(v.vel, dt)
      const floor = this.env.heightAt(G.position.x, G.position.z)
      if (G.position.y < floor) { G.position.y = floor; v.vel.y *= -0.25; v.vel.x *= 0.8; v.vel.z *= 0.8 }
      if (v.kind !== 'puta') { m.rotation.x = damp(m.rotation.x, v.kind === 'tepegoz' ? -0.55 : -1.25, 5, dt); m.rotation.y += v.spin * dt }
      if (v.t > T) { this.release(v); return }
      const d = clamp(v.t / T)
      v.body.userData.u.uDissolve.value = v.glow.userData.u.uDissolve.value = 0.02 + d * 1.02
    } else if (v.state === 'lunge') { // terasa sıçrama
      const k = clamp(v.t / 0.42)
      G.position.lerpVectors(v.from, v.to, k)
      G.position.y += sin(k * PI) * 1.5
      if (k >= 1) { v.onLand?.(v); v.state = 'out'; v.t = 0; v.vel.set(0, 1.5, -3); v.spin = 0 }
    }
    if (v.state === 'in' || v.state === 'go') {
      const k = v.state === 'in' && v.kind !== 'puta' ? 1 - clamp(v.t / 0.6) : 0
      v.body.userData.u.uDissolve.value = v.glow.userData.u.uDissolve.value = k > 0 ? 0.02 + k : 0
    }
    // üşüme: mavi parıltı
    const cold = e.slowMs > 0 && alive ? 0.32 : 0
    v.body.userData.u.uFlash.value = v.flash * 0.9 + cold
    v.body.userData.u.uTint.value.set(cold && v.flash < 0.25 ? '#5fb4ff' : '#ffd9a8')
    v.glow.userData.u.uFlash.value = v.flash * 0.6
    v.lean = damp(v.lean, v.state === 'lunge' ? 0.5 : 0, 10, dt)

    if (v.rig) {
      if (v.kind === 'tepegoz') {
        v.eyeY = damp(v.eyeY, clamp(-G.position.x * 0.03, -0.3, 0.3), 5, dt)
        // ayak yere değdi mi?
        const st = Math.floor(v.phase / PI - 0.5)
        if (alive && st !== v.steps) { v.steps = st; this.onStep?.(v, st % 2 ? -1 : 1) }
      }
      ANIM[v.kind](v, v.rig, time, v.phase)
      if (v.halo) {
        const b = v.rig.b[v.kind === 'cin' ? 'head' : 'hand_R'].bone
        b.updateWorldMatrix(true, false)
        v.halo.position.setFromMatrixPosition(b.matrixWorld)
        if (v.kind === 'gulyabani') v.halo.position.add(TMP.set(0, 1.25 * look.scale, 0.1))
        G.worldToLocal(v.halo.position)
        v.halo.scale.setScalar((v.kind === 'cin' ? 2.6 : 2.0) * (1 + 0.08 * sin(time * 9 + v.seed)))
        v.halo.material.opacity = (v.kind === 'cin' ? 0.42 : 0.5) * (v.state === 'out' ? max(0, 1 - v.t * 3) : v.grow())
      }
    } else { m.rotation.x = v.state === 'out' ? m.rotation.x - dt * 3.2 : -v.hit.x * 0.22; m.rotation.z = v.hit.x * 0.05 }
  }

  // Terasa ulaşan düşman sıçrar ve kaybolur
  lunge(v, to, onLand) {
    v.state = 'lunge'; v.t = 0
    v.from = v.group.position.clone(); v.to = to.clone(); v.onLand = onLand
  }
}
const TMP = new Vector3()
