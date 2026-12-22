// Vadi: arazi, peribacaları, bitki örtüsü, gökyüzü ve gün döngüsü.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight,
  InstancedMesh, Matrix4, Mesh, Points, Quaternion, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3, Euler,
} from 'three'
import { mulberry32 } from '../lib/rng.js'
import { makeMaterial, shared } from './materials.js'
import { clamp, damp, lerp, smooth } from './util.js'

const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), E = new Euler()
const dir = (az, el) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)) }

// Gün döngüsünün ana kareleri. 0 altın saat -> 1 gün batımı -> 2 alacakaranlık -> 3 gece -> 4 şafak -> 0
const KEYS = [
  { top: '#4f79c4', mid: '#f0b48e', hor: '#ffdca2', sun: '#ffc98a', lightC: '#ffc284', light: 3.5, ld: dir(26, 19), sd: dir(21, 11), sunK: 1, hs: '#b9c0f2', hg: '#c08a72', h: 1.35, fa: '#eab99c', fb: '#ffdcaa', rim: '#ffcf98', rk: 0.9, stars: 0, moon: 0, lit: 0.12, glow: 1.3, ca: '#fff0d8', cb: '#d99aa0', ex: 1.0 },
  { top: '#3a4795', mid: '#e27d78', hor: '#ffb469', sun: '#ff9b57', lightC: '#ff9a5e', light: 3.3, ld: dir(24, 12), sd: dir(15, 4.6), sunK: 1.25, hs: '#9a97e0', hg: '#a4615f', h: 1.25, fa: '#cc8286', fb: '#ffb673', rim: '#ff9f63', rk: 1.25, stars: 0.05, moon: 0, lit: 0.5, glow: 1.6, ca: '#ffc48d', cb: '#a4587f', ex: 1.02 },
  { top: '#1c2a66', mid: '#87589a', hor: '#f58c6c', sun: '#ff7d62', lightC: '#ff8f78', light: 1.7, ld: dir(22, 11), sd: dir(12, -2), sunK: 0.7, hs: '#7f8bdc', hg: '#604a78', h: 1.25, fa: '#76619a', fb: '#e88472', rim: '#ff9a8a', rk: 1.0, stars: 0.5, moon: 0.5, lit: 0.85, glow: 1.9, ca: '#e58a8e', cb: '#54407f', ex: 1.05 },
  { top: '#0a1436', mid: '#1c3069', hor: '#4a68a6', sun: '#86a8ff', lightC: '#a9c6ff', light: 1.9, ld: dir(-34, 36), sd: dir(-9, 8.2), sunK: 0.25, hs: '#5f7fd0', hg: '#2b2c58', h: 1.15, fa: '#2d437c', fb: '#5474b4', rim: '#9dc0ff', rk: 1.1, stars: 1, moon: 1, lit: 1, glow: 2.1, ca: '#54699f', cb: '#1b2a5c', ex: 1.12 },
  { top: '#5b86cc', mid: '#f3abb0', hor: '#ffe2b4', sun: '#ffd6a6', lightC: '#ffd2a4', light: 2.7, ld: dir(-30, 16), sd: dir(-22, 4), sunK: 0.9, hs: '#b5c2f4', hg: '#b58a86', h: 1.35, fa: '#e6b0ae', fb: '#ffe0b8', rim: '#ffd3ae', rk: 0.9, stars: 0.05, moon: 0.1, lit: 0.35, glow: 1.4, ca: '#fff1e4', cb: '#d797b0', ex: 1.0 },
].map((k) => { const o = { ...k }; for (const c of ['top', 'mid', 'hor', 'sun', 'lightC', 'hs', 'hg', 'fa', 'fb', 'rim', 'ca', 'cb']) o[c] = new Color(k[c]); return o })

