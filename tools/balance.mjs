// Denge simülasyonu: farklı hız/doğruluktaki oyuncular oyunu oynar.
//   node tools/balance.mjs
// Tarayıcı gerekmez; motor saf JS olduğu için binlerce saniye oyun ~1 sn sürer.
import { Game } from '../src/game/engine.js'
import { mulberry32 } from '../src/lib/rng.js'

function play(opts, { wpm, acc, react = 400 }, seed) {
  const rng = mulberry32(seed * 7919 + wpm)
  const g = new Game({ lang: 'tr', seed, ...opts })
  const keyMs = 60000 / (wpm * 5)
  let wait = 0
  const max = 12 * 60 * 1000
  g.input(g.enemies[0].word[0])
  for (let t = 0; t < max && g.status === 'running'; t += 16) {
    wait -= 16
    if (g.phase === 'choose') { const o = g.options[Math.floor(rng() * g.options.length)]; g.input(o.word); wait = 400 }
    while (wait <= 0 && g.enemies.length && g.phase !== 'clear' && g.phase !== 'choose') {
      let e = g.target
      if (!e) {
        e = g.enemies.reduce((a, b) => (b.dist < a.dist ? b : a))
        wait += react * (0.7 + rng() * 0.6)
      }
      if (g.focus >= 1 && g.enemies.length >= 4) g.rain()
      if (!g.enemies.includes(e)) break
      const want = e.key[g.typed.length]
      if (rng() < acc) g.key(want)
      else g.key(want === 'x' ? 'q' : 'x')
      wait += keyMs * (0.75 + rng() * 0.5)
    }
    g.update(16)
  }
  return g
}

const PLAYERS = [[20, 0.90], [30, 0.93], [45, 0.95], [60, 0.96], [80, 0.97], [110, 0.98], [140, 0.985]]
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length
console.log('oyuncu          | dalgalar (kolay/normal/zor: ulaşılan dalga, süre) | klasik 60sn: skor, wpm, sızan, en iyi kombo')
for (const [wpm, acc] of PLAYERS) {
  const s = ['easy', 'normal', 'hard'].map((difficulty) => {
    const r = [1, 2, 3, 4, 5].map((k) => play({ mode: 'survival', difficulty }, { wpm, acc }, k))
    return `${avg(r.map((g) => g.wave)).toFixed(1)} (${Math.round(avg(r.map((g) => g.elapsed)) / 1000)}s ${Math.round(Math.max(...r.map((g) => g.score)) / 1000)}k)`
  })
  const c = [1, 2, 3, 4, 5].map((k) => play({ mode: 'classic', duration: 60 }, { wpm, acc }, k))
  console.log(`${String(wpm).padStart(3)} wpm %${(acc * 100).toFixed(1).padEnd(4)} | ${s.map((x) => x.padEnd(16)).join(' ')} | ${Math.round(avg(c.map((g) => g.score)))}  ${Math.round(avg(c.map((g) => g.result().wpm)))}wpm  sızan ${avg(c.map((g) => g.leaks)).toFixed(1)}  kombo ${Math.round(avg(c.map((g) => g.bestStreak)))}`)
}
