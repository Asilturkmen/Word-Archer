import { Matrix4, Quaternion, Vector3 } from 'three'

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3)
export const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
export const easeOutBack = (t) => { t = clamp(t) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t }
export const rand = (a, b) => a + Math.random() * (b - a)
export const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a }

// Yay: ikincil hareketlerin (kulak, sakal, sendeleme, kirişin titremesi) tamamı bununla
export class Spring {
  constructor(k = 120, c = 12, x = 0) { this.k = k; this.c = c; this.x = x; this.v = 0; this.t = x }
  kick(v) { this.v += v; return this }
  set(x) { this.x = x; this.t = x; this.v = 0 }
  update(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / n
    for (let i = 0; i < n; i++) {
      this.v += ((this.t - this.x) * this.k - this.v * this.c) * h
      this.x += this.v * h
    }
    return this.x
  }
}

const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M = new Matrix4()
// Y ekseni `dir`, Z ekseni `pole`a olabildiğince yakın bir yönelim
export function basis(dir, pole, out = new Quaternion()) {
  Y.copy(dir).normalize()
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y))
  if (Z.lengthSq() < 1e-8) Z.set(Y.y, Y.z, Y.x).addScaledVector(Y, -(Y.y * Y.x + Y.z * Y.y + Y.x * Y.z))
  Z.normalize()
  X.crossVectors(Y, Z)
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z))
}
