// ─────────────────────────────────────────────────────────────
//  Oyun motoru — React'ten ve three.js'ten bağımsız, saf JS (test edilebilir).
//
//  Temel döngü:  harf yaz -> yay gerilir;  kelime biter -> ok fırlar.
//  Görünüm katmanı subscribe() ile olayları dinler ve her karede update(dt) çağırır.
//
//  Olaylar: start type release slip crack combo comboDown shoot hit kill blast spawn breach
//           hurt rain wave clear choose boon second pause resume end change
// ─────────────────────────────────────────────────────────────
import { mulberry32, randomSeed } from '../lib/rng.js'
import { makeNorm, step, clashes } from './typing.js'
import { Roster } from './roster.js'
import { FIELD, LANE_W, KINDS, DIFF, BOONS, BOON_FX as FX, MAX_HEARTS } from './kinds.js'

export const RULES = 3 // puanlama sürümü: eski turların skorları bu tabloya karışmaz

export const MODES = {
  classic: { timed: true, hearts: 0, ranked: true },
  daily: { timed: true, hearts: 0, ranked: true, duration: 60, difficulty: 'normal' },
  survival: { timed: false, hearts: 3, ranked: true, waves: true },
  zen: { timed: false, hearts: 0, ranked: false, targets: true },
}
export const DURATIONS = [15, 30, 60, 120]
export const DIFFICULTIES = ['easy', 'normal', 'hard']

// Kombo: art arda biten kelime eşikleri -> x1..x4
export const COMBO_TIERS = [0, 5, 15, 30]
export function multiplierFor(streak) {
  let m = 1
  for (let i = 1; i < COMBO_TIERS.length; i++) if (streak >= COMBO_TIERS[i]) m = i + 1
  return m
}
export const nextTierAt = (streak) => COMBO_TIERS.find((t) => t > streak) ?? null

const FOCUS_PER_KEY = 1 / 170
const FOCUS_FLAWLESS = 0.012
const RAIN_DAMAGE = 3
const RAIN_TARGETS = 6 // en yakın bu kadar düşmana iner
const CLEAR_MS = 1100

export class Game {
  constructor(opts = {}) {
    const mode = MODES[opts.mode] ? opts.mode : 'classic'
    this.mode = mode
    this.cfg = MODES[mode]
    this.lang = opts.lang === 'tr' ? 'tr' : 'en'
    this.duration = this.cfg.duration ?? (opts.duration || 60)
    this.difficulty = this.cfg.difficulty ?? (DIFFICULTIES.includes(opts.difficulty) ? opts.difficulty : 'normal')
    this.diff = DIFF[this.difficulty]
    this.seed = (opts.seed ?? randomSeed()) >>> 0
    this.dailyKey = opts.dailyKey || null
    this.boonWords = opts.boonWords || {} // { nar: 'nar', ... } görünen dildeki adlar
    this.norm = makeNorm(this.lang, !!opts.loose)
    this.roster = new Roster({ lang: this.lang, difficulty: this.difficulty, seed: this.seed, ramp: mode === 'zen' ? 80 : Math.max(24, this.duration * 0.9) })
    this.rng = mulberry32(this.seed ^ 0x5bd1e995)

    this.listeners = new Set()
    this.version = 0
    this.status = 'ready' // ready | running | paused | ended
    this.phase = this.cfg.waves ? 'fight' : 'field' // field | fight | clear | choose
    this.endReason = null

    this.elapsed = 0 // toplam süre
    this.typeMs = 0 // yazılacak bir şey varken geçen süre (WPM buna göre)
    this.typed = ''
    this.targetId = null
    this.errs = [] // bu denemedeki yanlış harfler: { i: kaçıncı harfte, ch: basılan }
    this.words = 0
    this.score = 0
    this.streak = 0
    this.bestStreak = 0
    this.kills = 0
    this.leaks = 0
    this.hearts = this.cfg.hearts
    this.maxHearts = this.cfg.hearts
    this.focus = 0 // 0..1 — ok yağmuru
    this.wave = 0
    this.boons = {}
    this.options = []
    this.tally = { boss: 0, rain: 0 } // devrilen dev, tek yağmurda en çok düşman
    this.keys = { correct: 0, incorrect: 0 }
    this.keyStats = {} // harf -> { n, miss, ms }
    this.correctChars = 0
    this.rawChars = 0
    this.history = []
    this.samples = []
    this.enemies = []
    this._id = 0
    this._secErrors = 0
    this._nextSample = 1000
    this._lastSec = null
    this._lastKeyAt = null
    this._cursor = 0
    this._spawnIn = 0
    this._bossDone = false
    this._queue = []
    this._phaseMs = 0
    this._setup()
  }

