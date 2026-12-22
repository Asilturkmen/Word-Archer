import React, { useCallback, useEffect, useMemo } from 'react'
import { DURATIONS, DIFFICULTIES, RULES } from '../game/engine.js'
import { boardKey, bestFor } from '../lib/storage.js'
import { todayKey } from '../lib/rng.js'
import { useTyping } from '../lib/useTyping.js'
import { sfx } from '../lib/audio.js'
import Icon from '../components/Icon.jsx'
import { useApp, Credit, IconButton, Segmented, WordButton, nf } from '../components/ui.jsx'

const MODES = ['classic', 'survival', 'daily', 'zen']
const LINKS = ['board', 'stats', 'settings', 'help']

// Marka: "O" bir hedef tahtası, içine saplanmış bir ok
function Logo() {
  return (
    <h1 className="logo" aria-label="Word Archer">
      <span aria-hidden="true">W<svg className="logo-o" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#1b3b8b" /><circle cx="50" cy="50" r="37" fill="#f6f8f3" /><circle cx="50" cy="50" r="26" fill="#1b3b8b" /><circle cx="50" cy="50" r="15" fill="#e2452f" />
        <g transform="translate(50 50) rotate(-33)"><path d="M0 0H178" stroke="#101d42" strokeWidth="15" strokeLinecap="round" /><path d="M0 0H176" stroke="#f2b84b" strokeWidth="7" strokeLinecap="round" />
          <path d="M150 0l-22-17h30l22 17-22 17h-30Z" fill="#19a7a0" stroke="#101d42" strokeWidth="5" strokeLinejoin="round" /></g></svg>RD <br />ARCHER</span>
    </h1>
  )
}

export default function MenuScreen({ onPlay, onOpen }) {
  const { t, settings, updateSettings, data, profile, world, isTouch } = useApp()
  const fmt = nf(settings.lang)
  const mode = settings.mode
  const today = todayKey()

  const items = useMemo(() => [
    ...MODES.map((m) => ({ id: m, word: t(`mode_${m}`) })),
    ...LINKS.map((l) => ({ id: `go:${l}`, word: t(`go_${l}`) })),
  ], [t])

  const launch = useCallback((m) => { world.archer.release(2); sfx.loose(2); onPlay(m) }, [world, onPlay])
  const pick = useCallback((id) => { if (id.startsWith('go:')) { world.archer.setDraw(0); onOpen(id.slice(3)) } else launch(id) }, [launch, onOpen, world])
  const typed = useTyping(items, { lang: settings.lang, onPick: pick, onProgress: (k) => world.archer.setDraw(k ? 0.25 + k * 0.75 : 0) })

  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return
      const i = MODES.indexOf(mode), inSeg = e.target.closest?.('.seg')
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inSeg) { e.preventDefault(); sfx.ui(i); updateSettings({ mode: MODES[(i + (e.key === 'ArrowDown' ? 1 : 3)) % 4] }) }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !inSeg) {
        // Klasik'te süre, ötekilerde zorluk
        const [key, all] = mode === 'classic' ? ['duration', DURATIONS] : ['difficulty', DIFFICULTIES]
        const j = all.indexOf(settings[key]) + (e.key === 'ArrowRight' ? 1 : -1)
        e.preventDefault()
        if (mode !== 'daily' && all[j]) { sfx.ui(j); updateSettings({ [key]: all[j] }) }
      } else if (e.key === 'Enter' && !e.target.closest?.('button, a')) { e.preventDefault(); launch(mode) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, settings, updateSettings, launch])

  const record = (m) => {
    if (m === 'zen') return null
    const b = bestFor(data.history, boardKey({ rules: RULES, mode: m, duration: settings.duration, difficulty: m === 'daily' ? 'normal' : settings.difficulty, lang: settings.lang, dailyKey: today }))
    return b && t(m === 'daily' ? 'playedToday' : 'best', { n: fmt(b.score) })
  }

  return (
    <main className="menu">
      <div className="menu-main">
        <Logo />
        <p className="tag">{t('tag1')} {t('tag2')}</p>
        <ul className="modes">
          {MODES.map((m) => {
            const on = m === mode, rec = record(m)
            return (
              <li key={m} className={`mode ${on ? 'sel' : ''}`}>
                <WordButton word={t(`mode_${m}`)} n={typed.id === m ? typed.n : 0} size="l" onClick={() => launch(m)} onFocus={(e) => !on && e.target.matches(':focus-visible') && updateSettings({ mode: m })}>
                  <span className="mode-info"><span>{t(`mode_${m}_desc`)}</span>{rec && <small>{rec}</small>}</span>
                </WordButton>
              </li>
            )
          })}
        </ul>
        <div className="mode-opts">
          <div className={mode === 'classic' ? '' : 'dim'}><span>{t('duration')}</span><Segmented dark label={t('duration')} value={settings.duration} onChange={(duration) => updateSettings({ duration, mode: 'classic' })} options={DURATIONS.map((d) => ({ value: d, label: t('secs', { n: d }) }))} /></div>
          <div className={mode === 'daily' ? 'dim' : ''}><span>{t('difficulty')}</span><Segmented dark label={t('difficulty')} value={settings.difficulty} onChange={(difficulty) => updateSettings(mode === 'daily' ? { difficulty, mode: 'classic' } : { difficulty })} options={DIFFICULTIES.map((d) => ({ value: d, label: t(`diff_${d}`) }))} /></div>
        </div>
        <p className="menu-hint">{isTouch ? t('menuHintTouch') : t('menuHint')}</p>
        <nav className="links">
          {LINKS.map((l) => <WordButton key={l} word={t(`go_${l}`)} n={typed.id === `go:${l}` ? typed.n : 0} size="s" onClick={() => onOpen(l)} />)}
        </nav>
      </div>
      <div className="corner">
        <button type="button" className="chip" onClick={() => { sfx.ui(); onOpen('settings') }} title={t('editName')}><Icon name="user" size={18} />{profile.name}</button>
        <IconButton className="lang" label={t('switchLang')} onClick={() => updateSettings({ lang: settings.lang === 'tr' ? 'en' : 'tr' })}><span lang={settings.lang === 'tr' ? 'en' : 'tr'}>{settings.lang === 'tr' ? 'EN' : 'TR'}</span></IconButton>
        <IconButton icon={settings.muted ? 'mute' : 'sound'} label={settings.muted ? t('unmute') : t('mute')} onClick={() => updateSettings({ muted: !settings.muted })} />
      </div>
      <Credit t={t} />
    </main>
  )
}
