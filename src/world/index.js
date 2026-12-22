// 3B dünya: sahne, kamera, ana döngü. React'i bilmez;
// oyun motorunun olaylarını dinler ve görselleştirir (bkz. _on).
import { PCFShadowMap, PerspectiveCamera, PointLight, Scene, Vector3, WebGLRenderer } from 'three'
import { loadAssets } from './assets.js'
import { Env } from './env.js'
import { Archer } from './archer.js'
import { Arrows, TIER_COLOR } from './arrows.js'
import { Enemies } from './enemies.js'
import { Fx } from './fx.js'
import { Labels } from './labels.js'
import { Post } from './post.js'
import { shared } from './materials.js'
import { clamp, damp, easeInOut, lerp, smooth } from './util.js'

export const QUALITY = {
  high: { dpr: 1.75, shadows: 2048, samples: 4, bloom: true, grass: 1 },
  medium: { dpr: 1.25, shadows: 1024, samples: 2, bloom: true, grass: 0.6 },
  low: { dpr: 1, shadows: 0, samples: 0, bloom: false, grass: 0.22 },
}
const LEVELS = ['high', 'medium', 'low']

const V3 = (x, y, z) => new Vector3(x, y, z)
// Kamera duruşları: [yatay ekran, dikey ekran]
const VIEWS = {
  menu: [{ pos: V3(-0.95, 1.42, 4.7), look: V3(-1.18, 1.16, 0), fov: 31 }, { pos: V3(0.1, 1.55, 5.6), look: V3(0.0, 0.42, 0), fov: 42 }],
  play: [{ pos: V3(4.1, 2.95, 8.9), look: V3(1.0, 0.25, -16), fov: 31 }, { pos: V3(1.55, 3.3, 9.6), look: V3(1.5, 0.4, -16), fov: 32 }],
  win: [{ pos: V3(1.2, 1.38, 4.6), look: V3(1.42, 1.18, 0), fov: 31 }, { pos: V3(0.1, 1.55, 5.6), look: V3(0.0, 0.42, 0), fov: 42 }],
}
const A = V3(), B = V3(), C = V3(), Z = V3(0, 0, -1)