  _setup() {
    if (this.cfg.waves) {
      this._loadWave(1)
      for (const d of [25, 32]) this._spawn(this._queue.shift(), d)
      this._spawnIn = this.shape.gap
    } else if (this.cfg.targets) {
      for (let i = 0; i < 5; i++) this._spawnTarget()
    } else {
      const start = [19, 24, 29, 34, 37, 37]
      for (let i = 0; i < Math.min(4, this.diff.field); i++) this._spawn(this.roster.at(this._cursor++), start[i])
      this._spawnIn = 600
    }
  }

  // ── olaylar ──
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  _emit(type, data) { for (const fn of [...this.listeners]) fn(type, data, this) }
  _changed() { this.version++; this._emit('change') }

  // ── okuma yardımcıları ──
  get multiplier() { return multiplierFor(this.streak) }
  get timeLeft() { return this.cfg.timed ? Math.max(0, this.duration * 1000 - this.elapsed) : null }
  get target() { return this.enemies.find((e) => e.id === this.targetId) || null }
  // Süreli modlarda düşmanlar oyuncunun hızına ayak uydurur: yavaş yazan ezilmez, hızlı yazan baskı hisseder
  get pace() {
    if (this.typeMs < 5000) return 0.8
    return Math.max(0.5, Math.min(1.6, 0.35 + this.wpm / 65))
  }
  get wpm() { return this.typeMs > 0 ? this.correctChars / 5 / (this.typeMs / 60000) : 0 }
  boon(id) { return this.boons[id] || 0 }

  // Şu an yazılabilecek kelimeler
  typeables() {
    if (this.phase === 'choose') return this.options.map((o, i) => ({ id: o.id, key: this.norm(o.word), near: i }))
    return this.enemies.map((e) => ({ id: e.id, key: e.key, near: e.dist }))
  }

  // ── durum geçişleri ──
  start() {
    if (this.status !== 'ready') return
    this.status = 'running'
    this._emit('start')
    if (this.cfg.waves) this._emit('wave', { n: 1, boss: false })
    this._changed()
  }
  pause() {
    if (this.status !== 'running') return
    this.status = 'paused'
    this._emit('pause')
    this._changed()
  }
  resume() {
    if (this.status !== 'paused') return
    this.status = 'running'
    this._lastKeyAt = null
    this._emit('resume')
    this._changed()
  }
  end(reason = 'quit') {
    if (this.status === 'ended') return
    const last = this.samples[this.samples.length - 1]
    if (this.elapsed > 0 && (!last || last.t * 1000 < this.elapsed - 250)) this._pushSample(this.elapsed)
    this.status = 'ended'
    this.endReason = reason
    this._emit('end', { reason })
    this._changed()
  }

  // ── klavye ──
  // Metin parçası (tek harf ya da mobil klavyeden gelen birkaç harf)
  input(text) {
    for (const ch of this.norm(String(text))) this.key(ch)
  }

  key(raw) {
    if (this.status === 'ended' || this.status === 'paused') return
    if (this.phase === 'clear') return
    if (this.phase !== 'choose' && !this.enemies.length) return // yazılacak kelime yokken basılan tuş hata değildir
    const ch = this.norm(raw)
    if (!ch || !/^\p{L}$/u.test(ch)) return // boşluk, rakam, noktalama: zararsız
    const hit = step(this.typeables(), this.typed, ch, this.targetId)
    if (this.status === 'ready') {
      if (!hit) return // süre daha başlamadı; yanlış sayma
      this.start()
    }
    if (this.phase === 'choose') { this._chooseKey(hit); return }
    if (!hit) { this._slip(ch); return }

    const e = this.enemies.find((x) => x.id === hit.id)
    const gap = this._lastKeyAt == null ? null : this.elapsed - this._lastKeyAt
    this._lastKeyAt = this.elapsed
    this._stat(ch, true, this.typed ? gap : null)
    this.keys.correct++
    this.rawChars++
    this.focus = Math.min(1, this.focus + FOCUS_PER_KEY * FX.kartalGain[this.boon('kartal')])
    const switched = this.targetId !== e.id
    this.targetId = e.id
    this.typed = hit.typed
    this._emit('type', { enemy: e, n: hit.typed.length, len: e.key.length, switched, done: hit.done, ch })
    if (hit.done) this._complete(e)
    this._changed()
  }

