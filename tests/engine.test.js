import { describe, it, expect } from 'vitest'
import { Game, multiplierFor, nextTierAt, COMBO_TIERS } from '../src/game/engine.js'
import { FIELD, KINDS, BOONS, waveShape } from '../src/game/kinds.js'

const collect = (g) => {
  const ev = []
  g.subscribe((type, d) => { if (type !== 'change') ev.push([type, d]) })
  return ev
}
const types = (ev) => ev.map((e) => e[0])
const nearest = (g) => g.enemies.reduce((a, b) => (b.dist < a.dist ? b : a))
const typeWord = (g, e = nearest(g)) => { const w = e.word; g.input(w); return w }
const run = (g, ms) => { for (let k = 0; k < ms / 50; k++) g.update(50) }
// hedefin kelimesinde sıradaki harften FARKLI, sahada hiçbir kelimeye uymayan bir harf
const wrongKey = (g) => 'qxwjzvbnmkptfghcdysuoıiearl'.split('').find((c) => {
  const t = g.typed
  return !g.enemies.some((e) => e.key.startsWith(t + c))
})
// tek düşmanlı, kelimeleri bilinen sade saha
const solo = (opts = {}, words = ['kalkan']) => {
  const g = new Game({ mode: 'classic', lang: 'tr', seed: 1, ...opts })
  g.enemies = g.enemies.slice(0, words.length)
  words.forEach((w, i) => { Object.assign(g.enemies[i], { word: w, key: g.norm(w), dist: 20 + i * 5, hp: 1, maxHp: 1 }) })
  return g
}

describe('kombo', () => {
  it('eşikleri çarpana çevirir', () => {
    expect([0, 4, 5, 14, 15, 29, 30, 99].map(multiplierFor)).toEqual([1, 1, 2, 2, 3, 3, 4, 4])
    expect(nextTierAt(0)).toBe(5)
    expect(nextTierAt(30)).toBeNull()
  })
})

describe('yazma ve hedef seçimi', () => {
  it('süre ilk doğru harfle başlar; baştaki yanlış harf sayılmaz', () => {
    const g = new Game({ mode: 'classic', duration: 15, seed: 1 })
    g.update(5000)
    expect(g.status).toBe('ready')
    g.key(wrongKey(g))
    expect(g.status).toBe('ready')
    expect(g.keys.incorrect).toBe(0)
    g.key(g.enemies[0].key[0])
    expect(g.status).toBe('running')
    g.update(50)
    expect(g.elapsed).toBe(50)
  })

  it('son harf oku bırakır: puan = harf × 10 × çarpan (+ düşman primi)', () => {
    const g = solo()
    const ev = collect(g)
    g.input('kalka')
    expect(types(ev)).not.toContain('shoot')
    g.key('n')
    const shot = ev.find((e) => e[0] === 'shoot')[1]
    expect(shot).toMatchObject({ word: 'kalkan', pts: 60, mult: 1, flawless: true })
    expect(g.kills).toBe(1)
    expect(g.score).toBe(60 + KINDS.koncolos.bonus)
    expect(g.typed).toBe('')
    expect(g.keys).toEqual({ correct: 6, incorrect: 0 })
  })

  it('en yakını seçer ama yazdıkça uyan kelimeye geçer (kale / kapı)', () => {
    const g = solo({}, ['kale', 'kapı'])
    g.input('ka')
    expect(g.target.word).toBe('kale')
    g.key('p')
    expect(g.target.word).toBe('kapı')
    expect(g.keys.incorrect).toBe(0)
    g.key('ı')
    expect(g.history.at(-1).word).toBe('kapı')
  })

  it('boşluk, rakam ve noktalama zararsızdır', () => {
    const g = solo()
    g.input('ka l1.ka n')
    expect(g.kills).toBe(1)
    expect(g.keys.incorrect).toBe(0)
  })

  it('Backspace hedefi cezasız bırakır', () => {
    const g = solo({}, ['kale', 'masa'])
    g.input('ka')
    g.release()
    expect(g.typed).toBe('')
    expect(g.target).toBeNull()
    g.input('masa')
    expect(g.history.at(-1)).toMatchObject({ word: 'masa', ok: true })
  })

  it('Türkçe büyük/küçük harf kuralını izler; esnek mod Türkçe klavye istemez', () => {
    const a = solo({}, ['ışık'])
    a.input('IŞIK')
    expect(a.history[0].ok).toBe(true)
    const b = solo({}, ['ışık'])
    b.input('i')
    expect(b.status).toBe('ready')
    const c = solo({ loose: true }, ['ışık'])
    c.input('isik')
    expect(c.history[0]).toMatchObject({ word: 'ışık', ok: true })
  })
})

