import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Stage from './components/Stage.jsx'
import { AppCtx, Button, Credit, Toasts } from './components/ui.jsx'
import MenuScreen from './screens/MenuScreen.jsx'
import GameScreen from './screens/GameScreen.jsx'
import ResultsScreen from './screens/ResultsScreen.jsx'
import BoardScreen from './screens/BoardScreen.jsx'
import StatsScreen from './screens/StatsScreen.jsx'
import { SettingsPanel, HelpPanel } from './screens/Modals.jsx'
import { makeT } from './i18n.js'
import { loadData, saveData, clearData, toHistoryEntry, boardKey, bestFor, totals, STORAGE_KEY } from './lib/storage.js'
import { newlyUnlocked } from './lib/achievements.js'
import { submitScore, onlineEnabled, isSubmittable } from './lib/online.js'
import { hashString, todayKey } from './lib/rng.js'
import { sfx } from './lib/audio.js'

function useMedia(query) {
  const [v, setV] = useState(() => window.matchMedia?.(query).matches ?? false)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m) return
    const on = () => setV(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return v
}

const PANELS = { board: BoardScreen, stats: StatsScreen, settings: SettingsPanel, help: HelpPanel }
let toastId = 0

export default function App() {
  const [data, setData] = useState(loadData)
  const [world, setWorld] = useState(null)
  const [progress, setProgress] = useState(0)
  const [fail, setFail] = useState(null) // webgl | load
  const [screen, setScreen] = useState('menu') // menu | game | results
  const [panel, setPanel] = useState(null) // board | stats | settings | help
  const [game, setGame] = useState(null) // { cfg, key }
  const [run, setRun] = useState(null)
  const [toasts, setToasts] = useState([])

  const osReduced = useMedia('(prefers-reduced-motion: reduce)')
  const isTouch = useMedia('(hover: none) and (pointer: coarse)')
  const settings = data.settings
  const calm = settings.reduceMotion ?? osReduced
  const t = useMemo(() => makeT(settings.lang), [settings.lang])
  const updateSettings = useCallback((patch) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })), [])

  // ── kalıcılık (başka sekmede yapılan değişiklikleri al, üzerine yazma) ──
  const fromOtherTab = useRef(false)
  useEffect(() => {
    if (fromOtherTab.current) { fromOtherTab.current = false; return }
    saveData(data)
  }, [data])
  useEffect(() => {
    const on = (e) => { if (e.key === STORAGE_KEY && e.newValue) { fromOtherTab.current = true; setData(loadData()) } }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  // ── ses ──
  useEffect(() => { sfx.setVolume(settings.volume); sfx.setMusic(settings.music); sfx.setMuted(settings.muted) }, [settings.volume, settings.music, settings.muted])
  useEffect(() => {
    const unlock = () => sfx.unlock() // tarayıcı sesi ilk harekette açar
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock) }
  }, [])

  useEffect(() => {
    document.documentElement.lang = settings.lang
    document.title = `Word Archer: ${t('titleSuffix')}`
  }, [settings.lang, t])

  // ── 3B sahne ayarları ──
  useEffect(() => {
    if (!world) return
    const auto = settings.quality === 'auto'
    const level = auto ? settings.autoLevel || (isTouch ? 'medium' : 'high') : settings.quality
    world.auto = auto
    world.onQuality = (autoLevel) => updateSettings({ autoLevel }) // bir dahaki açılışta takılmadan başlasın
    if (world.quality !== level) world.setQuality(level)
  }, [world, settings.quality, settings.autoLevel, isTouch, updateSettings])
  useEffect(() => { if (world) { world.shakeOn = settings.shake; world.calm = calm } }, [world, settings.shake, calm])
  useEffect(() => {
    if (!world || screen === 'game') return
    world.setView(screen === 'menu' ? 'menu' : 'win')
    world.archer.cheerTo = screen === 'results' && run?.isBest ? 1 : 0
    if (screen === 'menu') world.tod.target = 1
    sfx.setScene('menu')
  }, [world, screen, run])

  const toast = useCallback((item) => {
    const id = ++toastId
    setToasts((ts) => [...ts.slice(-2), { ...item, id }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), item.ms || 3000)
  }, [])
  const setName = useCallback((name) => setData((d) => ({ ...d, profile: { ...d.profile, name } })), [])
  const resetAll = useCallback(() => {
    clearData()
    setData((d) => ({ ...d, history: [], achievements: {} })) // takma ad ve ayarlar kalır
    toast({ icon: 'check', title: t('resetDone') })
  }, [t, toast])

  // ── oyun akışı ──
  const play = useCallback((mode) => {
    const s = data.settings, m = mode || s.mode
    const cfg = { mode: m, duration: s.duration, difficulty: s.difficulty, lang: s.lang }
    if (m === 'daily') {
      cfg.dailyKey = todayKey()
      cfg.seed = hashString(`word-archer:${cfg.dailyKey}:${s.lang}`)
    }
    if (m !== s.mode) updateSettings({ mode: m })
    setPanel(null)
    setGame((g) => ({ cfg, key: (g?.key || 0) + 1 }))
    setScreen('game')
  }, [data.settings, updateSettings])
  const again = useCallback(() => play(game?.cfg.mode), [play, game])
  const goMenu = useCallback(() => { setPanel(null); setScreen('menu') }, [])

  const onGameEnd = useCallback((result) => {
    // hiç yazmadan bitirilen tur kaydedilmez (geçmişi ve nişanları şişirmesin)
    if (result.elapsed === 0 || (result.endReason === 'quit' && !result.correctWords)) { setScreen('menu'); return }
    // Yarıda bırakılan süreli tur sıralanmaz. Dalgalar'da puan yalnız artar: erken bitirmek üstünlük vermez.
    if (result.endReason === 'quit' && result.mode !== 'survival') result.ranked = false
    const prevBest = result.ranked ? bestFor(data.history, boardKey(result)) : null
    const isBest = result.ranked && result.score > 0 && (!prevBest || result.score > prevBest.score)
    const history = [...data.history, toHistoryEntry(result)]
    const unlocked = newlyUnlocked(result, totals(history), data.achievements)
    const now = Date.now()
    setData((d) => ({ ...d, history, achievements: { ...d.achievements, ...Object.fromEntries(unlocked.map((id) => [id, now])) } }))

    const send = onlineEnabled && isSubmittable(result)
    setRun({ result, prevBest, isBest, unlocked, online: send ? 'sending' : null })
    setScreen('results')
    if (isBest && prevBest) setTimeout(() => sfx.record(), 500)
    unlocked.forEach((_, i) => setTimeout(() => sfx.medal(), 1300 + i * 260))
    if (send) {
      const mark = (online) => setRun((r) => (r?.result === result ? { ...r, online } : r))
      submitScore(result, data.profile.name).then(() => mark('sent'), () => mark('error'))
    }
  }, [data.history, data.achievements, data.profile.name])

  const ctx = { t, settings, updateSettings, profile: data.profile, setName, data, calm, osReduced, isTouch, toast, resetAll, world }
  const Open = PANELS[panel]
  return (
    <AppCtx.Provider value={ctx}>
      <div className={`app at-${screen} ${calm ? 'calm' : ''} ${settings.bigLabels ? 'big' : ''} ${isTouch ? '' : 'mouse'}`}>
        <Stage onReady={setWorld} onProgress={setProgress} onFail={setFail} />
        {world && screen === 'menu' && !panel && <MenuScreen onPlay={play} onOpen={setPanel} />}
        {world && screen === 'game' && game && <GameScreen key={game.key} config={game.cfg} onEnd={onGameEnd} onQuit={goMenu} onRestart={again} />}
        {world && screen === 'results' && run && <ResultsScreen run={run} onPlay={again} onMenu={goMenu} />}
        {world && Open && <Open onClose={() => setPanel(null)} />}
        {!world && <Loader t={t} progress={progress} fail={fail} />}
        <Toasts items={toasts} />
      </div>
    </AppCtx.Provider>
  )
}