  // Hedefi bırak (Backspace): ceza yok
  release() {
    if (!this.typed || this.status !== 'running') return
    this.target?.errs.push(...this.errs) // hata bırakılan kelimede kalır, sıradakine geçmez
    this._drop()
    this._emit('release')
    this._changed()
  }

  _drop() { this.typed = ''; this.targetId = null; this.errs = [] }

  _stat(ch, ok, ms) {
    const s = (this.keyStats[ch] ||= { n: 0, miss: 0, ms: 0, t: 0 })
    if (ok) s.n++
    else s.miss++
    if (ok && ms != null && ms < 1500) { s.ms += ms; s.t++ }
  }

  // Yanlış harf: kelime çatlar; aynı kelimede ikinci hata komboyu bir kademe düşürür.
  _slip(ch) {
    const e = this.target
    const want = e ? e.key[this.typed.length] : null
    if (want) this._stat(want, false)
    this.keys.incorrect++
    this.rawChars++
    this._secErrors++
    this.errs.push({ i: this.typed.length, ch })
    const slips = this.errs.length
    this._emit('slip', { enemy: e, ch, want, slips })
    if (slips % 2 === 0) this._dropCombo()
    else if (e) this._emit('crack', { enemy: e })
    this._changed()
  }

  _dropCombo(all = false) {
    const from = this.streak
    const floor = FX.ustaFloor[this.boon('usta')]
    const tier = multiplierFor(from) - 1
    const to = Math.min(from, Math.max(floor, all ? 0 : COMBO_TIERS[Math.max(0, tier - 1)]))
    if (to === from) return
    this.streak = to
    this._emit('comboDown', { from, to, mult: this.multiplier })
  }

  _complete(e) {
    const errs = [...e.errs, ...this.errs]
    const flawless = !errs.length
    const word = e.word
    const len = e.key.length
    const prev = this.multiplier
    this._drop()
    this.words++
    this.streak++
    this.bestStreak = Math.max(this.bestStreak, this.streak)
    const mult = this.multiplier
    this.correctChars += len + 1 // kelime arası = bir boşluk (standart WPM ölçüsü)
    this.rawChars++
    this.history.push({ word, ok: flawless, errs })
    if (flawless) this.focus = Math.min(1, this.focus + FOCUS_FLAWLESS)
    const pts = Math.round(len * 10 * mult * FX.bereketGain[this.boon('bereket')])
    this.score += pts
    const dmg = mult + (flawless ? this.boon('demren') : 0)
    this._emit('shoot', { enemy: e, word, mult, pts, dmg, flawless })
    if (mult > prev) this._emit('combo', { mult })
    this._damage(e, dmg, 'arrow')
    const every = FX.ciftEvery[this.boon('cift')]
    if (every && this.words % every === 0) {
      const other = this._nearest(e.id)
      if (other) {
        this._emit('shoot', { enemy: other, word: '', mult, pts: 0, dmg: mult, flawless, twin: true })
        this._damage(other, mult, 'twin')
      }
    }
  }

  _nearest(exceptId) {
    let best = null
    for (const e of this.enemies) if (e.id !== exceptId && (!best || e.dist < best.dist)) best = e
    return best
  }

  _damage(e, dmg, src) {
    if (e.hp <= 0) return
    e.hp = Math.max(0, e.hp - dmg)
    if (src === 'arrow' && !this.cfg.targets) this._aura(e)
    this._emit('hit', { enemy: e, dmg, src })
    if (e.hp <= 0) this._kill(e, src)
    else if (src === 'arrow') this._nextWord(e)
  }

