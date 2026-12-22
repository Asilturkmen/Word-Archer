// Kemikleri MODEL eksenlerinde döndüren küçük yardımcı + iki kemikli IK.
// Blender'dan hiç animasyon gelmiyor: bütün hareket kodla üretiliyor.
import { Euler, Quaternion, Vector3 } from 'three'
import { basis, clamp } from './util.js'

const R = new Quaternion(), E = new Euler(), PQ = new Quaternion()
const S = new Vector3(), D = new Vector3(), P = new Vector3(), J = new Vector3(), H = new Vector3()
const Q1 = new Quaternion(), Q2 = new Quaternion()

export class Rig {
  constructor(root) {
    this.root = root
    this.b = {}
    const pos = root.position.clone(), quat = root.quaternion.clone(), sc = root.scale.clone()
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1)
    root.updateMatrixWorld(true)
    root.traverse((o) => {
      if (!o.isBone) return
      const wq = o.getWorldQuaternion(new Quaternion())
      const pw = o.parent.getWorldQuaternion(new Quaternion())
      this.b[o.name] = { bone: o, wq, pwi: pw.clone().invert(), p0: o.position.clone(), wp: o.getWorldPosition(new Vector3()) }
    })
    root.position.copy(pos); root.quaternion.copy(quat); root.scale.copy(sc)
  }

  // Kemiği, ebeveynine göre model eksenlerinde döndür (radyan)
  rot(name, x = 0, y = 0, z = 0) {
    const e = this.b[name]
    if (!e) return
    R.setFromEuler(E.set(x, y, z, 'YXZ'))
    e.bone.quaternion.copy(e.pwi).multiply(R).multiply(e.wq)
  }

  // Kemiği model eksenlerinde kaydır
  move(name, x = 0, y = 0, z = 0) {
    const e = this.b[name]
    if (!e) return
    e.bone.position.set(x, y, z).applyQuaternion(e.pwi).add(e.p0)
  }

  // İki kemikli zinciri hedefe uzat. up/low/end kemik adları; target, pole dünya uzayında.
  // restPole: dinlenme pozunda dirseğin/dizin baktığı yön (model uzayı)
  limb(up, low, end, target, pole, restPole) {
    const u = this.b[up], l = this.b[low], e = this.b[end]
    if (!u.len) {
      u.len = u.wp.distanceTo(l.wp); l.len = l.wp.distanceTo(e.wp)
      u.rest = basis(D.subVectors(l.wp, u.wp), restPole, new Quaternion()).invert().multiply(u.wq)
      l.rest = basis(D.subVectors(e.wp, l.wp), restPole, new Quaternion()).invert().multiply(l.wq)
    }
    const k = this.root.scale.x
    const a = u.len * k, b = l.len * k
    u.bone.parent.updateWorldMatrix(true, false)
    u.bone.parent.getWorldQuaternion(PQ)
    S.setFromMatrixPosition(u.bone.matrixWorld.multiplyMatrices(u.bone.parent.matrixWorld, u.bone.matrix.compose(u.bone.position, u.bone.quaternion, u.bone.scale)))
    D.subVectors(target, S)
    const d = clamp(D.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.9995)
    D.normalize()
    P.copy(pole).addScaledVector(D, -pole.dot(D)).normalize()
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)
    J.copy(S).addScaledVector(D, a * cosA).addScaledVector(P, a * Math.sqrt(1 - cosA * cosA)) // eklem
    H.copy(S).addScaledVector(D, d)
    // üst kemik
    basis(D.subVectors(J, S), P, Q1).multiply(u.rest)
    u.bone.quaternion.copy(PQ).invert().multiply(Q1)
    // alt kemik
    basis(D.subVectors(H, J), P, Q2).multiply(l.rest)
    l.bone.quaternion.copy(Q1).invert().multiply(Q2)
    return Q2 // uç kemiğin ebeveyn yönelimi (dünya)
  }

  // Uç kemiğe dünya yönelimi ver: model uzayındaki bind yönelimi + dünya dönüşü
  aimEnd(end, parentWorldQ, worldDelta) {
    const e = this.b[end]
    e.bone.quaternion.copy(parentWorldQ).invert().multiply(worldDelta).multiply(e.wq)
  }
}
