// Son işlem: sahne -> yarım-float hedef -> parlama zinciri -> tek birleştirme geçişi
// (renk ayarı, vinyet, ton eşleme, gren). EffectComposer'dan hafif, tam denetim bizde.
import {
  Color, HalfFloatType, LinearFilter, LinearSRGBColorSpace, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget,
} from 'three'

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const DOWN = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uPx; uniform float uFirst;
vec3 S(vec2 o){ vec3 c = texture2D(tSrc, vUv + o * uPx).rgb; if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.82, 1.55, l); c = min(c, vec3(9.)); } return c; }
void main(){ vec3 c = S(vec2(0.)) * 4. + S(vec2(-1.)) + S(vec2(1.)) + S(vec2(1.,-1.)) + S(vec2(-1.,1.)); gl_FragColor = vec4(c / 8., 1.); }`
const UP = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc, tAdd; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c = vec3(0.);
 c += texture2D(tSrc, vUv + vec2(-2.,0.)*uPx).rgb + texture2D(tSrc, vUv + vec2(2.,0.)*uPx).rgb + texture2D(tSrc, vUv + vec2(0.,2.)*uPx).rgb + texture2D(tSrc, vUv + vec2(0.,-2.)*uPx).rgb;
 c += 2. * (texture2D(tSrc, vUv + vec2(-1.,1.)*uPx).rgb + texture2D(tSrc, vUv + vec2(1.,1.)*uPx).rgb + texture2D(tSrc, vUv + vec2(1.,-1.)*uPx).rgb + texture2D(tSrc, vUv + vec2(-1.,-1.)*uPx).rgb);
 gl_FragColor = vec4(c / 12. * uK + texture2D(tAdd, vUv).rgb, 1.); }`
const MIX = /* glsl */`
varying vec2 vUv; uniform sampler2D tScene, tBloom; uniform float uBloom, uTime, uHurt, uExposure, uAspect, uWarp, uFade; uniform vec3 uLift, uHurtC;
vec3 neutral(vec3 c){ float s = .76, d = .15; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float q = 1. - s; float n = 1. - q*q/(p + q - s); c *= n / p; float g = 1. - 1./(d*(p - n) + 1.); return mix(c, vec3(n), g); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 q = vUv - .5; float r2 = dot(q * vec2(uAspect, 1.), q * vec2(uAspect, 1.));
  vec3 c;
  if (uWarp > .001) { vec2 o = q * r2 * uWarp; c = vec3(texture2D(tScene, vUv - o).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv + o).b); }
  else c = texture2D(tScene, vUv).rgb;
  c += texture2D(tBloom, vUv).rgb * uBloom;
  c *= uExposure;
  float v = smoothstep(.18, 1.25, r2);
  c = mix(c, c * vec3(.30, .24, .46), v * .85);
  c += uLift * (1. - smoothstep(0., .35, max(c.r, max(c.g, c.b)))) ;
  float hv = smoothstep(.10, .80, r2) * uHurt; c = mix(c, uHurtC * (.35 + c.r), hv);
  c = neutral(c);
  float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.10), 0.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (h(vUv * 917. + fract(uTime)) - .5) / 255. * 1.6;
  gl_FragColor = vec4(c * uFade, 1.);
}`

export class Post {
  constructor(renderer) {
    this.r = renderer
    this.scene = new Scene()
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.quad = new Mesh(new PlaneGeometry(2, 2))
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    const mk = (fs, u) => new ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false })
    this.down = mk(DOWN, { tSrc: { value: null }, uPx: { value: new Vector2() }, uFirst: { value: 0 } })
    this.up = mk(UP, { tSrc: { value: null }, tAdd: { value: null }, uPx: { value: new Vector2() }, uK: { value: 1 } })
    this.mix = mk(MIX, { tScene: { value: null }, tBloom: { value: null }, uBloom: { value: 0.6 }, uTime: { value: 0 }, uHurt: { value: 0 }, uExposure: { value: 1 }, uAspect: { value: 1 }, uWarp: { value: 0 }, uFade: { value: 1 }, uLift: { value: new Color(0.012, 0.010, 0.026) }, uHurtC: { value: new Color(0.9, 0.08, 0.05) } })
    this.levels = 5
    this.targets = []
    this.samples = 4
    this.on = true
  }

  setSize(w, h) {
    this.dispose()
    const o = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, colorSpace: LinearSRGBColorSpace }
    this.main = new WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.samples })
    this.a = []; this.b = []
    if (this.on) {
      for (let i = 0; i < this.levels; i++) {
        const k = 2 ** (i + 1)
        const W = Math.max(2, Math.round(w / k)), H = Math.max(2, Math.round(h / k))
        this.a.push(new WebGLRenderTarget(W, H, o))
        if (i < this.levels - 1) this.b.push(new WebGLRenderTarget(W, H, o))
      }
    } else this.a.push(new WebGLRenderTarget(2, 2, o))
    this.mix.uniforms.uAspect.value = w / h
  }

  pass(mat, target) {
    this.quad.material = mat
    this.r.setRenderTarget(target)
    this.r.render(this.scene, this.cam)
  }

  render(scene, camera) {
    const r = this.r
    r.setRenderTarget(this.main)
    r.render(scene, camera)
    if (this.on) {
      let src = this.main
      this.a.forEach((t, i) => {
        this.down.uniforms.tSrc.value = src.texture
        this.down.uniforms.uPx.value.set(1 / src.width, 1 / src.height)
        this.down.uniforms.uFirst.value = i === 0 ? 1 : 0
        this.pass(this.down, t)
        src = t
      })
      for (let i = this.levels - 2; i >= 0; i--) {
        this.up.uniforms.tSrc.value = src.texture
        this.up.uniforms.tAdd.value = this.a[i].texture
        this.up.uniforms.uPx.value.set(0.5 / src.width, 0.5 / src.height)
        this.up.uniforms.uK.value = 0.85
        this.pass(this.up, this.b[i])
        src = this.b[i]
      }
      this.mix.uniforms.tBloom.value = src.texture
    } else this.mix.uniforms.tBloom.value = this.a[0].texture
    this.mix.uniforms.tScene.value = this.main.texture
    this.pass(this.mix, null)
  }

  dispose() { [this.main, ...(this.a || []), ...(this.b || [])].forEach((t) => t && t.dispose()) }
}
