// Kimin, hangi sırayla, hangi kelimelerle geleceğini üretir. Tamamen tohumludur:
// aynı tohum -> aynı düşmanlar ve kelimeler (Günlük Meydan Okuma bunun üstüne kurulu).
import { PACKS, MIX } from '../lib/words.js'
import { mulberry32, hashString } from '../lib/rng.js'
import { KINDS, kindWeights, waveShape } from './kinds.js'
import { clashes } from './typing.js'

const TIERS = ['easy', 'medium', 'hard']
const WINDOW = 9 // art arda gelen bu kadar kelimenin baş harfleri farklı olsun
const SPARE = 3 // çakışma olursa kullanılacak yedek kelimeler

export class Roster {
  constructor({ lang = 'en', difficulty = 'normal', seed = 1, ramp = 60 } = {}) {
    this.pack = PACKS[lang] || PACKS.en
    this.lang = lang
    this.mix = MIX[difficulty] || MIX.normal
    this.difficulty = difficulty
    this.seed = seed >>> 0
    this.ramp = Math.max(1, ramp)
    this.list = []
    this.recent = [] // son kelimeler (tekrar ve baş harf çakışması için)
    this.rng = mulberry32(this.seed)
    this.lastBig = -99
    this.lane = 0
  }

  // Tur ilerledikçe kolaydan zora kayan karışım, türün kendi ağırlığıyla
  tierFor(kind, progress, rng) {
    const [a, b] = this.mix
    const w = KINDS[kind].tier
    const p = Math.max(0, Math.min(1, progress))
    const m = a.map((v, k) => (v + (b[k] - v) * p) * w[k])
    const sum = m[0] + m[1] + m[2]
    if (sum <= 0) return kind === 'cin' ? 0 : 1
    let r = rng() * sum
    let t = 0
    while (t < 2 && r >= m[t]) { r -= m[t]; t++ }
    return t
  }

  word(kind, progress, rng = this.rng) {
    const last = this.recent.slice(-WINDOW)
    const heads = new Set(last.map((w) => w[0]))
    let best = null
    let bestCost = Infinity
    for (let tries = 0; tries < 24; tries++) {
      const pool = this.pack[TIERS[this.tierFor(kind, progress, rng)]]
      const w = pool[Math.floor(rng() * pool.length)]
      let cost = 0
      if (this.recent.includes(w)) cost += 100
      if (last.some((x) => clashes(x, w))) cost += 50
      if (heads.has(w[0])) cost += 10
      if (cost < bestCost) { best = w; bestCost = cost }
      if (cost === 0) break
    }
    this.recent.push(best)
    if (this.recent.length > 26) this.recent.shift()
    return best
  }

  nextLane(rng) {
    // komşu düşmanlar yan yana binmesin: şeritte altın oranla sıçra
    this.lane = (this.lane + 0.618 + (rng() - 0.5) * 0.16) % 1
    return this.lane * 2 - 1
  }

  make(kind, progress, extraHp = 0, rng = this.rng) {
    const hp = KINDS[kind].hp + extraHp
    const words = [this.word(kind, progress, rng)]
    return { kind, hp, lane: kind === 'tepegoz' ? 0.15 : this.nextLane(rng), words, progress, wseed: Math.floor(rng() * 4294967296) >>> 0, spare: SPARE }
  }

  // Çok canlı düşmanın sonraki kelimeleri: kendi tohumundan, sıradan bağımsız
  followUp(spec, k, avoid = []) {
    const rng = mulberry32((spec.wseed + k * 7919) >>> 0)
    let w = null
    for (let i = 0; i < 40; i++) {
      const pool = this.pack[TIERS[this.tierFor(spec.kind, spec.progress, rng)]]
      const c = pool[Math.floor(rng() * pool.length)]
      if (!w) w = c
      if (avoid.some((x) => clashes(x, c) || x[0] === c[0])) continue
      return c
    }
    return w
  }

  // Süreli modlar ve pratik: sonsuz sıra
  at(i, onlyKind = null) {
    while (this.list.length <= i) {
      const n = this.list.length
      const r = this.rng()
      let kind = onlyKind
      if (!kind) {
        if (n < 3) kind = 'koncolos'
        else if (n - this.lastBig > 7 && n > 8 && r > 0.86) { kind = 'gulyabani'; this.lastBig = n } else if (n > 4 && r > 0.62) kind = 'hortlak'
        else if (r > 0.42) kind = 'cin'
        else kind = 'koncolos'
      }
      this.list.push(this.make(kind, n / this.ramp))
    }
    return this.list[i]
  }

  boss(k = 0) {
    const rng = mulberry32((this.seed ^ hashString(`boss${k}`)) >>> 0)
    return this.make('tepegoz', 0.6 + 0.2 * k, 0, rng)
  }

  // Dalgalar: n. dalganın tamamı
  wave(n) {
    const shape = waveShape(n, this.difficulty)
    const rng = mulberry32((this.seed ^ hashString(`wave${n}`)) >>> 0)
    const weights = Object.entries(kindWeights(n))
    const sum = weights.reduce((a, [, w]) => a + w, 0)
    const progress = Math.min(1, (n - 1) / 11)
    const specs = []
    let big = 0
    for (let i = 0; i < shape.count; i++) {
      let r = rng() * sum
      let kind = 'koncolos'
      for (const [k, w] of weights) { if (r < w) { kind = k; break } r -= w }
      if (i < 2 && n < 6) kind = 'koncolos'
      if (kind === 'gulyabani' && ++big > 1 + Math.floor(n / 4)) kind = 'hortlak'
      specs.push(this.make(kind, progress, kind === 'hortlak' ? shape.armor : kind === 'gulyabani' ? shape.armor * 2 : 0, rng))
    }
    if (shape.boss) specs.splice(2, 0, this.make('tepegoz', Math.max(0.5, progress), Math.floor(n / 5 - 1) * 8, rng))
    return { ...shape, specs }
  }
}
