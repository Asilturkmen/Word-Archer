import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Game, nextTierAt } from '../game/engine.js'
import { BOONS, BOON_FX as FX } from '../game/kinds.js'
import { boardKey, bestFor } from '../lib/storage.js'
import { useTyping } from '../lib/useTyping.js'
import { sfx } from '../lib/audio.js'
import Charm, { Tulip } from '../components/Charm.jsx'
import { useApp, IconButton, Slider, Word, WordButton, Panel, nf } from '../components/ui.jsx'

// Tılsım açıklamasındaki sayı, seviyeye göre
export function boonValue(id, lv) {
  switch (id) {
    case 'nar': return FX.narEvery[lv]
    case 'ayaz': return Math.round(FX.ayazSlow[lv] * 100)
    case 'cift': return FX.ciftEvery[lv]
    case 'kartal': return Math.round((FX.kartalGain[lv] - 1) * 100)
    case 'demren': return lv
    case 'usta': return lv + 1
    case 'kum': return Math.round((1 - FX.kumSlow[lv]) * 100)
    case 'bereket': return Math.round((FX.bereketGain[lv] - 1) * 100)
    default: return ''
  }
}

let sayId = 0

export default function GameScreen({ config, onEnd, onQuit, onRestart }) {
  const { t, settings, data, world, isTouch } = useApp()
  const [game, setGame] = useState(null)
  const [, tick] = useState(0)
  const [say, setSay] = useState(null)
  const field = useRef(null)
  const hud = useRef(null)
  const ended = useRef(false)
  const fmt = nf(settings.lang)
  const best = useMemo(() => (config.mode === 'zen' ? 0 : bestFor(data.history, boardKey({ ...config, rules: 3 }))?.score || 0), []) // eslint-disable-line react-hooks/exhaustive-deps

  const shout = useCallback((text, kind = '', ms = 1500) => { const id = ++sayId; setSay({ id, text, kind }); setTimeout(() => setSay((s) => (s?.id === id ? null : s)), ms) }, [])

  // ── oyunu kur, dünyaya ve sese bağla ──
  useEffect(() => {
    ended.current = false
    const boonWords = Object.fromEntries(Object.keys(BOONS).map((b) => [b, t(`b_${b}`)]))
    const g = new Game({ ...config, loose: settings.loose, boonWords })
    let recordSaid = !best, wasFull = false, endTimer = 0
    const off = g.subscribe((type, d) => {
      switch (type) {
        case 'change':
          tick((x) => x + 1)
          if (g.focus >= 1 && !wasFull) { wasFull = true; sfx.rainReady() } else if (g.focus < 1) wasFull = false
          if (!recordSaid && g.score > best && g.status === 'running') { recordSaid = true; shout(t('newRecord'), 'gold'); sfx.medal() }
          break
        case 'type': sfx.letter(d.n, d.len || 5, g.multiplier); break
        case 'shoot': if (!d.twin) sfx.loose(d.mult); break
        case 'slip': sfx.slip(d.slips > 1); break
        case 'combo': sfx.combo(d.mult); sfx.setTier(d.mult); break
        case 'comboDown': sfx.comboDown(); sfx.setTier(g.multiplier); break
        case 'rain': sfx.rain(); break
        case 'spawn': if (d.enemy.boss) { sfx.bossIn(); sfx.setBoss(true) } break
        case 'wave': sfx.wave(); if (!d.boss) shout(t('wave', { n: d.n })); break
        case 'clear': sfx.clear(); shout(t('waveClear', { n: d.n }), 'gold', 1000); break
        case 'boon': sfx.boon(); break
        case 'second': if (d.sec <= 5 && d.sec > 0) sfx.tick(d.sec === 1); break
        case 'pause': sfx.setPaused(true); break
        case 'resume': sfx.setPaused(false); break
        case 'end': {
          sfx.setBoss(false); sfx.setTier(1)
          if (d.reason !== 'quit') { sfx.end(d.reason === 'time'); shout(t(d.reason === 'time' ? 'sunset' : 'fallen'), d.reason === 'time' ? 'gold' : 'bad', 2400) }
          endTimer = setTimeout(() => { if (!ended.current) { ended.current = true; onEnd(g.result()) } }, d.reason === 'quit' ? 0 : 1700)
          break
        }
      }
      if ((type === 'kill') && d.enemy.boss) sfx.setBoss(g.enemies.some((e) => e.boss))
    })
    world.onSound = (name, d) => {
      if (name === 'hit') sfx.hit(d)
      else if (name === 'kill') sfx.kill(d.kind, g.multiplier)
      else if (name === 'stomp') sfx.stomp(d.near)
      else sfx[name]?.()
    }
    world.setGame(g)
    world.setView('play')
    world.onTick = (dt) => g.update(dt * 1000)
    sfx.setScene('play'); sfx.setTier(1); sfx.setBoss(false); sfx.setPaused(false)
    setGame(g)
    if (import.meta.env.DEV) window.__game = g
    return () => { off(); clearTimeout(endTimer); world.onTick = null; world.onSound = null; world.setGame(null); sfx.setPaused(false); sfx.setBoss(false) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── klavye ──
  useEffect(() => {
    if (!game) return
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.repeat) { e.preventDefault(); return } // basılı kalan tuş yazı sayılmaz
      // Esc'i mola paneli işlediyse (devam) oyunu yeniden durdurma
      if (e.key === 'Escape') { if (e.defaultPrevented) return; e.preventDefault(); if (game.status === 'running') game.pause(); else if (game.status === 'ready') onQuit(); return }
      if (game.status === 'paused') return
      if (e.key === 'Enter') { if (e.target.closest?.('.boon')) return; e.preventDefault(); game.rain(); return }
      if (e.key === 'Backspace') { e.preventDefault(); game.release(); return }
      if (e.key === ' ' || e.key === "'" || e.key === '/') e.preventDefault() // sayfa kayması / hızlı arama
      if (e.key.length === 1) { e.preventDefault(); game.input(e.key) } // mobil klavyede tuş adı gelmez: bkz. onType
    }
    const away = () => { if (document.hidden || !document.hasFocus()) game.pause() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('blur', away)
    document.addEventListener('visibilitychange', away)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', away) }
  }, [game, onQuit])

  // Kelime levhaları üstteki göstergenin (saat, dalga, dev çubuğu) altında kalsın
  useEffect(() => {
    const el = hud.current
    if (!el) return
    const ro = new ResizeObserver(() => { world.labels.inset.top = el.offsetTop + el.offsetHeight + 8 })
    ro.observe(el)
    return () => ro.disconnect()
  }, [game, world])

  // Dokunmatik klavye: gizli alana düşen metnin yalnız yeni kısmını oyuna ver
  const seen = useRef('')
  const onType = (e) => {
    const v = e.target.value, p = seen.current
    if (game && game.status !== 'paused') {
      if (v.length < p.length) game.release()
      else game.input(v.startsWith(p) ? v.slice(p.length) : v.slice(-1))
    }
    seen.current = v
    if (v.length > 24) { e.target.value = ''; seen.current = '' }
  }
  const openKeyboard = () => { if (isTouch) field.current?.focus({ preventScroll: true }) }
  useEffect(() => { if (game && isTouch) field.current?.focus({ preventScroll: true }) }, [game, isTouch])

  if (!game) return null
  const g = game
  const running = g.status === 'running', ready = g.status === 'ready'
  const mult = g.multiplier, next = nextTierAt(g.streak)
  const prevTier = [0, 5, 15, 30][mult - 1]
  const boss = g.enemies.find((e) => e.boss)
  const secs = g.cfg.timed ? Math.ceil(g.timeLeft / 1000) : null
  const beaten = best > 0 && g.score > best
  const waveLeft = g.cfg.waves ? g.enemies.length + g._queue.length : 0

  return (
    <div className={`game ${g.status}`} onPointerDown={openKeyboard}>
      <input ref={field} className="ghost-input" type="text" aria-label={t('touchKeyboard')} tabIndex={-1} onInput={onType}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false" enterKeyHint="go" />

      <div className="hud-tl">
        <div className={`score ${beaten ? 'beaten' : ''}`} aria-label={t('score')}><Roll value={g.score} fmt={fmt} /></div>
        {best > 0 && <div className="score-sub">{beaten ? t('newRecord') : t('best', { n: fmt(best) })}</div>}
        {g.cfg.hearts > 0 && <div className="lives" role="img" aria-label={t('lives', { n: g.hearts })}>{Array.from({ length: g.maxHearts }, (_, i) => <Tulip key={i} on={i < g.hearts} size={26} />)}</div>}
      </div>

      <div className="hud-top" ref={hud}>
        {g.cfg.timed && <SunClock secs={secs} total={g.duration} label={t('secondsLeft', { n: secs })} idle={ready} />}
        {g.cfg.waves && <div className="wave"><strong>{t('wave', { n: g.wave })}</strong>{waveLeft > 0 && <small>{t('enemiesLeft', { n: waveLeft })}</small>}</div>}
        {boss && <div className="bossbar"><span className="sr" role="status">{t('bossIn')}</span><b aria-hidden="true">{t('boss')}</b><i><s style={{ transform: `scaleX(${boss.hp / boss.maxHp})` }} /></i></div>}
      </div>

      <div className="hud-tr">
        {settings.liveWpm && g.typeMs > 2500 && <div className="live"><b>{Math.round(g.wpm)}</b> {t('wpm')}</div>}
        <IconButton icon="pause" label={t('pause')} onClick={() => (ready ? onQuit() : g.pause())} />
      </div>

      <div className="hud-bottom">
        <div className={`combo c${mult}`} key={mult}>
          <span className="combo-x">x{mult}</span>
          <span className="combo-info"><i><s style={{ transform: `scaleX(${next ? (g.streak - prevTier) / (next - prevTier) : 1})` }} /></i>
            <small>{next ? t('nextTier', { n: next - g.streak, m: mult + 1 }) : t('comboMax')}</small></span>
        </div>
        <button type="button" className={`quiver ${g.focus >= 1 ? 'full' : ''}`} disabled={g.focus < 1} onClick={() => g.rain()} tabIndex={-1}>
          <span className="quiver-arrows" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <QuiverArrow key={i} on={g.focus * 10 >= i + 0.999 || g.focus >= 1} />)}</span>
          <small>{g.focus >= 1 ? <>{t('rain')}<kbd>{isTouch ? t('rainTap') : t('rainHow')}</kbd></> : t('rain')}</small>
        </button>
      </div>

      {ready && <p className="start-hint">{t(g.cfg.waves ? 'startHintWaves' : g.cfg.targets ? 'startHintZen' : 'startHint')}</p>}
      {say && <div className={`say ${say.kind}`} key={say.id} role="status">{say.text}</div>}
      {g.phase === 'choose' && running && <Boons g={g} t={t} touch={isTouch} />}
      {g.status === 'paused' && <Pause finish={g.words > 0} onResume={() => { g.resume(); openKeyboard() }} onRestart={onRestart} onQuit={onQuit} onFinish={() => { g.resume(); g.end('quit') }} />}
    </div>
  )
}

