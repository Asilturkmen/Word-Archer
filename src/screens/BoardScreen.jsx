import React, { useEffect, useMemo, useState } from 'react'
import { DURATIONS, DIFFICULTIES, RULES } from '../game/engine.js'
import { boardKey } from '../lib/storage.js'
import { todayKey } from '../lib/rng.js'
import { onlineEnabled, fetchTop } from '../lib/online.js'
import Icon from '../components/Icon.jsx'
import { useApp, Panel, Segmented, nf, pct } from '../components/ui.jsx'

export default function BoardScreen({ onClose }) {
  const { t, settings, profile, data } = useApp()
  const [source, setSource] = useState(onlineEnabled ? 'global' : 'local')
  const [mode, setMode] = useState(settings.mode === 'zen' ? 'classic' : settings.mode)
  const [duration, setDuration] = useState(settings.duration)
  const [difficulty, setDifficulty] = useState(settings.difficulty)
  const [period, setPeriod] = useState('all')
  const [remote, setRemote] = useState({ state: 'loading', rows: [] })
  const lang = settings.lang, fmt = nf(lang), per = pct(lang), today = todayKey()
  const key = boardKey({ rules: RULES, mode, duration, difficulty, lang, dailyKey: today })

  const local = useMemo(() => data.history
    .filter((h) => h.ranked && h.score > 0 && boardKey(h) === key)
    .sort((a, b) => b.score - a.score || a.date - b.date)
    .slice(0, 10)
    .map((h) => ({ name: profile.name, score: h.score, wpm: h.wpm, acc: h.acc, date: h.date })), [data.history, key, profile.name])

  useEffect(() => {
    if (source !== 'global') return
    const ctl = new AbortController()
    setRemote((r) => ({ ...r, state: r.rows.length ? 'stale' : 'loading' }))
    fetchTop({ mode, duration, difficulty, lang, period: mode === 'daily' ? 'all' : period, dailyKey: today }, ctl.signal)
      .then((rows) => setRemote({ state: 'ok', rows: rows.map((r) => ({ name: r.name, score: r.score, wpm: r.wpm, acc: Number(r.accuracy), date: Date.parse(r.created_at), me: r.name === profile.name })) }))
      .catch((err) => { if (err.name !== 'AbortError') setRemote({ state: 'error', rows: [] }) })
    return () => ctl.abort()
  }, [source, mode, duration, difficulty, period, lang, today, profile.name])

  const global = source === 'global'
  const rows = global ? remote.rows : local
  const state = global ? remote.state : 'ok'
  const day = (d) => new Date(d).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'short' })

  return (
    <Panel side="left" className="board" title={t('go_board')} sub={mode === 'daily' ? new Date().toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : undefined} onClose={onClose}>
      <div className="filters">
        {onlineEnabled && <Segmented label={t('source')} value={source} onChange={setSource} options={[{ value: 'global', label: t('global') }, { value: 'local', label: t('myRecords') }]} />}
        <Segmented label={t('mode')} value={mode} onChange={setMode} options={['classic', 'survival', 'daily'].map((m) => ({ value: m, label: t(`mode_${m}`) }))} />
        {mode === 'classic' && <Segmented label={t('duration')} value={duration} onChange={setDuration} options={DURATIONS.map((d) => ({ value: d, label: t('secs', { n: d }) }))} />}
        {mode !== 'daily' && <Segmented label={t('difficulty')} value={difficulty} onChange={setDifficulty} options={DIFFICULTIES.map((d) => ({ value: d, label: t(`diff_${d}`) }))} />}
        {global && mode !== 'daily' && <Segmented label={t('period')} value={period} onChange={setPeriod} options={[{ value: 'all', label: t('allTime') }, { value: 'week', label: t('thisWeek') }]} />}
      </div>
      {rows.length > 0 ? (
        <table className={`rank ${state === 'stale' ? 'stale' : ''}`}>
          <thead><tr><th><span className="sr">#</span></th>{global && <th>{t('player')}</th>}<th>{t('score')}</th><th>{t('wpm')}</th><th>{t('acc')}</th><th>{t('date')}</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={r.me ? 'me' : ''}>
                <td><span className={`place p${i + 1}`}>{i + 1}</span></td>
                {global && <td className="who">{r.name}</td>}
                <td className="pts">{fmt(r.score)}</td><td>{r.wpm}</td><td>{per(r.acc)}</td><td className="muted">{day(r.date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="empty" role="status"><Icon name={state === 'error' ? 'globe' : 'trophy'} size={30} />{t(state === 'loading' || state === 'stale' ? 'loadingBoard' : state === 'error' ? 'loadFailed' : global ? 'noGlobal' : 'noLocal')}</p>
      )}
      {!onlineEnabled && <p className="muted note">{t('localOnly')}</p>}
    </Panel>
  )
}