// Yay, yükleme ilerledikçe gerilir
function Loader({ t, progress, fail }) {
  const k = Math.max(0.02, progress)
  const x = 58 + k * 62
  return (
    <div className={`loader ${fail ? 'fail' : ''}`} role="status">
      <svg viewBox="0 0 240 200" aria-hidden="true">
        <path d="M58 100H214M214 100l-20-9M214 100l-20 9" transform={`translate(${-6 + (x - 58)} 0)`} className="l-arrow" />
        <path d={`M84 16L${x} 100L84 184`} className="l-string" />
        <path d="M84 16c-14 4-20-2-22-10 16 0 30 6 44 24 24 28 28 46 28 70s-4 42-28 70c-14 18-28 24-44 24 2-8 8-14 22-10" className="l-bow" />
      </svg>
      {fail ? (
        <div className="l-text"><h1>{t(fail === 'webgl' ? 'noWebgl' : 'loadError')}</h1>{fail === 'webgl' && <p>{t('noWebglHint')}</p>}<Button kind="light" onClick={() => window.location.reload()}>{t('retry')}</Button></div>
      ) : <p className="l-text" aria-label={`${t('loading')}, ${Math.round(progress * 100)}%`}>{t('loading')}</p>}
      <Credit t={t} />
    </div>
  )
}