const QuiverArrow = ({ on }) => (
  <svg className={on ? 'on' : ''} viewBox="0 0 10 34"><path d="M5 1 8.500 8H6v14l3 3v8L5 29.500 1 33v-8l3-3V8H1.500Z" /></svg>
)

// Puan yukarı doğru sayar
function Roll({ value, fmt }) {
  const [v, setV] = useState(value)
  const cur = useRef(value)
  useEffect(() => {
    let raf
    const from = cur.current, t0 = performance.now()
    const f = (now) => { const k = Math.min(1, Math.max(0, now - t0) / 320); cur.current = Math.round(from + (value - from) * (1 - (1 - k) ** 3)); setV(cur.current); if (k < 1) raf = requestAnimationFrame(f) }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span>{fmt(v)}</span>
}

// Güneş saattir: ufka değince süre biter
function SunClock({ secs, total, label, idle }) {
  const p = 1 - secs / total
  const a = Math.PI * (0.80 - 0.80 * p)
  const x = 110 + Math.cos(a) * 92, y = 76 - Math.sin(a) * 60
  return (
    <div className={`sun ${secs <= 5 && !idle ? 'low' : ''}`} role="timer" aria-label={label}>
      <svg viewBox="0 0 220 84" aria-hidden="true">
        <path d="M18 76A92 60 0 0 1 202 76" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" opacity=".8" />
        <path d="M2 76.500H218" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" />
        <g className="sun-disc" style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }}>
          {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-14V-18" stroke="#ffd36e" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 45})`} />)}
          <circle r="9.500" fill="#ffc24a" stroke="#fff3d6" strokeWidth="2" />
        </g>
      </svg>
      <b>{secs}</b>
    </div>
  )
}

function Boons({ g, t, touch }) {
  return (
    <div className="boons" role="group" aria-label={t('boonTitle')}>
      <h2>{t('boonTitle')}</h2>
      <div className="boon-row">
        {g.options.map((o, i) => {
          const max = BOONS[o.id].max
          return (
            <button type="button" className={`boon ${g.targetId === o.id ? 'on' : ''}`} key={o.id} style={{ '--i': i }} onClick={() => { sfx.unlock(); g.choose(o.id) }}>
              <Charm id={o.id} size={104} />
              <Word n={g.targetId === o.id ? g.typed.length : 0} size="l">{o.word}</Word>
              <p>{t(`b_${o.id}_d`, { n: boonValue(o.id, o.level) })}</p>
              <span className="lv" aria-label={t('boonLevel', { n: o.level })}>{Array.from({ length: max }, (_, k) => <i key={k} className={k < o.level ? 'on' : ''} />)}</span>
            </button>
          )
        })}
      </div>
      <p className="boons-hint">{t(touch ? 'boonHintTouch' : 'boonHint')}</p>
    </div>
  )
}

function Pause({ finish, onResume, onRestart, onQuit, onFinish }) {
  const { t, settings: s, updateSettings } = useApp()
  const acts = { p_resume: onResume, ...(finish ? { p_finish: onFinish } : {}), p_restart: onRestart, p_quit: onQuit }
  const items = useMemo(() => Object.keys(acts).map((id) => ({ id, word: t(id) })), [t, finish]) // eslint-disable-line react-hooks/exhaustive-deps
  const typed = useTyping(items, { lang: s.lang, onPick: (id) => acts[id]() })
  useEffect(() => {
    const on = (e) => { if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); onResume() } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [onResume])
  return (
    <div className="veil">
      <Panel title={t('paused')} onClose={onResume} className="panel-pause">
        <p className="lead">{t('pausedHint')}</p>
        <div className="stack">{items.map((x, i) => <WordButton key={x.id} word={x.word} n={typed.id === x.id ? typed.n : 0} size="l" kind={i ? '' : 'go'} onClick={acts[x.id]} />)}</div>
        <div className="pause-snd">
          <Slider label={t('sfxVol')} value={s.muted ? 0 : s.volume} onChange={(volume) => updateSettings({ volume, muted: false })} onDone={() => sfx.loose(2)} />
          <Slider label={t('musicVol')} value={s.muted ? 0 : s.music} onChange={(music) => updateSettings({ music, muted: false })} />
        </div>
      </Panel>
    </div>
  )
}