const SKY_V = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }'
const SKY_F = /* glsl */`
varying vec3 vD; uniform vec3 uTop, uMid, uHor, uSunC, uFogA, uCA, uCB, uSunD, uMoonD; uniform float uStars, uMoon, uSunK, uTime;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a * n(p); p = p * 2.03 + 17.7; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vD); float y = d.y;
  vec3 c = mix(uHor, uMid, smoothstep(-.01, .15, y)); c = mix(c, uTop, smoothstep(.07, .52, y));
  c = mix(uFogA, c, smoothstep(-.10, .03, y));
  float sd = max(dot(d, uSunD), 0.);
  c += uSunC * uSunK * (pow(sd, 7.) * .16 + pow(sd, 60.) * .28 + pow(sd, 420.) * .5);
  // yıldızlar
  vec2 sp = vec2(atan(d.x, -d.z), asin(clamp(y, -1., 1.))) * 34.; vec2 si = floor(sp), sf = fract(sp) - .5; float r = h(si);
  float tw = .65 + .35 * sin(uTime * (1. + r * 3.) + r * 60.);
  float st = smoothstep(.10 * r + .02, .0, length(sf - (vec2(h(si + 3.), h(si + 7.)) - .5) * .7)) * step(.62, r) * tw;
  c += vec3(.85, .92, 1.) * st * uStars * smoothstep(.02, .16, y) * 1.5;
  // güneş ve hilal
  c = mix(c, uSunC * 3.4, smoothstep(.99925, .99955, dot(d, uSunD)) * step(-.03, uSunD.y) * step(uMoon, .6) * uSunK);
  float m = smoothstep(.99962, .99972, dot(d, uMoonD)) * (1. - smoothstep(.99962, .99974, dot(d, normalize(uMoonD + vec3(.013, .007, 0.)))));
  c = mix(c, vec3(1.25, 1.2, 1.02) * 1.5, m * uMoon);
  c += vec3(.35, .45, .75) * pow(max(dot(d, uMoonD), 0.), 90.) * .5 * uMoon;
  // bulut şeritleri: iki tonlu, kenarları keskin
  vec2 u = vec2(atan(d.x, -d.z) * 2.1 + uTime * .0022, y * 11.);
  float f = fbm(u * vec2(1., 1.15)) + .10 * sin(u.x * 1.3 + 2.);
  float band = smoothstep(.025, .09, y) * (1. - smoothstep(.26, .55, y));
  float a = smoothstep(.555, .585, f) * band;
  float lit = smoothstep(-.02, .06, f - fbm((u + vec2(uSunD.x * .22, -.30)) * vec2(1., 1.15)));
  c = mix(c, mix(uCB, uCA, lit * .85 + .15 * sd), a * .72);
  gl_FragColor = vec4(c, 1.);
}`

export const PLAY_CENTER = new Vector3(1.6, -1.6, -17)