  // Ayaz ve Karayel: isabet noktasının çevresine işler
  _aura(e) {
    const slow = this.boon('ayaz')
    const push = this.boon('karayel')
    if (!slow && !push) return
    for (const o of this.enemies) {
      const d = Math.hypot(o.dist - e.dist, (o.lane - e.lane) * LANE_W)
      const f = o.boss ? 0.4 : 1
      if (slow && d < FX.ayazRadius) { o.slow = FX.ayazSlow[slow] * f; o.slowMs = FX.ayazMs }
      if (push && d < FX.karayelRadius) o.dist = Math.min(FIELD.spawn, o.dist + FX.karayelPush[push] * f)
    }
  }

  _nextWord(e) {
    const avoid = this.enemies.filter((x) => x.id !== e.id).map((x) => x.key)
    e.word = this.roster.followUp(e.spec, ++e.wi, avoid)
    e.key = this.norm(e.word)
    e.errs = []
  }

  _kill(e, src) {
    this.kills++
    if (e.boss) this.tally.boss++
    const bonus = Math.round(KINDS[e.kind].bonus * FX.bereketGain[this.boon('bereket')])
    this.score += bonus
    this.enemies = this.enemies.filter((x) => x.id !== e.id)
    if (this.targetId === e.id) this._drop()
    this._emit('kill', { enemy: e, bonus, src })
    const every = FX.narEvery[this.boon('nar')]
    if (every && src !== 'nar' && this.kills % every === 0) { // patlama zincirleme gitmez
      this._emit('blast', { enemy: e, radius: FX.narRadius })
      for (const o of [...this.enemies]) {
        if (Math.hypot(o.dist - e.dist, (o.lane - e.lane) * LANE_W) < FX.narRadius) this._damage(o, 1, 'nar')
      }
    }
  }

  // Ok yağmuru (Enter): dolunca sahadaki herkese hasar
  rain() {
    if (this.status !== 'running' || this.focus < 1 || this.phase === 'choose' || this.phase === 'clear') return false
    if (!this.enemies.length) return false
    this.focus = 0
    const list = [...this.enemies].sort((a, b) => a.dist - b.dist).slice(0, RAIN_TARGETS)
    this._emit('rain', { enemies: list })
    const before = this.kills
    for (const e of list) this._damage(e, RAIN_DAMAGE, 'rain')
    this.tally.rain = Math.max(this.tally.rain, this.kills - before)
    this._changed()
    return true
  }

