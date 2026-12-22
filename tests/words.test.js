import { describe, it, expect } from 'vitest'
import { PACKS, MIX, lower } from '../src/lib/words.js'
import { Roster } from '../src/game/roster.js'
import { clashes, step, makeNorm } from '../src/game/typing.js'

describe('kelime paketleri', () => {
  for (const [lang, pack] of Object.entries(PACKS)) {
    it(`${lang}: geçerli ve seviye içinde benzersiz`, () => {
      const re = lang === 'tr' ? /^[a-zçğıöşü]+$/ : /^[a-z]+$/
      const all = [...pack.easy, ...pack.medium, ...pack.hard]
      expect(new Set(all).size).toBe(all.length)
      for (const w of all) expect(w).toMatch(re)
      for (const w of pack.easy) expect([...w].length).toBeLessThanOrEqual(4)
      for (const w of pack.hard) expect([...w].length).toBeGreaterThanOrEqual(8)
      expect(pack.easy.length).toBeGreaterThan(150)
    })
  }
  it('lower() Türkçe noktalı/noktasız i kuralına uyar', () => {
    expect(lower('IŞIK', 'tr')).toBe('ışık')
    expect(lower('İĞNE', 'tr')).toBe('iğne')
    expect(lower('IRON', 'en')).toBe('iron')
  })
})

describe('kadro (roster)', () => {
  it('yakın kelimeler tekrar etmez ve birbirinin öneki olmaz', () => {
    for (const lang of ['en', 'tr']) {
      const r = new Roster({ lang, seed: 7 })
      const words = Array.from({ length: 240 }, (_, i) => r.at(i).words[0])
      for (let i = 1; i < words.length; i++) {
        const near = words.slice(Math.max(0, i - 8), i)
        expect(near).not.toContain(words[i])
        for (const w of near) expect(clashes(w, words[i])).toBe(false)
      }
    }
  })

  it('baş harfler yan yana neredeyse hiç çakışmaz', () => {
    const r = new Roster({ lang: 'tr', seed: 21 })
    const heads = Array.from({ length: 200 }, (_, i) => r.at(i).words[0][0])
    let same = 0
    for (let i = 1; i < heads.length; i++) if (heads.slice(Math.max(0, i - 5), i).includes(heads[i])) same++
    expect(same).toBeLessThan(6)
  })

  it('tur ilerledikçe kelimeler uzar; cin hep kısa kelime taşır', () => {
    const r = new Roster({ lang: 'en', difficulty: 'normal', seed: 3, ramp: 60 })
    const avg = (p) => { let n = 0; for (let i = 0; i < 200; i++) n += r.word('koncolos', p).length; return n / 200 }
    expect(avg(1)).toBeGreaterThan(avg(0) + 0.4)
    for (let i = 0; i < 50; i++) expect(r.word('cin', 1).length).toBeLessThanOrEqual(4)
    expect(MIX.normal).toHaveLength(2)
  })
})

describe('önek eşleştirme', () => {
  const items = [{ id: 1, key: 'kale', near: 2 }, { id: 2, key: 'kapı', near: 1 }]
  it('yakını seçer, yazdıkça ayrışır, uymayanı reddeder', () => {
    expect(step(items, '', 'k')).toMatchObject({ id: 2, done: false })
    expect(step(items, 'ka', 'l', 2)).toMatchObject({ id: 1 })
    expect(step(items, 'kal', 'e', 1)).toMatchObject({ id: 1, done: true })
    expect(step(items, 'ka', 'z', 2)).toBeNull()
  })
  it('boşluklu adlar tek parça yazılır', () => {
    expect(makeNorm('tr')('Hayatta Kal')).toBe('hayattakal')
    expect(makeNorm('tr', true)('Çift Ok')).toBe('ciftok')
  })
})