export function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.22, 'rgba(255,255,255,.55)'); r.addColorStop(0.55, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

export class Env {
  constructor(scene, assets) {
    this.scene = scene
    this.grid = assets.grid
    this.assets = assets
    this.tod = 1
    this.group = new Group()
    scene.add(this.group)
    this.rng = mulberry32(77)
    this._lights()
    this._sky()
    this._land()
    this._plants()
    this._things()
    this._motes()
    this.setTod(1)
  }

  // ── zemin ──
  heightAt(x, z) {
    const g = this.grid
    const u = clamp(x - g.x0, 0, g.nx - 1.001), v = clamp(-z - g.y0, 0, g.ny - 1.001)
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
    const H = (ii, jj) => g.h[jj * g.nx + ii]
    return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b
  }
  pathX(z) {
    const v = clamp(-z, 0, this.grid.ny - 1.001), j = Math.floor(v)
    return lerp(this.grid.path[j], this.grid.path[j + 1], v - j)
  }

  _lights() {
    this.sun = new DirectionalLight(0xffffff, 3)
    this.sun.castShadow = true
    const s = this.sun.shadow
    s.camera.left = -17; s.camera.right = 17; s.camera.top = 21; s.camera.bottom = -21; s.camera.near = 5; s.camera.far = 130
    s.mapSize.set(2048, 2048); s.bias = -0.0006; s.normalBias = 0.05; s.radius = 3.2
    this.hemi = new HemisphereLight(0xffffff, 0xffffff, 1)
    this.scene.add(this.sun, this.sun.target, this.hemi)
    this.sun.target.position.copy(PLAY_CENTER)
  }

  _sky() {
    const u = this.skyU = {
      uTop: { value: new Color() }, uMid: { value: new Color() }, uHor: { value: new Color() }, uSunC: { value: new Color() }, uFogA: shared.uFogA,
      uCA: { value: new Color() }, uCB: { value: new Color() }, uSunD: { value: new Vector3() }, uMoonD: { value: dir(-10.5, 8.0) },
      uStars: { value: 0 }, uMoon: { value: 0 }, uSunK: { value: 1 }, uTime: shared.uTime,
    }
    const m = new Mesh(new SphereGeometry(10, 32, 20), new ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: u, side: BackSide, depthWrite: false }))
    m.frustumCulled = false
    m.renderOrder = 10 // en son: yalnız boş pikseller
    this.scene.add(m)
  }

  _land() {
    this.mats = {
      body: makeMaterial({ rim: 0.55 }),
      leaf: makeMaterial({ rim: 1, wind: 0.0016, soft: 0.38 }),
      grass: makeMaterial({ rim: 0.5, wind: 0.62, double: true, soft: 0.85 }),
      flower: makeMaterial({ rim: 0.8, wind: 0.30, double: true, soft: 0.6 }),
      windows: makeMaterial({ glow: 1.5, windows: true }),
      glow: makeMaterial({ glow: 1.6 }),
    }
    for (const [file, name, cast] of [['valley', 'terrain', false], ['valley', 'rocks', true], ['terrace', 'castle', false], ['terrace', 'ridges', false], ['terrace', 'terrace', true]]) {
      for (const p of this.assets.parts(file, name)) {
        const m = new Mesh(p.geometry, p.slot === 'glow' ? this.mats.windows : this.mats.body)
        m.castShadow = cast && p.slot !== 'glow'
        m.receiveShadow = name !== 'castle' && name !== 'ridges' && p.slot !== 'glow'
        m.matrixAutoUpdate = false
        this.group.add(m)
      }
    }
  }

  scatter(name, mat, places, { cast = false, tint = null } = {}) {
    const C = new Color()
    const out = []
    for (const p of this.assets.parts('props', name)) {
      const im = new InstancedMesh(p.geometry, p.slot === 'glow' ? this.mats.glow : mat, places.length)
      places.forEach((o, i) => {
        P.set(o.x, o.y ?? this.heightAt(o.x, o.z), o.z)
        im.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(o.rx || 0, o.r || 0, 0)), S.setScalar(o.s || 1)))
        if (tint) im.setColorAt(i, C.copy(tint(i, o)))
      })
      im.castShadow = cast && p.slot !== 'glow'
      im.receiveShadow = p.slot !== 'glow'
      im.computeBoundingSphere()
      this.group.add(im)
      out.push(im)
    }
    return out
  }

  _plants() {
    const r = this.rng
    const spots = (n, zMin, zMax, near, far, pow = 1.6) => {
      const out = []
      let guard = 0
      while (out.length < n && guard++ < n * 8) {
        const z = -lerp(zMin, zMax, Math.pow(r(), pow))
        const side = r() < 0.5 ? -1 : 1
        const x = this.pathX(z) + side * lerp(near, far, Math.pow(r(), 1.25))
        const clump = Math.sin(x * 1.1 + z * 0.7) + Math.sin(x * 0.43 - z * 0.9 + 2)
        if (clump < -0.35 && r() < 0.8) continue
        out.push({ x, z, r: r() * 6.28, s: lerp(0.75, 1.55, r()) })
      }
      return out
    }
    const a = new Color('#ffffff'), b = new Color('#c9c26a'), c = new Color('#ff9d6b')
    this.grass = this.scatter('grass', this.mats.grass, spots(2600, 2.2, 52, 2.3, 13), { tint: (i, o) => { const t = 0.5 + 0.5 * Math.sin(o.x * 0.6 + o.z * 0.35); return a.clone().lerp(b, t * 0.8).lerp(c, i % 17 === 0 ? 0.3 : 0) } })
    this.flowers = [
      ...this.scatter('poppy', this.mats.flower, spots(170, 2.2, 34, 2.4, 9).map((o) => ({ ...o, s: o.s * 0.95 }))),
      ...this.scatter('tulip', this.mats.flower, spots(26, 2.0, 11, 2.6, 6.5).map((o) => ({ ...o, s: o.s * 0.85 }))),
    ]
    const trees = [[-7.6, 15], [-8.4, 17.2], [-7.2, 27], [-8.8, 29], [-6.4, 40], [-7.6, 43], [11.2, 15.5], [12.2, 17.6], [10.6, 28.5], [11.8, 37], [9.6, 47], [10.8, 49], [-6.2, 57], [8.4, 62], [-9.5, 9], [13.6, 8.2]]
    this.scatter('poplar', this.mats.leaf, trees.map(([x, z]) => ({ x: x + 1.2, z: -z, y: this.heightAt(x + 1.2, -z) - 0.1, r: r() * 6, s: lerp(0.62, 1.12, r()) })), { cast: true })
  }

  _things() {
    const halo = this.haloTex = glowTexture()
    this.halos = []
    const L = [[-3.9, 7], [4.4, 11.5], [-3.6, 17.5], [4.0, 24], [-3.4, 31], [3.6, 39], [-3.2, 48]]
    const spots = L.map(([dx, z]) => { const x = this.pathX(-z) + dx; return { x, z: -z, y: this.heightAt(x, -z) - 0.05, r: dx < 0 ? 0 : Math.PI, s: 1.25 } })
    spots.push({ x: -4.35, y: -0.02, z: -0.15, r: 0.35, s: 1.12 }) // terastaki fener
    this.scatter('lantern', this.mats.body, spots, { cast: true })
    for (const s of spots) {
      const sp = new Sprite(new SpriteMaterial({ map: halo, color: '#ff9d3c', blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }))
      sp.position.set(s.x + Math.cos(s.r) * 0.38 * s.s, s.y + 1.6 * s.s, s.z - Math.sin(s.r) * 0.38 * s.s)
      sp.scale.setScalar(2.6)
      this.group.add(sp)
      this.halos.push(sp)
    }
    this.lanternPos = this.halos[this.halos.length - 1].position.clone()

    const sx = this.pathX(-10) + 4.9
    this.stonePos = new Vector3(sx, this.heightAt(sx, -10) - 0.05, -10)
    this.scatter('stone', this.mats.body, [{ x: sx, z: -10, y: this.stonePos.y, r: -0.28, s: 1.15 }], { cast: true })

    this.balloons = ['balloon1', 'balloon2', 'balloon3'].map((n, i) => {
      const g = new Group()
      for (const p of this.assets.parts('props', n)) g.add(new Mesh(p.geometry, p.slot === 'glow' ? this.mats.glow : this.mats.body))
      const [x, y, z, s] = [[-41, 9.5, -104, 1.9], [23, 8.0, -98, 1.45], [4.5, 12.5, -150, 1.6]][i]
      g.position.set(x, y, z); g.scale.setScalar(s); g.userData.y = y; g.userData.x = x
      this.group.add(g)
      return g
    })

    const bird = this.assets.parts('props', 'pigeon')[0]
    this.birdMat = makeMaterial({ rim: 0.4, flap: true, double: true })
    this.birds = new InstancedMesh(bird.geometry, this.birdMat, 14)
    this.birds.instanceMatrix.setUsage(DynamicDrawUsage)
    this.birds.frustumCulled = false
    this.flock = Array.from({ length: 14 }, (_, i) => ({ a: i * 0.16 + (i % 3) * 0.05, r: 1 + (i % 4) * 0.13, h: (i % 5) * 0.5, p: i * 1.7 }))
    this.flockA = 0
    this.scare = 0
    this.group.add(this.birds)
  }

  _motes() {
    const N = 150
    const pos = new Float32Array(N * 3), seed = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = lerp(-9, 12, this.rng()); pos[i * 3 + 1] = lerp(-1.6, 3.4, this.rng()); pos[i * 3 + 2] = lerp(-26, 3, this.rng())
      seed[i] = this.rng() * 100
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('seed', new BufferAttribute(seed, 1))
    this.moteU = { uTime: shared.uTime, uC: { value: new Color('#ffd28a') }, uK: { value: 0.5 }, uPx: { value: 900 }, uFly: { value: 0 } }
    this.motes = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: this.moteU,
      vertexShader: `attribute float seed; uniform float uTime, uPx, uFly; varying float vA;
        void main(){ vec3 p = position; float t = uTime * .35 + seed;
          p += vec3(sin(t * 1.1) * .9, sin(t * .7 + 2.) * .5, cos(t * .9) * .8) * (1. + uFly * .8);
          vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          float tw = .5 + .5 * sin(uTime * (1.2 + fract(seed) * 2.) + seed * 7.);
          vA = mix(.35 + .4 * tw, pow(tw, 3.) * 1.6, uFly) * smoothstep(1.5, 5., -mv.z);
          gl_PointSize = uPx * mix(.012, .024, uFly) * (.6 + fract(seed * 3.7)) / -mv.z; }`,
      fragmentShader: 'uniform vec3 uC; uniform float uK; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.2); gl_FragColor = vec4(uC * 2.2, a * vA * uK); }',
    }))
    this.motes.frustumCulled = false
    this.group.add(this.motes)
  }

  // ── gün döngüsü ──
  setTod(t) {
    t = ((t % 5) + 5) % 5
    this.tod = t
    const i = Math.floor(t), f = smooth(0, 1, t - i)
    const A = KEYS[i], B = KEYS[(i + 1) % 5]
    const U = this.skyU, L = (k) => lerp(A[k], B[k], f)
    U.uTop.value.lerpColors(A.top, B.top, f); U.uMid.value.lerpColors(A.mid, B.mid, f); U.uHor.value.lerpColors(A.hor, B.hor, f)
    U.uSunC.value.lerpColors(A.sun, B.sun, f); U.uCA.value.lerpColors(A.ca, B.ca, f); U.uCB.value.lerpColors(A.cb, B.cb, f)
    U.uStars.value = L('stars'); U.uMoon.value = smooth(0.25, 1, L('moon')); U.uSunK.value = L('sunK')
    shared.uFogA.value.lerpColors(A.fa, B.fa, f); shared.uFogB.value.lerpColors(A.fb, B.fb, f)
    shared.uRim.value.lerpColors(A.rim, B.rim, f).multiplyScalar(L('rk'))
    shared.uGlow.value = L('glow'); shared.uLit.value = L('lit')
    // güneşten aya (ve aydan güneşe) geçerken ışık sönüp yön değiştirir
    const swap = i === 2 || i === 3
    const w = swap ? smooth(0, 0.75, Math.abs(f * 2 - 1)) : 1
    const ld = swap ? P.copy(f < 0.5 ? A.ld : B.ld) : P.lerpVectors(A.ld, B.ld, f).normalize()
    U.uSunD.value.lerpVectors(A.sd, B.sd, swap ? Math.round(f) : f).normalize()
    if (i === 2 && f >= 0.5) U.uSunK.value *= w
    shared.uSun.value.copy(ld)
    this.sun.position.copy(PLAY_CENTER).addScaledVector(ld, 62)
    this.sun.color.lerpColors(A.lightC, B.lightC, f)
    this.sun.intensity = L('light') * (0.12 + 0.88 * w)
    this.hemi.color.lerpColors(A.hs, B.hs, f); this.hemi.groundColor.lerpColors(A.hg, B.hg, f)
    this.hemi.intensity = L('h') * (swap ? 1.12 - 0.12 * w : 1)
    this.exposure = L('ex')
    const night = smooth(1.2, 2.6, t) * (1 - smooth(3.4, 4, t))
    this.night = night
    this.moteU.uFly.value = night
    this.moteU.uC.value.set(night > 0.5 ? '#d8ff7a' : '#ffd59a')
    this.moteU.uK.value = lerp(0.5, 0.9, night)
    const lit = lerp(0.16, 0.62, clamp(L('lit')))
    for (const h of this.halos) h.material.opacity = lit
  }

  startle(k = 1) { this.scare = Math.min(1.5, this.scare + k) }

  update(dt, time) {
    this.balloons.forEach((b, i) => {
      b.position.y = b.userData.y + Math.sin(time * 0.16 + i * 2) * 0.9
      b.position.x = b.userData.x + Math.sin(time * 0.05 + i) * 2.5
      b.rotation.y = time * 0.04 + i
    })
    this.halos.forEach((h, i) => { h.scale.setScalar(2.5 + Math.sin(time * 7 + i * 3) * 0.08 + Math.sin(time * 2.3 + i) * 0.12) })
    // güvercinler: vadinin üstünde döner, gürültüde dağılır
    this.scare = damp(this.scare, 0, 0.5, dt)
    this.flockA += dt * (0.22 + this.scare * 0.5)
    this.flock.forEach((b, i) => {
      const a = -this.flockA - b.a, R = 15 * b.r * (1 + this.scare * 0.5)
      P.set(3 + Math.cos(a) * R * 1.25, 8.2 + b.h + Math.sin(a * 2 + b.p) * 0.8 + this.scare * 4, -37 + Math.sin(a) * R)
      E.set(0, -a, Math.sin(a * 3 + b.p) * 0.2 + 0.25, 'YXZ')
      this.birds.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.setScalar(1.5)))
    })
    this.birds.instanceMatrix.needsUpdate = true
  }

  setQuality(q) {
    this.sun.castShadow = q.shadows > 0
    if (q.shadows && this.sun.shadow.mapSize.x !== q.shadows) {
      this.sun.shadow.mapSize.set(q.shadows, q.shadows)
      this.sun.shadow.map?.dispose(); this.sun.shadow.map = null
    }
    for (const g of this.grass) g.count = Math.round(2600 * q.grass)
    this.motes.visible = q.grass > 0.3
  }
}