  // ── tılsımlar ──
  _offer() {
    const ids = Object.keys(BOONS).filter((id) => {
      if (this.boon(id) >= BOONS[id].max) return false
      return id !== 'kalkan' || this.hearts < MAX_HEARTS
    })
    for (let i = ids.length - 1; i > 0; i--) { // karıştır
      const j = Math.floor(this.rng() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    const out = []
    for (const pass of [0, 1]) {
      for (const id of ids) {
        if (out.length === 3) break
        if (out.some((o) => o.id === id)) continue
        const word = this.boonWords[id] || id
        const k = this.norm(word)
        if (out.some((o) => (pass ? clashes(this.norm(o.word), k) : this.norm(o.word)[0] === k[0]))) continue
        out.push({ id, word, level: this.boon(id) + 1 })
      }
    }
    return out
  }

  _chooseKey(hit) {
    if (!hit) { this._emit('slip', { enemy: null, choosing: true }); return }
    this.targetId = hit.id
    this.typed = hit.typed
    this._emit('type', { enemy: null, n: hit.typed.length, choosing: true })
    if (hit.done) this.choose(hit.id)
    else this._changed()
  }

  choose(id) {
    if (this.phase !== 'choose' || !this.options.some((o) => o.id === id)) return
    this.boons[id] = this.boon(id) + 1
    if (id === 'kalkan') { this.hearts = Math.min(MAX_HEARTS, this.hearts + 1); this.maxHearts = Math.max(this.maxHearts, this.hearts) }
    if (id === 'usta') this.streak = Math.max(this.streak, FX.ustaFloor[this.boon('usta')])
    this.typed = ''
    this.targetId = null
    this.options = []
    this._emit('boon', { id, level: this.boons[id] })
    this._nextWave()
  }

  _nextWave() {
    this._loadWave(this.wave + 1)
    this.phase = 'fight'
    this._spawnIn = 500
    this._lastKeyAt = null
    this._emit('wave', { n: this.wave, boss: this.shape.boss })
    this._changed()
  }

  _loadWave(n) {
    this.wave = n
    const { specs, ...shape } = this.roster.wave(n)
    this.shape = shape
    this._queue = specs
  }

  // ── düşmanlar ──
  _spawn(spec, dist = FIELD.spawn) {
    const k = KINDS[spec.kind]
    const word = this._freshWord(spec)
    const e = {
      id: ++this._id, kind: spec.kind, boss: !!k.boss, spec, wi: 0,
      word, key: this.norm(word), errs: [],
      hp: spec.hp, maxHp: spec.hp, lane: spec.lane, dist, slow: 0, slowMs: 0,
    }
    this.enemies.push(e)
    this._emit('spawn', { enemy: e })
    return e
  }

  _freshWord(spec) {
    const w = spec.words[0]
    const k = this.norm(w)
    const taken = this.enemies.map((e) => e.key)
    if (!taken.some((t) => clashes(t, k))) return w
    return this.roster.followUp(spec, 100, taken)
  }

  _spawnTarget() {
    const spec = this.roster.at(this._cursor++, 'puta')
    let dist = 11 + this.rng() * 19
    let lane = spec.lane
    for (let i = 0; i < 12 && this.enemies.some((e) => Math.abs(e.lane - lane) * LANE_W < 1.7 && Math.abs(e.dist - dist) < 6); i++) {
      dist = 11 + this.rng() * 19
      lane = this.rng() * 2 - 1
    }
    const e = this._spawn({ ...spec, lane }, dist)
    return e
  }

  speedOf(e) {
    const base = KINDS[e.kind].speed
    const mode = this.cfg.waves ? this.shape.speed : this.diff.speed * this.pace
    return base * mode * FX.kumSlow[this.boon('kum')] * (1 - (e.slowMs > 0 ? e.slow : 0))
  }

  _pushSample(ms) {
    const min = Math.max(1, this.typeMs) / 60000
    this.samples.push({
      t: Math.round(ms / 100) / 10,
      wpm: Math.round(this.correctChars / 5 / min),
      raw: Math.round(this.rawChars / 5 / min),
      errors: this._secErrors,
      n: this.keys.correct + this.words, // doğru basılan harf + kelime arası (anlık hız grafiği)
      ms: Math.round(this.typeMs),
    })
    this._secErrors = 0
  }

  // ── zaman ──
  update(dtMs) {
    if (this.status !== 'running') return
    let dt = Math.max(0, Math.min(dtMs, 100))
    if (this.phase === 'choose') return // seçim ekranında zaman durur
    if (this.cfg.timed) dt = Math.min(dt, this.duration * 1000 - this.elapsed)
    this.elapsed += dt
    if (this.enemies.length) this.typeMs += dt
    while (this.elapsed >= this._nextSample) { this._pushSample(this._nextSample); this._nextSample += 1000 }

    this._march(dt)
    if (this.status !== 'running') return
    this._feed(dt)

    const sec = this.cfg.timed ? Math.ceil(this.timeLeft / 1000) : Math.floor(this.elapsed / 1000)
    if (sec !== this._lastSec) {
      this._lastSec = sec
      if (this.cfg.timed) this._emit('second', { sec })
      this._changed()
    }
    if (this.cfg.timed && this.timeLeft <= 0) this.end('time')
  }

  _march(dt) {
    if (this.cfg.targets) return
    for (const e of [...this.enemies]) {
      if (e.slowMs > 0) e.slowMs = Math.max(0, e.slowMs - dt)
      e.dist -= (this.speedOf(e) * dt) / 1000
      if (e.dist <= FIELD.reach) this._reach(e)
      if (this.status !== 'running') return
    }
  }

  // Düşman terasa ulaştı
  _reach(e) {
    if (e.boss && this.cfg.waves && this.hearts > 1) e.dist = FIELD.spawn * 0.62 // dev geri çekilip yeniden gelir; yazdığın harfler durur
    else {
      this.enemies = this.enemies.filter((x) => x.id !== e.id)
      if (this.targetId === e.id) this._drop()
    }
    if (this.cfg.waves) {
      this.hearts--
      this._dropCombo(true)
      for (const o of this.enemies) if (o.id !== e.id) o.dist = Math.min(FIELD.spawn, o.dist + 5) // nefes payı
      this._emit('hurt', { enemy: e, hearts: this.hearts })
      this._changed()
      if (this.hearts <= 0) this.end('dead')
    } else {
      this.leaks++
      this._dropCombo()
      this._emit('breach', { enemy: e })
      this._changed()
    }
  }

  // Sahaya yeni düşman sür
  _feed(dt) {
    this._spawnIn -= dt
    if (this.cfg.targets) {
      if (this.enemies.length < 5 && this._spawnIn <= 0) { this._spawnTarget(); this._spawnIn = 320; this._changed() }
      return
    }
    if (this.cfg.waves) { this._feedWave(dt); return }

    // Süreli: hızlı yazan hiç beklemesin — saha boşaldıkça hemen dolar
    const half = this.elapsed >= this.duration * 500
    if (this.duration >= 60 && half && !this._bossDone) {
      this._bossDone = true
      this._spawn(this.roster.boss(0), FIELD.spawn)
      this._changed()
    }
    const want = this.diff.field + (half ? 1 : 0)
    if (this.enemies.length < want && (this._spawnIn <= 0 || this.enemies.length < 3)) {
      this._spawn(this.roster.at(this._cursor++))
      this._spawnIn = 620
      this._changed()
    }
  }

  _feedWave(dt) {
    if (this.phase === 'clear') {
      this._phaseMs -= dt
      if (this._phaseMs <= 0) {
        this.typed = ''
        this.targetId = null
        this.options = this._offer()
        if (this.options.length) {
          this.phase = 'choose'
          this._emit('choose', { options: this.options })
          this._changed()
        } else this._nextWave() // bütün tılsımlar alınmış
      }
      return
    }
    if (this._queue.length) {
      // saha tamamen boşaldıysa sıradakini erken getir
      if (this._spawnIn <= 0 || (!this.enemies.length && this._spawnIn < this.shape.gap - 350)) {
        this._spawn(this._queue.shift())
        this._spawnIn = this.shape.gap * (0.8 + 0.4 * this.rng())
        this._changed()
      }
    } else if (!this.enemies.length) {
      this.phase = 'clear'
      this._phaseMs = CLEAR_MS
      const bonus = 100 * this.wave
      this.score += bonus
      this._emit('clear', { n: this.wave, bonus })
      this._changed()
    }
  }

  // ── sonuç ──
  result() {
    const min = this.typeMs / 60000
    const total = this.keys.correct + this.keys.incorrect
    const flawed = this.history.filter((h) => !h.ok)
    return {
      rules: RULES,
      mode: this.mode,
      duration: this.cfg.timed ? this.duration : 0,
      difficulty: this.difficulty,
      lang: this.lang,
      dailyKey: this.dailyKey,
      ranked: this.cfg.ranked,
      score: this.score,
      wpm: min > 0 ? Math.round(this.correctChars / 5 / min) : 0,
      raw: min > 0 ? Math.round(this.rawChars / 5 / min) : 0,
      acc: total ? Math.round((this.keys.correct / total) * 1000) / 10 : 0,
      kills: this.kills,
      level: this.cfg.waves ? this.wave : 1,
      bestStreak: this.bestStreak,
      correctWords: this.words,
      wrongWords: flawed.length,
      bosses: this.tally.boss,
      rainKills: this.tally.rain,
      elapsed: Math.round(this.elapsed),
      endReason: this.endReason,
      date: Date.now(),
      // ağır alanlar: geçmişe yazılmaz (bkz. storage.toHistoryEntry)
      samples: this.samples.slice(),
      missed: flawed.slice(-10).map(({ word, errs }) => ({ word, errs })),
      keyStats: this.keyStats,
      boons: { ...this.boons },
    }
  }
}
