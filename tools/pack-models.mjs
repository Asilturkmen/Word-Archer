// Blender'ın ham çıktısını sıkıştırıp oyuna koyar (4,6 MB -> 1,7 MB, görüntü aynı).
//   npm run models              hepsi
//   npm run models -- cin       yalnız adı geçenler
// gltfpack ilk çalıştırmada npx ile iner; projeye bağımlılık olarak eklenmez.
import { exec } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(exec)
const cwd = fileURLToPath(new URL('..', import.meta.url))
const IN = 'tools/blender/out', OUT = 'public/models'
const only = process.argv.slice(2)
const names = (existsSync(`${cwd}/${IN}`) ? readdirSync(`${cwd}/${IN}`) : []).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).filter((n) => !only.length || only.includes(n))
if (!names.length) { console.error(`${IN} içinde model yok. Önce Blender betiğini çalıştır (bkz. docs/GELISTIRICI.md).`); process.exit(1) }
mkdirSync(`${cwd}/${OUT}`, { recursive: true })

const kb = (f) => Math.round(statSync(`${cwd}/${f}`).size / 1024)
const pack = async (n) => {
  // -kn -km: kemik, düğüm ve malzeme adları korunur · -vpf: konum float kalır (gölgelendiriciler metre bekler)
  const args = ['-i', `${IN}/${n}.glb`, '-o', `${OUT}/${n}.glb`, '-cc', '-ce', 'ext', '-kn', '-km', '-vpf', '-vp', n === 'valley' ? '16' : '14', '-vc', '12']
  await run(`npx -y gltfpack@1.3.0 ${args.join(' ')}`, { cwd })
  console.log(n.padEnd(10), `${kb(`${IN}/${n}.glb`)} KB -> ${kb(`${OUT}/${n}.glb`)} KB`)
}
await pack(names[0]) // ilk çağrı aracı indirir; gerisi önbellekten
await Promise.all(names.slice(1).map(pack))