describe('hata ve kombo', () => {
  it('ilk hata kelimeyi çatlatır, ikincisi komboyu bir kademe düşürür', () => {
    const g = solo({}, ['kalkan', 'masa'])
    const ev = collect(g)
    g.streak = 17
    g.input('ka')
    g.key(wrongKey(g))
    expect(g.typed).toBe('ka') // yanlış harf yazılmaz
    expect(g.streak).toBe(17)
    expect(types(ev)).toContain('crack')
    g.key(wrongKey(g))
    expect(g.streak).toBe(COMBO_TIERS[1])
    expect(ev.find((e) => e[0] === 'comboDown')[1]).toMatchObject({ from: 17, to: 5 })
    g.input('lkan')
    expect(g.streak).toBe(6)
    expect(g.history[0].ok).toBe(false)
    expect(g.history[0].errs).toHaveLength(2)
  })

  it('kombo hasarı ve puanı büyütür', () => {
    const g = solo({}, ['kalkan'])
    Object.assign(g.enemies[0], { hp: 5, maxHp: 5 })
    g.streak = 14
    const ev = collect(g)
    g.input('kalkan')
    expect(ev.find((e) => e[0] === 'combo')[1].mult).toBe(3)
    expect(ev.find((e) => e[0] === 'shoot')[1]).toMatchObject({ dmg: 3, pts: 180 })
    expect(g.enemies[0].hp).toBe(2)
    expect(g.enemies[0].word).not.toBe('kalkan') // sıradaki kelime
  })

  it('harf istatistiği beklenen harfe yazılır', () => {
    const g = solo()
    g.input('ka')
    g.key(wrongKey(g))
    g.input('lkan')
    expect(g.keyStats.l).toMatchObject({ n: 1, miss: 1 })
    expect(g.keyStats.k.n).toBe(2)
  })
})

describe('süreli modlar', () => {
  it('saha hızlı yazan için hiç boşalmaz', () => {
    const g = new Game({ mode: 'classic', duration: 30, seed: 5 })
    typeWord(g)
    let min = 99
    for (let t = 0; t < 50 * 20; t++) {
      if (g.status === 'ended') break
      if (t % 10 === 0 && g.enemies.length) typeWord(g) // ~120 kelime/dk
      g.update(50)
      if (t > 20) min = Math.min(min, g.enemies.length)
    }
    expect(min).toBeGreaterThanOrEqual(2)
  })

  it('süre dolunca biter; WPM / doğruluk doğru hesaplanır', () => {
    const g = new Game({ mode: 'classic', duration: 15, seed: 8 })
    let chars = 0
    for (let i = 0; i < 10; i++) { chars += typeWord(g).length + 1; run(g, 1000) }
    run(g, 6000)
    expect(g.status).toBe('ended')
    const r = g.result()
    expect(r).toMatchObject({ endReason: 'time', elapsed: 15000, acc: 100, correctWords: 10, wrongWords: 0, rules: 3 })
    expect(r.wpm).toBe(Math.round(chars / 5 / 0.25))
    expect(r.samples).toHaveLength(15)
  })

  it('60 saniyelik turun ortasında Tepegöz gelir', () => {
    const g = new Game({ mode: 'classic', duration: 60, seed: 4 })
    typeWord(g)
    run(g, 29000)
    expect(g.enemies.some((e) => e.boss)).toBe(false)
    run(g, 1500)
    expect(g.enemies.some((e) => e.kind === 'tepegoz')).toBe(true)
  })

  it('terasa ulaşan düşman can almaz ama komboyu düşürür', () => {
    const g = solo({}, ['kalkan', 'masa'])
    const ev = collect(g)
    g.input('masa')
    g.streak = 16
    g.enemies.find((e) => e.word === 'kalkan').dist = FIELD.reach + 0.01
    run(g, 200)
    expect(types(ev)).toContain('breach')
    expect(g.streak).toBe(5)
    expect(g.status).toBe('running')
  })

  it('duraklatınca süre ve yazı durur', () => {
    const g = solo()
    g.input('ka')
    g.pause()
    g.input('lkan')
    g.update(1000)
    expect(g.typed).toBe('ka')
    expect(g.elapsed).toBe(0)
    g.resume()
    g.update(100)
    expect(g.elapsed).toBe(100)
  })
})

