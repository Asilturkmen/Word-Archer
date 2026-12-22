// Model yükleyici: sıkıştırılmış GLB dosyalarını (tools/pack-models.mjs) paralel çeker, ilerlemeyi bildirir.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

// dosya: yaklaşık MB (yükleme çubuğunun adımı)
const FILES = { valley: 0.93, terrace: 0.18, props: 0.08, archer: 0.11, koncolos: 0.08, hortlak: 0.06, cin: 0.02, gulyabani: 0.12, tepegoz: 0.12 }

export async function loadAssets(base, onProgress = () => {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const total = Object.values(FILES).reduce((a, b) => a + b, 0) + 0.02
  let done = 0
  const step = (w) => { done += w; onProgress(Math.min(1, done / total)) }
  const url = (f) => `${base}models/${f}`
  const scenes = {}
  let grid
  await Promise.all([
    ...Object.entries(FILES).map(async ([name, w]) => { scenes[name] = (await loader.loadAsync(url(`${name}.glb`))).scene; step(w) }),
    fetch(url('valley.json')).then((r) => { if (!r.ok) throw new Error('valley.json'); return r.json() }).then((j) => { grid = j; step(0.02) }),
  ])
  return {
    grid,
    // Bir düğümün alt parçaları: [{ geometry, slot }] — slot: body | glow | metal
    parts(file, node) {
      const n = scenes[file].getObjectByName(node)
      const out = []
      n.traverse((o) => { if (o.isMesh) out.push({ geometry: o.geometry, slot: o.material.name, mesh: o }) })
      return out
    },
    // İskeletli karakterin bağımsız kopyası (geometri paylaşılır)
    character: (file) => clone(scenes[file]),
  }
}
