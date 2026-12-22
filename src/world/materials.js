// Tek bir gölgelendirici ailesi: düz yüzeyli Lambert + kenar ışığı + yöne bağlı sis + rüzgâr + çözünme.
import { Color, DoubleSide, FrontSide, MeshLambertMaterial, Vector3 } from 'three'

// Bütün malzemelerin paylaştığı değerler (env.js her karede günceller)
export const shared = {
  uTime: { value: 0 },
  uSun: { value: new Vector3(0.4, 0.3, -1).normalize() },
  uRim: { value: new Color(1, 0.7, 0.4) },
  uFogA: { value: new Color() },
  uFogB: { value: new Color() },
  uFog: { value: new Vector3(0.0085, 0.05, -2) }, // yoğunluk, yükseklik sönümü, taban
  uGlow: { value: 1 },
  uLit: { value: 1 }, // 0..1: kaç pencere yanıyor
}

const VERT_HEAD = /* glsl */`
varying vec3 vWPos;
varying vec3 vBind;
uniform float uTime;
void main() {
  vBind = position;
`
const VERT_PROJECT = /* glsl */`
#ifdef FLAME
  { float up = smoothstep(.95, 1.9, position.y);
    float t = uTime * 7.0;
    transformed.x += (sin(position.y * 9.0 - t) * .045 + sin(position.y * 17.0 - t * 1.7 + position.x * 8.0) * .025) * up;
    transformed.z += (cos(position.y * 8.0 - t * 1.1) * .045) * up;
    transformed.y += up * .06 * sin(t * .7 + position.x * 12.0); }
#endif
#ifdef FLAP
  { float ph = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z;
    float g = smoothstep(-.4, .5, sin(uTime * .9 + ph)); // arada süzülür
    transformed.y += abs(position.x) * sin(uTime * 15.0 + ph * 3.0) * .75 * g; }
#endif
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
#ifdef WIND
  { vec3 ip = instanceMatrix[3].xyz;
    float h = max(position.y, 0.0);
    float g = .55 + .45 * sin(uTime * 1.5 + ip.x * .32 + ip.z * .22) + .22 * sin(uTime * 3.7 + ip.x * 1.9 + ip.z);
    float b = h * h * WIND * g;
    mvPosition.x -= b; mvPosition.z += b * .35; mvPosition.y -= b * b * .4; }
#endif
vWPos = mvPosition.xyz;
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`
const FRAG_HEAD = /* glsl */`
varying vec3 vWPos;
varying vec3 vBind;
uniform float uTime, uGlow, uLit;
uniform vec3 uSun, uRim, uFogA, uFogB, uFog;
#ifdef DISSOLVE
uniform float uDissolve, uFlash;
uniform vec3 uEdge, uTint;
float h13(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
#endif
void main() {
`
// Ot ve yaprak: normali yukarı yatır, ince yüzeyler kararmasın
const SOFT_N = /* glsl */`
#ifdef SOFT
  normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( .15, 1.0, .1, 0.0 ) ).xyz ), SOFT ) );
#endif
`
const FRAG_OUT = /* glsl */`
#ifdef GLOW
  { float k = uGlow;
    #ifdef WINDOWS
      vec3 cell = floor(vWPos * vec3(.9, .8, .9));
      float r = fract(sin(dot(cell, vec3(12.99, 78.23, 37.7))) * 43758.5);
      float on = smoothstep(r - .04, r + .04, uLit * 1.08);
      k *= mix(.04, 1.0 + .10 * sin(uTime * (2.0 + r * 3.0) + r * 40.0), on);
    #endif
    outgoingLight = diffuseColor.rgb * GLOW * k; }
#else
  { vec3 V = normalize( vViewPosition );
    float rim = pow( 1.0 - saturate( dot( normal, V ) ), 2.6 );
    vec3 L = normalize( ( viewMatrix * vec4( uSun, 0.0 ) ).xyz );
    float back = saturate( dot( normal, L ) * .6 + .5 );
    outgoingLight += uRim * rim * back * ( .35 + diffuseColor.rgb ) * RIM; }
#endif
#ifdef DISSOLVE
  outgoingLight += uTint * uFlash;
  if ( uDissolve > 0.0 ) {
    float n = n3( vBind * NOISE ) * .75 + vBind.y * .10;
    float e = n - uDissolve * 1.25;
    if ( e < 0.0 ) discard;
    outgoingLight += uEdge * smoothstep( .14, .0, e ) * 3.5;
  }
#endif
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
  { vec3 rd = vWPos - cameraPosition;
    float d = length( rd ); rd /= d;
    float hf = exp( - max( vWPos.y - uFog.z, 0.0 ) * uFog.y );
    float f = 1.0 - exp( - pow( d * uFog.x, 1.45 ) * mix( .55, 1.0, hf ) );
    float s = pow( saturate( dot( rd, uSun ) ), 5.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( uFogA, uFogB, s ), f ); }
`

let uid = 0
/**
 * opts: glow (yayım şiddeti), windows, wind, dissolve, flame, rim, side, map, noise
 */
export function makeMaterial(opts = {}) {
  const m = new MeshLambertMaterial({ vertexColors: opts.vertexColors !== false, flatShading: opts.flat !== false, side: opts.double ? DoubleSide : FrontSide, map: opts.map || null, transparent: !!opts.transparent })
  const own = {}
  if (opts.dissolve) {
    own.uDissolve = { value: 0 }
    own.uFlash = { value: 0 }
    own.uEdge = { value: new Color(0.25, 1, 0.9) }
    own.uTint = { value: new Color(1, 0.85, 0.6) }
  }
  const defs = []
  if (opts.glow) defs.push(`#define GLOW ${opts.glow.toFixed(3)}`)
  if (opts.windows) defs.push('#define WINDOWS')
  if (opts.wind) defs.push(`#define WIND ${opts.wind.toFixed(4)}`)
  if (opts.flame) defs.push('#define FLAME')
  if (opts.flap) defs.push('#define FLAP')
  if (opts.soft) defs.push(`#define SOFT ${opts.soft.toFixed(2)}`)
  if (opts.dissolve) defs.push('#define DISSOLVE', `#define NOISE ${(opts.noise || 6).toFixed(2)}`)
  defs.push(`#define RIM ${(opts.rim ?? 1).toFixed(2)}`)
  const head = defs.join('\n') + '\n'
  m.userData.u = own
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, own)
    s.vertexShader = head + s.vertexShader.replace('void main() {', VERT_HEAD).replace('#include <project_vertex>', VERT_PROJECT)
    s.fragmentShader = head + s.fragmentShader
      .replace('#include <normal_fragment_maps>', SOFT_N)
      .replace('void main() {', FRAG_HEAD)
      .replace('#include <opaque_fragment>\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n\t#include <fog_fragment>', FRAG_OUT)
  }
  m.customProgramCacheKey = () => head
  m.name = opts.name || `wa${uid++}`
  return m
}
