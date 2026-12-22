// Okçu: iskelet hazır animasyon taşımaz. Duruş, nişan, gerilme ve bırakma tamamen kodla çözülür;
// bu yüzden yay her zaman yazma ilerlemesiyle birebir gerilir.
import { CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import { makeMaterial } from './materials.js'
import { Rig } from './rig.js'
import { Cape, Tail } from './cloth.js'
import { Spring, basis, clamp, damp, easeInOut, easeOut, lerp, smooth, wrapAngle } from './util.js'

const UP = new Vector3(0, 1, 0)
const REST_Z = 0.145, DRAW_Z = 0.495 // kirişin yaya uzaklığı (boş / tam gerili farkı)
const v = () => new Vector3()

export class Archer {
  constructor(scene, assets) {
    this.group = new Group()
    scene.add(this.group)
    this.root = assets.character('archer')
    this.root.scale.setScalar(1.06)
    this.group.add(this.root)
    const mat = this.mat = makeMaterial({ rim: 1.15, dissolve: true, noise: 5 })
    this.root.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false } })
    this.bow = this.root.getObjectByName('bow')
    this.arrow = this.root.getObjectByName('arrow')
    this.group.add(this.bow, this.arrow) // dünya uzayında sürülürler
    this.rig = new Rig(this.root)
    this.string = [0, 1].map(() => {
      const m = new Mesh(new CylinderGeometry(0.0035, 0.0035, 1, 5), new MeshBasicMaterial({ color: '#f5e9d2' }))
      m.frustumCulled = false
      this.group.add(m)
      return m
    })
    this.cape = new Cape(scene)
    this.scarf = new Tail(scene)

    this.w = 0 // 0 rahat duruş, 1 nişan
    this.wantAim = 0
    this.facing = 0 // gövdenin baktığı yön (dünya, 0 = kameraya)
    this.wantFacing = 0.42
    this.aimDir = new Vector3(0, -0.05, -1).normalize()
    this.aimTarget = new Vector3(1.8, 0, -20)
    this.draw = 0 // 0..1 yazma ilerlemesi (hedef)
    this.pull = 0 // görünen gerilme
    this.t = 9 // son bırakmadan beri geçen süre
    this.snap = new Spring(2300, 13)
    this.kick = new Spring(170, 15)
    this.recoil = new Spring(130, 13)
    this.flinch = new Spring(110, 10)
    this.cheer = 0
    this.look = { yaw: 0, pitch: 0 }
    this.gust = new Vector3()
    this.puff = 0
    this.nock = v(); this.grip = v(); this.tip = v()
    this.aimQ = new Quaternion(); this.bowQ = new Quaternion()
    this.bodies = [{ a: v(), b: v(), r: 0.2 }, { a: v(), b: v(), r: 0.235 }]
    this.tmp = { chest: new Matrix4(), inv: new Matrix4(), a: v(), b: v(), c: v(), f: v(), l: v(), q: new Quaternion(), q2: new Quaternion(), g0: v(), g1: v(), h0: v(), h1: v(), p: v() }
  }

  // 'menu' kameraya bakar, 'play' vadiye döner
  stance(name) {
    this.mode = name
    this.wantFacing = name === 'play' ? Math.PI * 0.62 : name === 'win' ? -0.35 : 0.42
    this.wantAim = name === 'play' ? 1 : 0
  }

  aimAt(p) { this.aimTarget.copy(p) }

  setDraw(x) { this.draw = clamp(x) }

  // Oku bırak: ok görseli buradan (tip/aimDir) çıkar
  release(power = 1) {
    this.snap.x = Math.max(this.pull, 0.35)
    this.snap.v = 0
    this.pullAt = Math.max(this.pull, 0.45)
    this.pull = 0
    this.draw = 0
    this.t = 0
    this.kick.kick(5 + power * 1.6)
    this.recoil.kick(1.2 + power * 0.5)
    this.puff = Math.min(1.6, this.puff + 0.5 + power * 0.18)
  }

  hurt() { this.flinch.kick(6.5); this.puff = 1.6 }
  slip() { this.flinch.kick(1.6) }

  update(dt, time) {
    const { rig, tmp } = this
    const k = 1.06
    this.t += dt * (this.draw > 0.01 ? 1.7 : 1)
    this.w = damp(this.w, Math.max(this.wantAim, this.draw > 0 ? 1 : 0), this.draw > 0 ? 11 : 6, dt)
    const w = this.w
    const kick = this.kick.update(dt), recoil = this.recoil.update(dt), flinch = this.flinch.update(dt), snap = this.snap.update(dt)
    this.facing += wrapAngle(this.wantFacing - this.facing) * (1 - Math.exp(-6 * dt))

    // ── nişan yönü ──
    const chestY = 1.36
    tmp.a.copy(this.aimTarget).sub(tmp.b.set(this.group.position.x, this.group.position.y + chestY, this.group.position.z)).normalize()
    this.aimDir.lerp(tmp.a, 1 - Math.exp(-15 * dt)).normalize()
    const T = this.aimDir

    // ── yeniden yükleme zaman çizelgesi (sn) ──
    const t = this.t
    const loaded = smooth(0.30, 0.42, t)
    const wantPull = loaded > 0.5 ? this.draw : 0
    this.pull = damp(this.pull, wantPull, wantPull > this.pull ? 26 : 12, dt)
    const pull = this.pull

    // ── gövde ──
    const breathe = Math.sin(time * 1.7), sway = Math.sin(time * 0.85)
    const root = this.root
    root.rotation.y = this.facing
    const crouch = lerp(0.012 + 0.006 * breathe, 0.045 + 0.012 * pull + 0.004 * breathe, w)
    // kalça, rahat duruşta tek bacağa yaslanır
    rig.move('hips', lerp(0.028, 0, w), -crouch, lerp(0, -0.012 * pull - recoil * 0.03, w))
    rig.rot('hips', lerp(0.01, 0.02, w), lerp(0.10, 0, w), lerp(0.045, 0, w))
    const aimYaw = Math.atan2(T.x, T.z) // hedefin dünya yönü
    const rel = wrapAngle(aimYaw - this.facing)
    const twist = clamp(rel, -1.5, 1.5) * 0.16 * w
    const pitch = -Math.asin(clamp(T.y, -1, 1))
    const jolt = flinch * 0.16
    rig.rot('spine', lerp(0.02 + 0.012 * breathe, 0.03, w) - jolt, lerp(-0.05, twist, w), lerp(-0.03, 0, w) + recoil * 0.02 * w)
    rig.rot('chest', lerp(0.015 * breathe - 0.02, 0.01 * breathe, w) - jolt * 0.6, lerp(0.02 * sway, twist, w), lerp(-0.02, 0.06 - pitch * 0.55, w))

    // ── baş: nişanda hedefe, rahatken etrafa bakar ──
    const idleYaw = 0.22 * Math.sin(time * 0.37) + 0.14 * Math.sin(time * 0.83 + 1)
    const headYaw = clamp(rel - twist * 2, -1.45, 1.45)
    this.look.yaw = damp(this.look.yaw, lerp(idleYaw, headYaw, w), 12, dt)
    rig.rot('neck', lerp(0.02, 0.06, w), this.look.yaw * 0.42, 0)
    rig.rot('head', lerp(0.03 * Math.sin(time * 0.6), pitch * 0.8 + 0.02, w) + jolt * 0.8, this.look.yaw * 0.58, lerp(0.05 * sway, 0.10 * pull, w))
    root.updateMatrixWorld(true)

    // ── bacaklar: ayaklar yerde sabit ──
    const cf = Math.cos(this.facing), sf = Math.sin(this.facing)
    const local = (x, y, z, out) => out.set(this.group.position.x + (x * cf + z * sf) * k, this.group.position.y + y * k, this.group.position.z + (-x * sf + z * cf) * k)
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      const spread = lerp(s > 0 ? 0.135 : 0.105, 0.235, w), fwd = lerp(s > 0 ? 0.05 : -0.02, s > 0 ? 0.05 : -0.05, w)
      local(spread * s, 0.115, fwd - 0.02, tmp.a)
      local(spread * s * 1.6, 0.5, 3, tmp.b).sub(this.group.position).normalize()
      const q = rig.limb(`legU_${L}`, `legL_${L}`, `foot_${L}`, tmp.a, tmp.b, FWD)
      tmp.q.setFromAxisAngle(UP, this.facing + s * lerp(0.28, 0.42, w))
      rig.aimEnd(`foot_${L}`, q, tmp.q)
    }

    // ── yay ve eller ──
    const f = tmp.f.set(sf, 0, cf) // gövdenin önü
    const sL = tmp.l.setFromMatrixPosition(rig.b.armU_L.bone.matrixWorld)
    // nişan pozu
    tmp.g1.copy(sL).addScaledVector(T, 0.50 * k + recoil * 0.02 + kick * 0.012).addScaledVector(f, 0.16)
    tmp.g1.y += 0.085 * k - (1 - Math.max(pull, 0.35)) * 0.05 * (this.draw > 0 ? 1 : 1.6)
    // rahat poz: yay yanında, ucu yere yakın
    local(0.395 + 0.008 * sway, 0.735 + 0.006 * breathe, 0.13, tmp.g0)
    const joy = easeInOut(clamp(this.cheer))
    if (joy > 0) { local(0.56, 1.80 + 0.03 * Math.sin(time * 9) * joy, 0.02, tmp.a); tmp.g0.lerp(tmp.a, joy) } // sevinç: yay yana ve yukarı kalkar
    this.grip.lerpVectors(tmp.g0, tmp.g1, w)
    // yönelim: +Z hedefe, +Y yukarı (hafif yatık)
    const cant = 0.16
    tmp.a.copy(UP).addScaledVector(f, cant).addScaledVector(T, kick * 0.055)
    zBasis(T, tmp.a, this.aimQ)
    const tilt = lerp(0.13, 0.40, joy)
    tmp.b.copy(f).multiplyScalar(lerp(0.75, 0.30, joy)).addScaledVector(tmp.c.set(cf, 0, -sf), lerp(0.65, 1, joy))
    tmp.a.set(cf * tilt, 1, -sf * tilt).addScaledVector(f, 0.06 + 0.02 * sway)
    zBasis(tmp.b, tmp.a, tmp.q)
    this.bowQ.slerpQuaternions(tmp.q, this.aimQ, w)
    this.bow.position.copy(this.grip)
    this.bow.quaternion.copy(this.bowQ)
    this.bow.scale.setScalar(k)
    const bend = t < 0.30 ? snap : pull
    this.bow.morphTargetInfluences[0] = bend
    const fwdB = tmp.a.set(0, 0, 1).applyQuaternion(this.bowQ)
    const upB = tmp.b.set(0, 1, 0).applyQuaternion(this.bowQ)
    // sol el
    rig.limb('armU_L', 'armL_L', 'hand_L', tmp.c.copy(this.grip).addScaledVector(fwdB, lerp(-0.02, -0.075, w)).addScaledVector(upB, lerp(0.06, 0, w)), tmp.p.set(0, -1, 0).addScaledVector(f, -0.35).addScaledVector(tmp.h0.set(cf, 0, -sf), lerp(0.5, 0.15, w)), BACK)

    // kiriş ve sağ el
    const zN = -(REST_Z + DRAW_Z * bend) * k
    this.nock.copy(this.grip).addScaledVector(fwdB, zN)
    const nockTrue = tmp.h1.copy(this.grip).addScaledVector(fwdB, -(REST_Z + DRAW_Z * pull) * k)
    // bırakma sonrası sağ elin yolu: geri savrul -> sadak -> kirişe dön
    const hand = tmp.p
    if (t < 0.42) {
      const back = tmp.g0.copy(this.grip).addScaledVector(fwdB, -(REST_Z + DRAW_Z * (this.pullAt || 0.6)) * k - easeOut(t / 0.10) * 0.13)
      local(-0.245, 0.985, -0.06, tmp.g1) // sadak
      const a = easeInOut((t - 0.08) / 0.15), b = easeInOut((t - 0.25) / 0.17)
      hand.copy(back).lerp(tmp.g1, a)
      hand.y += Math.sin(a * Math.PI) * 0.05
      hand.lerp(nockTrue, b)
      hand.y += Math.sin(b * Math.PI) * 0.09
    } else hand.copy(nockTrue)
    // rahat poz: el belde
    local(-0.255, 0.985, 0.085, tmp.h0)
    if (this.cheer > 0.01) { local(-0.30, 1.50 + 0.05 * Math.sin(time * 9 + 1), 0.18, tmp.c); tmp.h0.lerp(tmp.c, easeInOut(this.cheer)) }
    hand.lerp(tmp.h0, 1 - w)
    tmp.c.copy(hand).addScaledVector(fwdB, -0.07 * w)
    tmp.g0.copy(T).multiplyScalar(-1.0 * w).addScaledVector(UP, lerp(-0.25, 0.42, w)).addScaledVector(f, lerp(-0.55, 0.12, w)).addScaledVector(tmp.g1.set(-cf, 0, sf), 1 - w)
    rig.limb('armU_R', 'armL_R', 'hand_R', tmp.c, tmp.g0, BACK)
    rig.rot('hand_R', 0, 0, 0)

    // ok: sadaktan çıkınca elde, sonra kirişte
    const inHand = t > 0.235 && w > 0.35
    this.arrow.visible = inHand
    if (inHand) {
      const b = smooth(0.25, 0.42, t)
      this.arrow.position.copy(t < 0.42 ? hand : this.nock)
      tmp.g1.set(-cf * 0.2, 1, sf * 0.2).addScaledVector(f, -0.5)
      zBasis(tmp.g1, f, tmp.q)
      this.arrow.quaternion.slerpQuaternions(tmp.q, this.bowQ, b)
      this.arrow.scale.setScalar(k)
    }
    this.tip.copy(this.nock).addScaledVector(fwdB, 0.85 * k)

    // kiriş: iki ince silindir
    const ny = lerp(0.635, 0.520, bend) * k, nz = lerp(-0.060, -0.368, bend) * k
    this.string.forEach((m, i) => {
      const end = tmp.g0.copy(this.grip).addScaledVector(upB, i ? -ny : ny).addScaledVector(fwdB, nz)
      tmp.g1.subVectors(this.nock, end)
      const len = tmp.g1.length()
      m.position.copy(end).addScaledVector(tmp.g1, 0.5)
      m.quaternion.setFromUnitVectors(UP, tmp.g1.divideScalar(len))
      m.scale.set(1, len, 1)
    })

    // ── kumaş ──
    root.updateMatrixWorld(true)
    const chest = rig.b.chest
    // göğüs kemiğinin dinlenme -> şimdi dönüşümü
    tmp.chest.copy(chest.bone.matrixWorld).multiply(tmp.inv.copy(this.bindInv()))
    const toWorld = (l, o) => o.copy(l).applyMatrix4(tmp.chest)
    const [c0, c1] = this.bodies
    toWorld(tmp.a.set(0, 1.26, 0.0), c0.a); toWorld(tmp.a.set(0, 0.98, 0.0), c0.b); c0.r = 0.185 * k
    c1.a.copy(c0.b); local(0, 0.42, 0, c1.b); c1.r = 0.262 * k
    this.puff = damp(this.puff, 0, 2.4, dt)
    this.gust.set(-0.9, 0.25, 2.6).multiplyScalar(1 + this.puff * 1.8)
    const back = tmp.b.copy(f).negate()
    this.gust.addScaledVector(back, 0.8)
    this.cape.update(dt, time, toWorld, this.bodies, back, this.gust, this.group.position.y + 0.03)
    toWorld(tmp.a.set(0.118, 1.375, -0.115), tmp.c)
    this.scarf.update(dt, time, tmp.c, this.bodies, tmp.a.set(0.25, 1, 0.1), this.gust, this.group.position.y + 0.05)
  }

  bindInv() {
    if (!this._bi) {
      const e = this.rig.b.chest
      this._bi = new Matrix4().compose(e.wp, e.wq, new Vector3(1, 1, 1)).invert()
    }
    return this._bi
  }
}

const FWD = new Vector3(0, 0, 1), BACK = new Vector3(0, 0, -1)
const X = v(), Y = v(), Z = v(), M = new Matrix4()
function zBasis(z, up, out) {
  Z.copy(z).normalize(); X.crossVectors(up, Z).normalize(); Y.crossVectors(Z, X)
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z))
}
export { zBasis }
