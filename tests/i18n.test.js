import { describe, it, expect } from 'vitest'
import { STR, ONE, makeT } from '../src/i18n.js'
import { ACHIEVEMENTS } from '../src/lib/achievements.js'
import { BOONS } from '../src/game/kinds.js'
import { clashes, makeNorm } from '../src/game/typing.js'

describe('çeviriler', () => {
  it('iki dilde aynı anahtarlar ve yer tutucular vardır', () => {
    expect(Object.keys(STR.tr).sort()).toEqual(Object.keys(STR.en).sort())
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join()
    for (const k of Object.keys(STR.en)) expect(`${k} ${vars(STR.tr[k])}`).toBe(`${k} ${vars(STR.en[k])}`)
  })
  it('nişan ve tılsım metinleri eksiksizdir', () => {
    for (const s of Object.values(STR)) {
      for (const a of ACHIEVEMENTS) expect(s[`ach_${a.id}`] && s[`ach_${a.id}_desc`]).toBeTruthy()
      for (const b of Object.keys(BOONS)) expect(s[`b_${b}`] && s[`b_${b}_d`]).toBeTruthy()
    }
    expect(makeT('tr')('wave', { n: 3 })).toBe('Dalga 3')
    expect(Object.keys(ONE).every((k) => STR.en[k])).toBe(true)
    expect(makeT('en')('nextTier', { n: 1, m: 3 })).toBe('x3 in 1 word')
    expect(makeT('en')('nextTier', { n: 2, m: 3 })).toBe('x3 in 2 words')
    expect(makeT('tr')('enemiesLeft', { n: 1 })).toBe('1 düşman kaldı')
  })
  // Menüler de yazılarak kullanılır: hiçbir ad bir başkasının öneki olamaz
  it('birlikte görünen yazılabilir adlar çakışmaz', () => {
    const groups = [
      ['mode_classic', 'mode_survival', 'mode_daily', 'mode_zen', 'go_board', 'go_stats', 'go_settings', 'go_help'],
      ['p_resume', 'p_restart', 'p_quit'], ['p_resume', 'p_finish', 'p_restart', 'p_quit'], ['again', 'toMenu'],
      Object.keys(BOONS).map((b) => `b_${b}`),
    ]
    for (const [lang, s] of Object.entries(STR)) {
      const norm = makeNorm(lang, true)
      for (const g of groups) for (const a of g) for (const b of g) if (a !== b) expect(clashes(norm(s[a]), norm(s[b])), `${lang}: ${a}/${b}`).toBe(false)
    }
  })
})
