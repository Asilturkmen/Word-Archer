// Ses: tek bir dosya bile indirmez, her şey WebAudio ile üretilir.
//  · Her harf bir telli çalgı notası; kelime ilerledikçe hicaz dizisinde yükselir.
//  · Ritim (düyek usulü bendir) komboyla katman katman açılır.
const D3 = 146.83
// Hicaz: re mi♭ fa# sol la si♭ do
const STEPS = [0, 1, 4, 5, 7, 8, 10]
const freq = (i, root = D3) => root * Math.pow(2, (STEPS[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7)) / 12)
const BPM = 104

class Audio {
  constructor() { this.vol = 0.7; this.mus = 0.45; this.muted = false; this.cache = new Map(); this.scene = 'menu'; this.tier = 1; this.boss = false }

  // Tarayıcılar sesi ancak bir kullanıcı hareketinden sonra açar
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      try { this._build(new AC({ latencyHint: 'interactive' })) } catch { return }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }

  _build(ctx) {
    this.ctx = ctx
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18
    this.master = ctx.createGain(); this.out = comp
    this.master.connect(comp).connect(ctx.destination)
    this.sfx = ctx.createGain(); this.music = ctx.createGain(); this.amb = ctx.createGain()
    // vadi yankısı
    const len = Math.floor(ctx.sampleRate * 1.9), ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.1) * (i < 900 ? 0.2 : 1) }
    this.rev = ctx.createConvolver(); this.rev.buffer = ir
    const wet = ctx.createGain(); wet.gain.value = 0.34
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600
    this.rev.connect(lp).connect(wet).connect(this.master)
    this.sfx.connect(this.master); this.music.connect(this.master); this.amb.connect(this.master)
    this._levels()
    // beyaz gürültü
    const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = n.getChannelData(0)
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    this.noise = n
    this._wind()
    this._startMusic()
  }

  _levels() {
    if (!this.ctx) return
    const t = this.ctx.currentTime, m = this.muted ? 0 : 1
    this.master.gain.setTargetAtTime(m, t, 0.03)
    this.sfx.gain.setTargetAtTime(this.vol * 0.78, t, 0.03)
    this.music.gain.setTargetAtTime(this.mus * (this.duck ? 0.35 : 1), t, 0.12)
    this.amb.gain.setTargetAtTime(this.mus * 0.5, t, 0.2)
  }
  setVolume(v) { this.vol = v; this._levels() }
  setMusic(v) { this.mus = v; this._levels() }
  setMuted(m) { this.muted = m; this._levels() }
  setPaused(p) { this.duck = p; this._levels() }

  // ── yapı taşları ──
  // Karplus–Strong tel: bir kez hesaplanır, saklanır
  _string(f, bright = 0.5, dur = 1.5) {
    const key = `${f.toFixed(1)}:${bright}`
    if (this.cache.has(key)) return this.cache.get(key)
    const sr = this.ctx.sampleRate, n = Math.floor(sr * dur), N = Math.max(2, Math.round(sr / f))
    const buf = this.ctx.createBuffer(1, n, sr), out = buf.getChannelData(0), line = new Float32Array(N)
    let lp = 0
    for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * (0.25 + bright * 0.7); line[i] = lp }
    const pick = Math.floor(N * 0.18)
    for (let i = N - 1; i >= pick; i--) line[i] -= line[i - pick] * 0.7 // mızrap konumu
    const damp = 0.9965 - 0.0018 * (f / 600)
    let p = 0, prev = 0
    for (let i = 0; i < n; i++) {
      const x = line[p]
      line[p] = (x * (0.5 + bright * 0.12) + prev * (0.5 - bright * 0.12)) * damp
      prev = x
      out[i] = x * Math.min(1, (n - i) / 2000)
      p = (p + 1) % N
    }
    this.cache.set(key, buf)
    return buf
  }

  _play(buf, { gain = 0.5, rate = 1, at = 0, out = this.sfx, send = 0.25, pan = 0, filter = 0 } = {}) {
    if (!this.ctx) return
    const c = this.ctx, t = (at > c.currentTime ? at : c.currentTime + at)
    const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate
    const g = c.createGain(); g.gain.value = gain
    let node = s
    if (filter) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; node.connect(f); node = f }
    node.connect(g)
    let end = g
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); end = p }
    end.connect(out)
    if (send) { const w = c.createGain(); w.gain.value = send * (out === this.sfx ? this.vol : this.mus); end.connect(w).connect(this.rev) }
    s.start(t)
    return s
  }

  // Zarflı osilatör: f0 -> f1
  _tone({ f0, f1 = f0, d = 0.2, gain = 0.3, type = 'sine', at = 0, out = this.sfx, send = 0.15, a = 0.003, cut = 0, bend = 0 }) {
    if (!this.ctx) return
    const c = this.ctx, t = (at > c.currentTime ? at : c.currentTime + at)
    const o = c.createOscillator(), g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d * (bend || 1))
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    let n = o
    if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); n = f }
    n.connect(g); g.connect(out)
    if (send) { const w = c.createGain(); w.gain.value = send; g.connect(w).connect(this.rev) }
    o.start(t); o.stop(t + d + 0.05)
  }

  _hiss({ f = 1500, f1 = f, q = 1, d = 0.15, gain = 0.3, type = 'bandpass', at = 0, out = this.sfx, send = 0.1, a = 0.002 }) {
    if (!this.ctx) return
    const c = this.ctx, t = (at > c.currentTime ? at : c.currentTime + at)
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true
    const b = c.createBiquadFilter(); b.type = type; b.Q.value = q
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    s.connect(b).connect(g).connect(out)
    if (send) { const w = c.createGain(); w.gain.value = send; g.connect(w).connect(this.rev) }
    s.start(t, Math.random()); s.stop(t + d + 0.05)
  }

  pluck(i, gain = 0.4, bright = 0.55, at = 0, out = this.sfx, send = 0.3) { if (this.ctx) this._play(this._string(freq(i), bright), { gain, at, out, send }) }

  // ── oyun sesleri ──
  // n: kaçıncı harf (1..), len: kelime uzunluğu
  letter(n, len, tier = 1) {
    if (!this.ctx) return
    const base = 7 + tier // kombo büyüdükçe bir ton yukarıdan başlar
    this.pluck(base + n - 1, 0.34 + 0.10 * (n / len), 0.45 + tier * 0.1)
    this._hiss({ f: 2600, d: 0.02, gain: 0.05, send: 0 })
  }
  loose(tier = 1) {
    this._play(this._string(freq(0), 0.85, 0.7), { gain: 0.5, rate: 1.0, send: 0.2 })
    this._tone({ f0: 190, f1: 70, d: 0.09, gain: 0.35, send: 0 })
    this._hiss({ f: 900, f1: 4200, q: 1.4, d: 0.17, gain: 0.20 + tier * 0.04, a: 0.02 })
  }
  hit({ kind, dead, dmg = 1 }) {
    this._tone({ f0: 210, f1: 62, d: 0.13, gain: 0.55, send: 0.12 })
    this._hiss({ f: kind === 'puta' ? 900 : 1900, d: 0.06, gain: 0.32, q: 0.8 })
    if (kind === 'puta') { this._tone({ f0: 2100, f1: 2080, d: 0.5, gain: 0.05 }); this._tone({ f0: 2790, f1: 2770, d: 0.42, gain: 0.035, at: 0.02 }) }
    if (!dead && kind !== 'puta') this._voice(kind, false)
    if (dmg > 2) this._tone({ f0: 90, f1: 40, d: 0.25, gain: 0.4, send: 0.2 })
  }
  kill(kind, tier = 1) {
    this._voice(kind, true)
    for (let k = 0; k < 2 + tier; k++) this.pluck(14 + tier + k * 2, 0.13, 0.9, 0.03 + k * 0.045)
    this._hiss({ f: 5200, f1: 2400, d: 0.28, gain: 0.07, a: 0.01, send: 0.4 })
  }
  _voice(kind, dying) {
    const r = 0.92 + Math.random() * 0.16
    if (kind === 'koncolos') { this._tone({ f0: 620 * r, f1: dying ? 180 : 380, d: dying ? 0.24 : 0.12, gain: 0.10, type: 'sawtooth', cut: 1500 }); this._tone({ f0: 900 * r, f1: 300, d: 0.14, gain: 0.05, type: 'square', cut: 1800, at: 0.02 }) }
    else if (kind === 'cin') { this._tone({ f0: 1250 * r, f1: dying ? 2600 : 1700, d: 0.26, gain: 0.07, type: 'triangle', send: 0.5 }); this._tone({ f0: 1330 * r, f1: dying ? 2500 : 1500, d: 0.3, gain: 0.06, type: 'sine', send: 0.5 }) }
    else if (kind === 'hortlak') { this._tone({ f0: 330 * r, f1: dying ? 120 : 240, d: dying ? 0.6 : 0.28, gain: 0.12, type: 'triangle', a: 0.04, cut: 900, send: 0.6 }); this._hiss({ f: 700, f1: 300, d: 0.5, gain: 0.07, a: 0.05, send: 0.5 }) }
    else if (kind === 'gulyabani') { this._tone({ f0: 150 * r, f1: dying ? 48 : 105, d: dying ? 0.7 : 0.3, gain: 0.26, type: 'sawtooth', a: 0.02, cut: 520, send: 0.4 }) }
    else if (kind === 'tepegoz') this.roar(dying ? 1.5 : 0.45, dying ? 1 : 0.5)
  }
  roar(d = 1.1, k = 1) {
    for (const [f, g] of [[92, 0.30], [69, 0.30], [123, 0.14]]) this._tone({ f0: f * 1.25, f1: f * 0.55, d, gain: g * k, type: 'sawtooth', a: 0.08, cut: 620, send: 0.5 })
    this._hiss({ f: 420, f1: 160, d: d * 0.9, gain: 0.25 * k, a: 0.08, q: 0.7, send: 0.5 })
  }
  stomp(near = 0) { this._tone({ f0: 74, f1: 34, d: 0.3, gain: 0.22 + near * 0.35, send: 0.25 }); this._hiss({ f: 240, d: 0.12, gain: 0.08 + near * 0.12, q: 0.6 }) }
  slip(twice) {
    this._tone({ f0: 260, f1: 150, d: 0.07, gain: 0.28, type: 'triangle', send: 0.03 })
    this._hiss({ f: 700, d: 0.04, gain: 0.22, q: 2, send: 0 })
    if (twice) { this.pluck(1, 0.32, 0.2, 0.02); this.pluck(2, 0.26, 0.2, 0.05) }
  }
  combo(tier) {
    const top = [0, 0, 4, 5, 7][tier]
    for (let k = 0; k <= 4 + tier; k++) this.pluck(7 + k + (tier - 1) * 2, 0.26, 0.85, k * 0.042)
    this.pluck(14 + top, 0.34, 0.9, 0.30)
    this._dum(0, 0.8); this._tek(0.10, 0.6); this._tek(0.16, 0.7)
  }
  comboDown() { ;[9, 7, 5].forEach((n, k) => this.pluck(n, 0.26, 0.25, k * 0.07)) }
  hurt() {
    this._tone({ f0: 120, f1: 30, d: 0.7, gain: 0.8, send: 0.4 })
    this._hiss({ f: 500, f1: 120, d: 0.45, gain: 0.4, q: 0.6, send: 0.4 })
    this.pluck(-7, 0.5, 0.3); this.pluck(-6, 0.45, 0.3, 0.01)
  }
  breach() { this._hiss({ f: 1800, f1: 400, d: 0.25, gain: 0.16, a: 0.02 }); this.pluck(1, 0.28, 0.2) }
  blast() { this._tone({ f0: 140, f1: 34, d: 0.5, gain: 0.7, send: 0.4 }); this._hiss({ f: 2400, f1: 260, d: 0.4, gain: 0.34, q: 0.5, send: 0.4 }) }
  rain() {
    this._hiss({ f: 500, f1: 5200, d: 0.5, gain: 0.3, a: 0.2, q: 0.8, send: 0.4 })
    for (let k = 0; k < 12; k++) { this._hiss({ f: 3800, f1: 1500, d: 0.1, gain: 0.13, at: 0.40 + k * 0.038 + Math.random() * 0.02 }); this._tone({ f0: 170 + Math.random() * 60, f1: 60, d: 0.09, gain: 0.2, at: 0.52 + k * 0.042, send: 0.1 }) }
    this._tone({ f0: 70, f1: 38, d: 1.1, gain: 0.5, a: 0.3, send: 0.4 })
  }
  rainReady() { ;[14, 16, 18, 21].forEach((n, k) => this.pluck(n, 0.2, 0.95, k * 0.06)) }
  wave() { this._dum(0, 1); this._dum(0.26, 0.8); this._tek(0.42, 0.7); this._dum(0.52, 1); [7, 9, 11, 14].forEach((n, k) => this.pluck(n, 0.24, 0.6, 0.05 + k * 0.10)) }
  bossIn() { this.roar(1.6, 1.1); this._dum(0, 1.2); this._dum(0.4, 1.2); this._dum(0.8, 1.2) }
  clear() { ;[7, 9, 11, 12, 14, 16, 18].forEach((n, k) => this.pluck(n, 0.26, 0.8, k * 0.055)); this._dum(0.40, 0.9) }
  boon() { ;[11, 14, 18, 21, 25].forEach((n, k) => this.pluck(n, 0.24, 0.95, k * 0.07)); this._hiss({ f: 6000, f1: 9000, d: 0.7, gain: 0.03, a: 0.2, send: 0.6 }) }
  tick(last) { this._tone({ f0: last ? 940 : 720, f1: last ? 900 : 690, d: 0.05, gain: 0.16, type: 'triangle' }) }
  end(good) { (good ? [7, 11, 14, 18, 21] : [14, 12, 9, 8, 7]).forEach((n, k) => this.pluck(n, 0.34, 0.6, k * 0.12)); this._dum(0, 1); this._dum(0.6, 1) }
  record() { ;[14, 16, 18, 21, 18, 21, 23, 25, 28].forEach((n, k) => this.pluck(n, 0.27, 0.95, k * 0.075)); this._dum(0.3, 1); this._dum(0.6, 1) }
  medal() { ;[18, 21, 25].forEach((n, k) => this.pluck(n, 0.24, 0.95, k * 0.08)) }
  ui(n = 0) { this.pluck(11 + n, 0.16, 0.6, 0, this.sfx, 0.12) }

  // ── vurmalılar (bendir / zil) ──
  _dum(at = 0, k = 1, out = this.sfx) { this._tone({ f0: 118, f1: 56, d: 0.36, gain: 0.5 * k, at, out, send: 0.12, bend: 0.4 }); this._hiss({ f: 320, d: 0.05, gain: 0.12 * k, at, out, q: 0.7, send: 0.05 }) }
  _tek(at = 0, k = 1, out = this.sfx) { this._tone({ f0: 410, f1: 300, d: 0.07, gain: 0.13 * k, at, out, type: 'triangle', send: 0.1 }); this._hiss({ f: 2300, d: 0.055, gain: 0.17 * k, at, out, q: 1.1, send: 0.12 }) }
  _zil(at = 0, k = 1, out = this.sfx) { this._hiss({ f: 8200, d: 0.045, gain: 0.07 * k, at, out, type: 'highpass', q: 0.7, send: 0.05 }) }

  _wind() {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6
    const g = c.createGain(); g.gain.value = 0.10
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.09; lg.gain.value = 240; l.connect(lg).connect(f.frequency); l.start()
    const l2 = c.createOscillator(), lg2 = c.createGain(); l2.frequency.value = 0.13; lg2.gain.value = 0.05; l2.connect(lg2).connect(g.gain); l2.start()
    s.connect(f).connect(g).connect(this.amb); s.start()
  }

  // ── müzik: 8/8 düyek, komboyla katmanlanır ──
  setScene(name) { this.scene = name } // menu | play | off
  setTier(t) { this.tier = t }
  setBoss(b) { this.boss = b }

  _startMusic() {
    // dem: re + la
    const c = this.ctx
    this.drone = c.createGain(); this.drone.gain.value = 0
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480
    for (const [hz, g, det] of [[73.42, 0.16, 0], [73.42, 0.12, 6], [110, 0.10, -4], [146.83, 0.05, 3]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = det; a.gain.value = g; o.connect(a).connect(f); o.start() }
    f.connect(this.drone).connect(this.music)
    this.step = 0; this.next = c.currentTime + 0.1; this.walk = 9
    this.timer = setInterval(() => this._sched(), 60)
  }

  _sched() {
    const c = this.ctx
    if (c.state !== 'running') { this.next = c.currentTime + 0.1; return }
    if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05 // sekme uykudaydı
    const e = 60 / (BPM + (this.scene === 'play' ? (this.tier - 1) * 4 : -14)) / 2 // sekizlik
    while (this.next < c.currentTime + 0.18) {
      if (this.scene !== 'off' && !this.muted && this.mus > 0) this._bar(this.step, this.next, e)
      this.step++; this.next += e
    }
    const on = this.scene === 'off' ? 0 : this.scene === 'play' ? 0.34 + this.tier * 0.06 : 0.42
    this.drone.gain.setTargetAtTime(this.duck ? on * 0.5 : on, c.currentTime, 0.6)
  }

  _bar(s, t, e) {
    const m = this.music, i = s % 8, bar = Math.floor(s / 8)
    if (this.scene === 'menu') {
      if (i === 0 || (i === 5 && bar % 2)) this._dum(t, 0.55, m)
      if ((i === 3 || i === 6) && Math.random() < 0.5) this._tek(t, 0.4, m)
      if (Math.random() < (i % 2 ? 0.18 : 0.42)) { this.walk = Math.max(4, Math.min(17, this.walk + Math.round((Math.random() - 0.5) * 4.4))); this.pluck(this.walk, 0.3, 0.55, t, m, 0.6) }
      return
    }
    // düyek: düm(1) tek(2) tek(1) düm(2) tek(2)
    const T = this.tier, B = this.boss
    if (i === 0 || i === 4) this._dum(t, B ? 0.95 : 0.62, m)
    if (i === 1 || i === 3 || i === 6) this._tek(t, i === 1 ? 0.45 : 0.62, m)
    if (B && (i === 2 || i === 7)) this._dum(t, 0.6, m)
    if (T >= 2) { this._zil(t, i % 2 ? 0.7 : 1, m); if (T >= 3) this._zil(t + e / 2, 0.55, m) }
    if (T >= 2 && [0, 3, 4, 7].includes(i)) this.pluck([-7, -7, -3, -6][bar % 4] + (i === 7 ? 1 : 0), 0.30, 0.35, t, m, 0.1)
    if (T >= 3) { const riff = [[7, 0, 8, 9, 0, 8, 7, 0], [11, 0, 10, 9, 0, 8, 9, 0], [7, 8, 9, 0, 11, 0, 12, 11], [9, 0, 8, 7, 0, 6, 7, 0]][bar % 4][i]; if (riff) this.pluck(riff + (T > 3 ? 7 : 0), 0.15, 0.7, t, m, 0.35) }
    if (T >= 4 && i % 2 === 0) this._tek(t + e * 0.5, 0.4, m)
  }
}

export const sfx = new Audio()
