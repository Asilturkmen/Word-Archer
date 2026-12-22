// Kelime levhaları: 3B konuma asılı DOM öğeleri. Metin her zaman keskin, çakışmalar çözülür.
import { Vector3 } from 'three'
import { damp, lerp, clamp, smooth } from './util.js'

const V = new Vector3()

export class Labels {
  constructor() {
    this.items = new Map()
    this.free = []
    this.pops = []
    this.pi = 0
    this.inset = { top: 74, bottom: 12, side: 8 } // top: göstergenin alt kenarı, oyun ekranı günceller
    this.active = null
  }

  attach(el) {
    this.el = el
    el.textContent = ''
    this.items.clear(); this.free.length = 0
    this.pops = Array.from({ length: 14 }, () => { const d = document.createElement('div'); d.className = 'pop'; el.append(d); return d })
  }

  _make() {
    const el = document.createElement('div')
    el.className = 'plq'
    el.innerHTML = '<span class="cart plq-t"><span class="cart-w"><b></b><i></i><u></u></span></span><span class="plq-p"></span>'
    const q = (s) => el.querySelector(s)
    return { el, done: q('b'), next: q('i'), rest: q('u'), pips: q('.plq-p'), box: q('.plq-t'), x: 0, y: 0 }
  }

  add(id, view, word, hp, opts = {}) {
    if (!this.el) return
    const o = this.free.pop() || this._make()
    Object.assign(o, { id, view, word, n: 0, hp, max: hp, first: true, boss: !!opts.boss, dead: false, off: 0 })
    o.el.className = `plq in${opts.boss ? ' boss' : ''}`
    this.el.append(o.el)
    this.items.set(id, o)
    this._text(o); this._pips(o)
    return o
  }

  _text(o) {
    const cs = [...o.word]
    o.done.textContent = cs.slice(0, o.n).join('')
    o.next.textContent = cs[o.n] || ''
    o.rest.textContent = cs.slice(o.n + 1).join('')
    if (o.shown !== o.word) { o.shown = o.word; o.w = 0 } // yeniden ölç
  }

  _pips(o) {
    if (o.max <= 1 || o.boss) { o.pips.textContent = ''; return } // devin canı üstteki çubukta
    if (o.pips.childElementCount !== o.max) o.pips.innerHTML = '<s></s>'.repeat(o.max)
    ;[...o.pips.children].forEach((p, i) => p.classList.toggle('off', i >= o.hp))
  }

  setWord(id, word) {
    const o = this.items.get(id)
    if (!o) return
    o.word = word; o.n = 0
    this._text(o)
    o.el.classList.remove('crack', 'crack2', 'on')
    restart(o.el, 'swap')
  }

  setTyped(id, n) {
    if (this.active !== id) {
      const p = this.items.get(this.active)
      if (p) { p.n = 0; this._text(p); p.el.classList.remove('on') }
      this.active = id
    }
    const o = this.items.get(id)
    if (!o) return
    o.n = n
    this._text(o)
    o.el.classList.toggle('on', n > 0)
    if (n > 0) restart(o.el, 'tap')
  }

  untype() { if (this.active != null) this.setTyped(this.active, 0); this.active = null }

  slip(id, twice) {
    const o = this.items.get(id)
    if (!o) return
    restart(o.el, 'slip')
    o.el.classList.add(twice ? 'crack2' : 'crack')
  }

  setHp(id, hp) { const o = this.items.get(id); if (o) { o.hp = hp; this._pips(o) } }

  remove(id, how = 'gone') {
    const o = this.items.get(id)
    if (!o) return
    this.items.delete(id)
    if (this.active === id) this.active = null
    if (how === 'done') { o.n = [...o.word].length; this._text(o) }
    o.el.classList.remove('in', 'tap', 'slip', 'swap')
    o.el.classList.add(how === 'done' ? 'fired' : 'gone')
    setTimeout(() => { o.el.remove(); this.free.push(o) }, 260)
  }

  clear() { for (const o of this.items.values()) { o.el.remove(); this.free.push(o) } this.items.clear(); this.active = null }

  // Kısa süreli yazı (puan, "Kaçtı", ...)
  popup(pos, text, cls = '') {
    if (!this.el || !this.camera) return
    const d = this.pops[this.pi]; this.pi = (this.pi + 1) % this.pops.length
    V.copy(pos).project(this.camera)
    d.className = 'pop'
    d.textContent = text
    d.style.transform = `translate(${((V.x + 1) / 2) * this.w}px, ${((1 - V.y) / 2) * this.h}px)`
    void d.offsetWidth
    d.className = `pop go ${cls}`
  }

  update(dt, camera, w, h) {
    this.camera = camera; this.w = w; this.h = h
    if (!this.el) return
    const small = w < 700
    const list = [...this.items.values()].sort((a, b) => (b.id === this.active) - (a.id === this.active) || a.view.dist - b.view.dist)
    // önce bütün ölçümler, sonra yazımlar: düzen hesabı kare başına en fazla bir kez
    for (const o of list) if (!o.w) { o.w = o.box.offsetWidth; o.h = o.box.offsetHeight }
    const placed = []
    for (const o of list) {
      o.view.head(V)
      V.project(camera)
      const near = 1 - smooth(8, 34, o.view.dist)
      const k = (o.id === this.active ? 1.16 : lerp(0.86, 1, near)) * (small ? 0.84 : 1)
      const W = o.w * k, H = o.h * k, P = o.max > 1 && !o.boss ? H * 0.34 : 0 // P: levhanın altındaki can boncukları
      const ax = clamp(((V.x + 1) / 2) * w, W / 2 + this.inset.side, w - W / 2 - this.inset.side)
      const ay = ((1 - V.y) / 2) * h - 8
      let y = Math.max(ay, this.inset.top + H), down = false
      for (let it = 0; it < 14; it++) {
        const hit = placed.find((p) => Math.abs(p.x - ax) < (p.W + W) / 2 + 4 && y - H < p.y + p.P + 3 && y + P > p.y - p.H - 3)
        if (!hit) break
        y = down ? hit.y + hit.P + H + 4 : hit.y - hit.H - P - 4
        if (!down && y - H < this.inset.top) { down = true; y = hit.y + hit.P + H + 4 } // yukarıda yer kalmadı: aşağı doğru dene
        if (down && y > h - this.inset.bottom) break
      }
      placed.push({ x: ax, y, W, H, P })
      if (o.first) { o.x = ax; o.y = y; o.k = k; o.first = false }
      o.x = damp(o.x, ax, 26, dt); o.y = damp(o.y, y, 16, dt); o.k = damp(o.k, k, 16, dt)
      const stem = Math.max(0, ay - o.y)
      o.el.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) scale(${o.k.toFixed(3)})`
      const st = Math.round(Math.min(stem, 90))
      if (st !== o.stem) { o.stem = st; o.el.style.setProperty('--stem', `${st}px`) }
      const z = o.id === this.active ? 999 : Math.round(500 - o.view.dist * 8)
      if (z !== o.z) { o.z = z; o.el.style.zIndex = z }
    }
  }
}

function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls) }