describe('günlük', () => {
  it('aynı tohum aynı düşmanları ve kelimeleri verir; süre 60 sn ve zorluk normaldir', () => {
    const mk = (o) => new Game({ mode: 'daily', lang: 'tr', seed: 1234, ...o })
    const a = mk({ duration: 15, difficulty: 'hard' }), b = mk()
    const list = (g) => Array.from({ length: 60 }, (_, i) => { const s = g.roster.at(i); return `${s.kind}:${s.words[0]}` })
    expect(list(a)).toEqual(list(b))
    expect(a.duration).toBe(60)
    expect(a.difficulty).toBe('normal')
    expect(a.roster.boss().words).toEqual(b.roster.boss().words)
  })
})

describe('dalgalar', () => {
  it('ulaşan düşman can götürür, kombo sıfırlanır, 0 canda biter', () => {
    const g = new Game({ mode: 'survival', seed: 11 })
    const ev = collect(g)
    g.key(nearest(g).key[0])
    g.streak = 20
    for (let i = 0; i < 4000 && g.status === 'running'; i++) g.update(50)
    expect(g.endReason).toBe('dead')
    expect(g.hearts).toBe(0)
    expect(ev.filter((e) => e[0] === 'hurt')).toHaveLength(3)
    expect(g.streak).toBe(0)
  })

  it('dev vurup geri çekilince yazdığın harfler silinmez', () => {
    const g = solo({ mode: 'survival' }, ['kahraman'])
    const boss = Object.assign(g.enemies[0], { boss: true, kind: 'tepegoz', hp: 5, maxHp: 5, dist: FIELD.reach + 0.01 })
    g.input('kahr')
    run(g, 100)
    expect(g.hearts).toBe(2)
    expect(g.enemies).toContain(boss)
    expect(g.typed).toBe('kahr')
    g.input('aman')
    expect(boss.hp).toBe(4)
    expect(g.keys.incorrect).toBe(0)
  })

  it('sahada kelime yokken basılan tuş hata sayılmaz', () => {
    const g = solo({ mode: 'survival' }, ['kalkan'])
    g.input('kalkan')
    expect(g.enemies).toHaveLength(0)
    g.key('x')
    expect(g.keys.incorrect).toBe(0)
  })

  it('dalga temizlenince üç tılsım sunar; adı yazılınca alınır ve sonraki dalga başlar', () => {
    const words = { nar: 'nar', ayaz: 'ayaz', cift: 'çift', karayel: 'karayel', kalkan: 'kalkan', kartal: 'kartal', demren: 'demren', usta: 'usta', kum: 'kum', bereket: 'bereket' }
    const g = new Game({ mode: 'survival', lang: 'tr', seed: 3, boonWords: words })
    const ev = collect(g)
    for (let i = 0; i < 6000 && g.phase !== 'choose'; i++) {
      if (g.phase === 'fight' && g.enemies.length && i % 8 === 0) typeWord(g)
      g.update(50)
    }
    expect(g.phase).toBe('choose')
    expect(g.options).toHaveLength(3)
    expect(new Set(g.options.map((o) => o.word[0])).size).toBe(3)
    const before = g.elapsed
    run(g, 2000)
    expect(g.elapsed).toBe(before) // seçerken zaman durur
    const pick = g.options[1]
    g.input(pick.word)
    expect(g.boon(pick.id)).toBe(1)
    expect(g.wave).toBe(2)
    expect(g.phase).toBe('fight')
    expect(types(ev)).toEqual(expect.arrayContaining(['clear', 'choose', 'boon', 'wave']))
  })

  it('her 5. dalgada Tepegöz vardır; dalgalar giderek sertleşir', () => {
    const g = new Game({ mode: 'survival', seed: 9 })
    expect(g.roster.wave(5).specs.filter((s) => s.kind === 'tepegoz')).toHaveLength(1)
    expect(g.roster.wave(4).specs.some((s) => s.kind === 'tepegoz')).toBe(false)
    expect(waveShape(6).count).toBeGreaterThan(waveShape(2).count)
    expect(waveShape(6).gap).toBeLessThan(waveShape(2).gap)
    expect(waveShape(3, 'hard').speed).toBeGreaterThan(waveShape(3, 'easy').speed)
  })

  it('tılsımlar etkisini gösterir', () => {
    const g = new Game({ mode: 'survival', lang: 'tr', seed: 2 })
    g.key(nearest(g).key[0])
    g.release()
    // nar: her 5. ölümde patlar, yakındaki de hasar alır
    g.boons = { nar: 1 }
    g.kills = 4
    Object.assign(g.enemies[0], { word: 'kale', key: 'kale', hp: 1, dist: 20, lane: 0 })
    Object.assign(g.enemies[1], { word: 'masa', key: 'masa', hp: 1, dist: 22, lane: 0.1 })
    g.input('kale')
    expect(g.kills).toBe(6)
    // ayaz + karayel: isabet noktasının çevresini yavaşlatır ve iter
    g.boons = { ayaz: 1, karayel: 1 }
    const e = g._spawn({ kind: 'gulyabani', hp: 4, lane: 0, words: ['orman'], progress: 0.5, wseed: 5 }, 20)
    const o = g._spawn({ kind: 'gulyabani', hp: 4, lane: 0.2, words: ['deniz'], progress: 0.5, wseed: 6 }, 22)
    const far = g._spawn({ kind: 'gulyabani', hp: 4, lane: 0, words: ['yol'], progress: 0.5, wseed: 7 }, 35)
    const v0 = g.speedOf(o)
    g.input('orman')
    expect(o.dist).toBeGreaterThan(22)
    expect(g.speedOf(o)).toBeLessThan(v0)
    expect(far.dist).toBe(35)
    // usta: kombo x2'nin altına düşmez
    g.boons = { usta: 1 }
    g.streak = 8
    g._dropCombo(true)
    expect(g.streak).toBe(5)
  })
})