export class World {
  constructor(canvas) {
    this.canvas = canvas
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false })
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV // yayında derleme beklemesin
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.scene = new Scene()
    this.camera = new PerspectiveCamera(32, 1, 0.1, 600)
    this.post = new Post(this.renderer)
    this.labels = new Labels()
    this.time = 0
    this.tod = { cur: 1, target: 1, speed: 0.8 }
    this.cam = { from: null, k: 1, d: 1.5, pos: V3(), look: V3(), fov: 32 }
    this.view = 'menu'
    this.trauma = 0; this.punch = 0; this.hurtK = 0; this.warp = 0; this.fade = 0
    this.shakeOn = true; this.calm = false
    this.timers = []
    this.onTick = null // (dt) her karede, çizimden önce
    this.onQuality = null
    this.meter = { n: 0, ms: 0, skip: 40 }
    this.aim = V3(1.8, 0, -20)
    this._loop = this._loop.bind(this)
    this._on = this._on.bind(this)
    canvas.addEventListener('webglcontextlost', () => this.game?.pause()) // three geri kurar; görüntü yokken süre akmasın
  }

  async load(base, onProgress) {
    this.assets = await loadAssets(base, onProgress)
    this.env = new Env(this.scene, this.assets)
    this.archer = new Archer(this.scene, this.assets)
    this.fx = new Fx(this.scene, this.env)
    this.arrows = new Arrows(this.scene, this.assets, this.env.haloTex)
    this.enemies = new Enemies(this.scene, this.assets, this.env)
    this.enemies.onStep = (v) => {
      const near = 1 - smooth(8, 34, v.dist)
      this.shake(0.10 + 0.16 * near)
      this.fx.dust(A.copy(v.group.position).setY(v.group.position.y + 0.1), 5, 1.5)
      this.onSound?.('stomp', { near })
    }
    // okçunun yüzüne dolgu ışığı (yalnız yakınını etkiler)
    this.fill = new PointLight('#ffcfa0', 0, 11, 1.6)
    this.fill.position.set(1.4, 2.3, 3.6)
    this.flash = new PointLight('#ffb35c', 0, 16, 1.7)
    this.scene.add(this.fill, this.flash)
    this.enemies.warm('koncolos', 5); this.enemies.warm('cin', 3); this.enemies.warm('hortlak', 2); this.enemies.warm('gulyabani', 1); this.enemies.warm('tepegoz', 1)
    this.setQuality(this.quality || 'high')
    this.archer.stance('menu')
    this.setView('menu', true)
  }

  // Bütün gölgelendiricileri önceden derle: ilk düşmanda takılma olmasın
  async warmUp() {
    const all = []
    this.scene.traverse((o) => { if (!o.visible) { all.push(o); o.visible = true } })
    try { await this.renderer.compileAsync(this.scene, this.camera) } catch { /* sorun değil: ilk karede derlenir */ }
    this.frame(0.016)
    all.forEach((o) => { o.visible = false })
  }

  // ── ayarlar ──
  setQuality(name) {
    this.quality = name
    const q = QUALITY[name]
    this.post.samples = q.samples
    this.post.on = q.bloom
    this.env?.setQuality(q)
    this.resize()
    this.meter = { n: 0, ms: 0, skip: 40 }
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY[this.quality || 'high'].dpr)
    const key = `${w}x${h}@${dpr}/${this.quality}`
    if (key === this._size) return // hedefleri boşuna yeniden kurma
    this._size = key
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.post.setSize(Math.round(w * dpr), Math.round(h * dpr))
    this.camera.aspect = w / h
    this.w = w; this.h = h
    if (this.env) this.env.moteU.uPx.value = h * dpr
  }

  setView(name, instant = false) {
    this.view = name
    this.cam.from = instant ? null : { pos: this.camera.position.clone(), look: this.cam.look.clone(), fov: this.camera.fov }
    this.cam.k = instant ? 1 : 0
    this.cam.d = name === 'play' ? 1.35 : 1.7
    this.archer?.stance(name)
  }

  shake(k) { if (this.shakeOn && !this.calm) this.trauma = Math.min(1, this.trauma + k) }
  after(sec, fn) { this.timers.push({ t: sec, fn }) }

  // ── oyun bağlantısı ──
  setGame(game) {
    this.unsub?.()
    this.game = game
    this.enemies.clear(); this.arrows.clear(); this.labels.clear()
    this.timers.length = 0
    this.shot = null; this.lastAim = 0
    this.archer.setDraw(0)
    this.archer.cheerTo = 0
    if (!game) return
    game.enemies.forEach((e, i) => this.after(0.12 + i * 0.09, () => { if (game === this.game && game.enemies.includes(e)) this._spawn(e) }))
    this.unsub = game.subscribe(this._on)
  }

  _spawn(e) {
    if (this.enemies.get(e.id)) return
    const v = this.enemies.spawn(e)
    this.labels.add(e.id, v, e.word, e.maxHp, { boss: e.boss })
    if (this.game.targetId === e.id) this.labels.setTyped(e.id, this.game.typed.length)
    this.enemies.place(e.dist, e.lane, A)
    this.fx.dust(A, e.boss ? 14 : 5, e.boss ? 2.4 : 1)
    if (e.boss) { this.shake(0.7); this.env.startle(1) }
  }

  // Ok ulaşınca çalışacak işler
  _shot(view, opt) {
    const s = { jobs: [], view }
    s.add = (fn) => { if (s.hit) fn(s.hit.dir, s.hit.pos, s.hit.o); else s.jobs.push(fn) }
    const from = opt.from || A.copy(this.archer.tip)
    this.arrows.shoot(from, (out) => { view.chest(out); if (opt.spread) out.add(opt.spread) }, {
      ...opt,
      onHit: (dir, pos, o) => { s.hit = { dir, pos, o }; for (const fn of s.jobs) fn(dir, pos, o); s.jobs.length = 0 },
    })
    return s
  }

  _impact(v, d, dir, pos, tier) {
    this.fx.spark(pos, TIER_COLOR[tier] || TIER_COLOR[1], 7 + tier * 4, 5 + tier, dir)
    if (tier > 1) this.fx.ring(pos, TIER_COLOR[tier], 0.9 + tier * 0.5, 0.35, false, this.camera)
    this.flash.color.set(TIER_COLOR[tier] || TIER_COLOR[1]); this.flash.position.copy(pos); this.flashK = Math.max(this.flashK || 0, 0.35 + tier * 0.2)
  }

  _on(type, d) {
    const g = this.game
    switch (type) {
      case 'spawn': this._spawn(d.enemy); break
      case 'type': {
        if (d.choosing || !d.enemy) break
        this.labels.setTyped(d.enemy.id, d.n)
        this.archer.setDraw(d.done ? this.archer.draw : 0.30 + 0.70 * (d.n / Math.max(1, d.len - 1)))
        break
      }
      case 'release': this.labels.untype(); this.archer.setDraw(0); break
      case 'slip': {
        this.archer.slip()
        if (d.choosing) break
        if (d.enemy) this.labels.slip(d.enemy.id, d.slips > 1)
        this.shake(0.10)
        break
      }
      case 'shoot': {
        const v = this.enemies.get(d.enemy.id)
        if (!v) break
        this.lastAim = 0.16
        this.aimAtView(v)
        if (!d.twin) { this.archer.release(d.mult); this.labels.active = null; this.shake(0.05 + d.mult * 0.02) }
        this.shot = this._shot(v, { tier: d.mult, delay: d.twin ? 0.06 : 0, width: d.twin ? 0.8 : 1, spread: V3((Math.random() - 0.5) * 0.3, (Math.random() - 0.4) * 0.4, 0) })
        this.shot.word = d.word; this.shot.tier = d.mult
        if (d.pts) this.shot.add((dir, pos) => this.labels.popup(pos, `+${d.pts}`, `x${d.mult}`))
        break
      }
      case 'rain': {
        this.rainShots = new Map()
        this.archer.release(4)
        d.enemies.forEach((e, i) => {
          const v = this.enemies.get(e.id)
          if (!v) return
          v.chest(B)
          this.rainShots.set(e.id, this._shot(v, { tier: 4, from: V3(B.x - 7 + Math.random() * 3, B.y + 24, B.z + 9), time: 0.34, arc: 0, delay: 0.22 + i * 0.055 }))
        })
        for (let i = 0; i < 18; i++) { // süs okları
          const z = -lerp(6, 34, Math.random()), x = this.env.pathX(z) + lerp(-6.5, 6.5, Math.random()), y = this.env.heightAt(x, z)
          const p = V3(x, y, z)
          this.arrows.shoot(V3(x - 6, y + 24, z + 8), (o) => o.copy(p), { tier: i % 3 ? 1 : 4, time: 0.34, arc: 0, delay: 0.18 + Math.random() * 0.5, stick: 2 + Math.random(), onHit: (dir, pos) => this.fx.dust(pos, 2, 0.5) })
        }
        this.punch = 1; this.shake(0.35); this.env.startle(1)
        this.after(0.45, () => this.shake(0.4))
        break
      }
      case 'blast': {
        const v = this.enemies.get(d.enemy.id) || this.lastDead
        this.shot?.add((dir, pos) => {
          const p = pos.clone()
          this.fx.ring(C.copy(v ? v.group.position : p).setY((v ? v.group.position.y : p.y) + 0.15), '#ff7a3c', d.radius * 1.1, 0.55)
          this.fx.shatter(p, ['#b3261d', '#ff9a4a'], 26, 7)
          this.fx.spark(p, '#ff9a4a', 22, 9)
          this.shake(0.28)
          this.onSound?.('blast')
        })
        break
      }
      case 'hit': {
        const v = this.enemies.get(d.enemy.id)
        if (!v) break
        const s = d.src === 'rain' ? this.rainShots?.get(d.enemy.id) : this.shot
        const { hp, word } = d.enemy, id = d.enemy.id, dead = hp <= 0, tier = d.src === 'nar' ? 3 : s?.tier || 4
        const act = (dir, pos, o) => {
          const p = d.src === 'nar' ? v.chest(C) : pos
          if (d.src !== 'nar') this._impact(v, d, dir, p, tier)
          this.onSound?.('hit', { kind: v.kind, dead, dmg: d.dmg, src: d.src })
          if (dead) return
          v.struck(d.dmg, dir)
          this.labels.setHp(id, hp)
          this.fx.shatter(p, v.look.tint, v.e.boss ? 12 : 7, 3.4, dir)
          if (v.rig && o && (v.kind === 'gulyabani' || v.kind === 'tepegoz')) this.arrows.stickTo(v, v.rig.b.chest.bone, o)
          if (v.e.boss) this.shake(0.16)
        }
        if (s) s.add(act); else act(Z, v.chest(V3()))
        // yeni kelime hemen görünür: yazan kişi oku beklemez
        if (!dead && (d.src === 'arrow')) queueMicrotask(() => { if (d.enemy.word !== word) this.labels.setWord(id, d.enemy.word) })
        break
      }
      case 'kill': {
        const id = d.enemy.id
        const v = this.enemies.detach(id)
        if (!v) break
        v.detached = true; this.lastDead = v
        const s = d.src === 'rain' ? this.rainShots?.get(id) : this.shot
        this.labels.remove(id, d.src === 'arrow' ? 'done' : 'gone')
        const word = d.src === 'arrow' ? this.shot.word : d.enemy.word
        const act = (dir) => {
          const p = v.chest(V3())
          v.die(dir || Z, d.src)
          this.fx.shatter(p, v.look.tint, v.e.boss ? 60 : 15, v.e.boss ? 8 : 4.6, dir, v.e.boss ? 2.2 : 1)
          this.fx.letters.fly(word, v.head(V3()), this.archer.grip, TIER_COLOR[clamp(g.multiplier, 1, 4)], v.e.boss ? 1.1 : 0.62)
          if (d.bonus) this.after(0.10, () => this.labels.popup(v.head(C), `+${d.bonus}`, v.e.boss ? 'big' : 'x4'))
          this.onSound?.('kill', { kind: v.kind })
          if (v.e.boss) {
            this.shake(0.9); this.punch = 1.4; this.env.startle(1.5)
            for (let i = 0; i < 3; i++) this.after(i * 0.16, () => { this.fx.ring(A.copy(v.group.position).setY(v.group.position.y + 0.2), '#ffbe3a', 7 + i * 3, 0.8); this.fx.dust(v.group.position, 12, 2.6) })
          } else this.fx.dust(A.copy(v.group.position), 3, 0.9)
        }
        if (s) s.add(act); else act(Z)
        break
      }
      case 'combo': {
        this.punch = 0.8
        const p = C.set(0, 0.06, 0)
        this.fx.ring(p, TIER_COLOR[d.mult], 1.3 + d.mult * 0.35, 0.7)
        this.fx.petals(V3(0, 1.3, 0), ['#e2452f', '#ffbe3a', '#1fa89f', '#f1e4c9'], 12 + d.mult * 8, 2.4 + d.mult * 0.4)
        this.archer.puff = 1.6
        this.env.startle(0.4)
        break
      }
      case 'breach': case 'hurt': {
        const v = this.enemies.get(d.enemy.id)
        this.archer.setDraw(0)
        const stays = this.game.enemies.includes(d.enemy)
        const boom = (heavy) => {
          if (heavy) { this.hurtK = 1; this.shake(0.75); this.archer.hurt(); this.warp = this.calm ? 0 : 1 } else { this.shake(0.3); this.archer.hurt(); this.hurtK = 0.35 }
          this.onSound?.(heavy ? 'hurt' : 'breach')
        }
        if (!v) { boom(type === 'hurt'); break }
        if (stays) { // dev: vurur ve geri çekilir
          v.roar = 1.3
          this.fx.ring(A.copy(v.group.position).setY(v.group.position.y + 0.3), '#ff7a5c', 9, 0.7)
          this.fx.dust(v.group.position, 14, 2.4)
          boom(true)
          break
        }
        this.enemies.detach(v.id); v.detached = true
        this.labels.remove(v.id)
        const big = v.kind === 'tepegoz'
        this.enemies.lunge(v, B.set(clamp(v.group.position.x, 0.4, 3.4), big ? -1.4 : 0.15, big ? -3 : -1.5), () => { boom(type === 'hurt'); this.fx.dust(v.group.position, 9, big ? 2.4 : 1.2, type === 'hurt' ? null : '#8f7bb0') })
        break
      }
      case 'clear':
        this.fx.petals(V3(1.2, 2.4, -2), ['#e2452f', '#ffbe3a', '#1fa89f', '#f1e4c9'], 46, 4)
        this.archer.cheerTo = 1; this.after(0.9, () => { this.archer.cheerTo = 0 })
        break
      case 'boon':
        this.fx.ring(C.set(0, 0.06, 0), '#ffbe3a', 3.2, 0.9)
        this.fx.petals(V3(0, 1, 0), ['#ffbe3a', '#fff0cc'], 34, 3.4)
        this.archer.puff = 1.6
        this.archer.setDraw(0)
        break
      case 'end': {
        for (const e of g.enemies) this.labels.remove(e.id)
        if (d.reason === 'time') for (const v of [...this.enemies.live.values()]) this.after(Math.random() * 0.5, () => { this.enemies.live.delete(v.id); v.detached = true; v.die(Z, 'end'); this.fx.shatter(v.chest(V3()), v.look.tint, 10, 4) })
        break
      }
    }
  }

  aimAtView(v) { v.chest(this.aim); this.archer.aimAt(this.aim) }

  // ── döngü ──
  start() { if (this.running) return; this.last = performance.now(); this.running = true; this.raf = requestAnimationFrame(this._loop) }
  stop() { this.running = false; cancelAnimationFrame(this.raf) }

  _loop(now) {
    if (!this.running) return
    this.raf = requestAnimationFrame(this._loop)
    const raw = Math.max(0, (now - this.last) / 1000) // rAF damgası start()'tan önce olabilir
    this.last = now
    this._measure(raw)
    this.frame(Math.min(0.1, raw))
  }

  // Kare süresi yüksekse kaliteyi kendiliğinden düşür
  _measure(dt) {
    const m = this.meter
    if (!this.auto || dt > 0.25 || document.hidden) return
    if (m.skip-- > 0) return
    m.n++; m.ms += dt * 1000
    if (m.n < 80) return
    const avg = m.ms / m.n
    this.fps = 1000 / avg
    m.n = 0; m.ms = 0
    if (avg > 23.5) {
      const i = LEVELS.indexOf(this.quality)
      if (i < LEVELS.length - 1) { this.setQuality(LEVELS[i + 1]); this.onQuality?.(LEVELS[i + 1], Math.round(this.fps)) }
    }
  }

  frame(dt) {
    this.onTick?.(dt)
    const g = this.game
    this.time += dt
    shared.uTime.value = this.time
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn() } }
    this._clock(g)
    const T = this.tod
    let dT = T.target - T.cur
    if (dT < -2.5) dT += 5 // şafaktan altın saate: ileri doğru dön
    T.cur = (T.cur + dT * (1 - Math.exp(-T.speed * dt)) + 5) % 5
    this.env.setTod(T.cur)
    this.env.update(dt, this.time)

    const paused = g && (g.status === 'paused')
    const wdt = paused ? 0 : dt
    this.enemies.update(wdt, this.time, g && g.status === 'running' && g.phase !== 'choose' ? (e) => g.speedOf(e) : null)
    // nişan
    this.lastAim = Math.max(0, (this.lastAim || 0) - dt)
    if (g && !this.lastAim) {
      const v = this.enemies.get(g.targetId)
      if (v) this.aimAtView(v)
      else if (this.view === 'play') {
        let n = null
        for (const x of this.enemies.live.values()) if (!n || x.dist < n.dist) n = x
        if (n) { n.chest(A); this.aim.lerp(A, 1 - Math.exp(-3 * dt)); this.archer.aimAt(this.aim) }
      }
    }
    const a = this.archer
    a.cheer = damp(a.cheer, a.cheerTo || 0, 6, dt)
    a.update(dt, this.time)
    this.arrows.update(wdt, this.camera)
    this.fx.update(wdt)
    this._camera(dt)
    this.flashK = damp(this.flashK || 0, 0, 11, dt)
    this.flash.intensity = this.flashK * 60
    this.fill.intensity = damp(this.fill.intensity, this.view === 'play' ? 5 : 26, 3, dt)
    this.fill.color.set(this.env.night > 0.5 ? '#ffbe85' : '#ffd6b0')
    this.labels.update(dt, this.camera, this.w, this.h)

    const u = this.post.mix.uniforms
    u.uTime.value = this.time
    u.uExposure.value = this.env.exposure
    this.hurtK = damp(this.hurtK, 0, 2.6, dt)
    this.warp = damp(this.warp, 0, 5, dt)
    const danger = g && g.cfg.hearts && g.hearts === 1 && g.status === 'running' ? 0.22 + 0.08 * Math.sin(this.time * 4) : 0
    u.uHurt.value = clamp(this.hurtK + danger)
    u.uWarp.value = this.warp * 0.05
    this.fade = damp(this.fade, 1, 2.2, dt)
    u.uFade.value = this.fade
    this.post.render(this.scene, this.camera)
  }

  // Güneş saattir: süreli turda batar, Dalgalar'da dalgalarla döner
  _clock(g) {
    const T = this.tod
    if (!g) return
    if (g.cfg.timed) T.target = 0.12 + 2.88 * smooth(0, 1, g.elapsed / (g.duration * 1000))
    else if (g.cfg.waves) T.target = (0.15 + (g.wave - 1) * 0.72 + (g.phase === 'fight' ? 0 : 0.3)) % 5
    else T.target = (0.1 + g.elapsed / 90000) % 5
  }

  _camera(dt) {
    const c = this.cam
    const tall = clamp((1.15 - this.camera.aspect) / 0.35)
    const [a, b] = VIEWS[this.view]
    const pos = A.lerpVectors(a.pos, b.pos, tall), look = B.lerpVectors(a.look, b.look, tall)
    let fov = lerp(a.fov, b.fov, tall)
    if (this.view === 'play') {
      // dar ekranda yatay görüş korunur
      const half = Math.max(Math.tan((fov * Math.PI) / 360), 0.285 / this.camera.aspect)
      fov = (Math.atan(half) * 360) / Math.PI
      const lean = this.calm ? 0 : 1
      look.x += (this.aim.x - 1.8) * 0.10 * lean; look.y += clamp(this.aim.y, -2, 3) * 0.05 * lean
      pos.x += Math.sin(this.time * 0.31) * 0.05 * lean; pos.y += Math.sin(this.time * 0.43) * 0.035 * lean
    } else if (!this.calm) { pos.x += Math.sin(this.time * 0.27) * 0.06; pos.y += Math.sin(this.time * 0.36) * 0.025 }
    if (c.from && c.k < 1) {
      c.k = Math.min(1, c.k + dt / (this.calm ? 0.01 : c.d))
      const e = easeInOut(c.k)
      pos.lerpVectors(C.copy(c.from.pos), pos, e); look.lerpVectors(C.copy(c.from.look), look, e)
      pos.y += Math.sin(e * Math.PI) * 0.35
      fov = lerp(c.from.fov, fov, e)
    }
    this.punch = damp(this.punch, 0, 4.5, dt)
    this.trauma = Math.max(0, this.trauma - dt * 1.9)
    c.look.copy(look)
    this.camera.position.copy(pos)
    this.camera.fov = fov - (this.calm ? 0 : this.punch * 1.3)
    this.camera.lookAt(look)
    const s = this.trauma * this.trauma
    if (s > 0.0005) {
      const t = this.time * 31
      this.camera.rotateX(s * 0.030 * Math.sin(t * 1.1 + 1)); this.camera.rotateY(s * 0.026 * Math.sin(t * 0.93)); this.camera.rotateZ(s * 0.034 * Math.sin(t * 0.77 + 2))
    }
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
  }
}