describe('ok yağmuru', () => {
  it('dolunca sahadakilere hasar verir, dolmadan çalışmaz', () => {
    const g = solo({}, ['kalkan', 'masa', 'dere'])
    g.input('k')
    expect(g.rain()).toBe(false)
    g.focus = 1
    expect(g.rain()).toBe(true)
    expect(g.kills).toBe(3)
    expect(g.focus).toBe(0)
    expect(g.typed).toBe('') // yazılan hedef de düştü
  })
})

describe('pratik', () => {
  it('beş sabit hedef vardır, vurulanın yerine yenisi gelir, tehdit yoktur', () => {
    const g = new Game({ mode: 'zen', seed: 6 })
    expect(g.enemies).toHaveLength(5)
    expect(g.enemies.every((e) => e.kind === 'puta')).toBe(true)
    const d = g.enemies.map((e) => e.dist)
    typeWord(g)
    expect(g.enemies).toHaveLength(4)
    run(g, 60000)
    expect(g.enemies).toHaveLength(5)
    expect(g.status).toBe('running')
    expect(g.enemies.filter((e) => d.includes(e.dist))).toHaveLength(4)
    expect(g.result().ranked).toBe(false)
  })
})

describe('tılsım listesi', () => {
  it('her tılsımın azami seviyesi vardır', () => {
    for (const b of Object.values(BOONS)) expect(b.max).toBeGreaterThan(0)
  })
})

describe('takıldığın kelimeler', () => {
  it('kelimeye başlamadan basılan yanlış harf, sıradaki kelimenin ilk harfine yazılır', () => {
    const g = new Game({ mode: 'classic', lang: 'en', seed: 7 })
    const type = (w) => { for (const c of w) g.key(c) }
    type(g.enemies[0].key)
    const starts = new Set(g.enemies.map((e) => e.key[0]))
    const bad = [...'qxzjvw'].find((c) => !starts.has(c))
    g.key(bad)
    const next = g.enemies[0]
    type(next.key)
    expect(g.history.at(-1).errs).toEqual([{ i: 0, ch: bad }])
    expect(g.result().missed.every((m) => m.errs.length > 0)).toBe(true)
  })

  it('Backspace ile bırakılan kelimenin hatası sonraki kelimeyi lekelemez', () => {
    const g = new Game({ mode: 'classic', lang: 'en', seed: 7 })
    const [a, b] = g.enemies
    g.key(a.key[0])
    const bad = [...'qxzjvw'].find((c) => !g.enemies.some((e) => e.key.startsWith(a.key[0] + c)))
    g.key(bad)
    g.release()
    for (const c of b.key) g.key(c)
    expect(g.history.at(-1)).toMatchObject({ word: b.word, ok: true, errs: [] })
    const word = a.word
    for (const c of a.key) g.key(c) // geri dönülen kelime hatasını hatırlar
    expect(g.history.at(-1)).toMatchObject({ word, ok: false, errs: [{ i: 1, ch: bad }] })
  })
})
