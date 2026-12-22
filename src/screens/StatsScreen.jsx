import React, { useMemo } from 'react'
import { totals } from '../lib/storage.js'
import { ACHIEVEMENTS } from '../lib/achievements.js'
import LineChart from '../components/LineChart.jsx'
import Icon from '../components/Icon.jsx'
import { useApp, Panel, nf, pct } from '../components/ui.jsx'
import { modeLabel } from './ResultsScreen.jsx'

export default function StatsScreen({ onClose }) {
  const { t, data, settings, profile } = useApp()
  const fmt = nf(settings.lang), loc = settings.lang === 'tr' ? 'tr-TR' : 'en-US'
  const tot = useMemo(() => totals(data.history), [data.history])
  const recent = useMemo(() => data.history.filter((h) => h.elapsed >= 10000).slice(-30), [data.history])
  const got = ACHIEVEMENTS.filter((a) => data.achievements[a.id]).length
  const mins = Math.round(tot.time / 60000)
  const played = mins >= 60 ? `${Math.floor(mins / 60)} ${t('hShort')} ${mins % 60} ${t('mShort')}` : `${mins} ${t('mShort')}`
  const day = (d, o) => new Date(d).toLocaleDateString(loc, o || { day: 'numeric', month: 'short' })
  const pts = useMemo(() => recent.map((h, i) => ({ x: i, y: h.wpm, h })), [recent])

  return (
    <Panel side="left" className="stats" title={t('go_stats')} sub={profile.name} onClose={onClose}>
      {tot.games === 0 ? <p className="empty"><Icon name="target" size={30} />{t('noGames')}</p> : (
        <dl className="facts">
          <div><dt>{t('bestWpm')}</dt><dd>{tot.bestWpm}</dd></div>
          <div><dt>{t('avgWpm')}</dt><dd>{tot.avgWpm}</dd></div>
          <div><dt>{t('avgAcc')}</dt><dd>{pct(settings.lang)(tot.avgAcc)}</dd></div>
          <div><dt>{t('games')}</dt><dd>{fmt(tot.games)}</dd></div>
          <div><dt>{t('timePlayed')}</dt><dd>{played}</dd></div>
          <div><dt>{t('wordsTyped')}</dt><dd>{fmt(tot.words)}</dd></div>
          <div><dt>{t('totalKills')}</dt><dd>{fmt(tot.kills)}</dd></div>
        </dl>
      )}
      <section>
        <h3>{t('trend')}</h3>
        {pts.length < 2 ? <p className="muted">{t('playMore')}</p> : (
          <LineChart points={pts} refLine={{ y: tot.avgWpm, label: t('chartAvg10', { n: tot.avgWpm }) }} label={t('trend')}
            xTicks={[[0, day(recent[0].date)], [pts.length - 1, day(recent[recent.length - 1].date)]]}
            tip={(p) => [`${p.y} ${t('wpm')}`, `${day(p.h.date)}, ${modeLabel(t, p.h)}`]} />
        )}
      </section>
      <section>
        <div className="sec-head"><h3>{t('medals')}</h3><span className="muted">{got}/{ACHIEVEMENTS.length}</span></div>
        <ul className="badges">
          {ACHIEVEMENTS.map((a) => {
            const at = data.achievements[a.id]
            return (
              <li key={a.id} className={at ? 'on' : ''}>
                <span className={`badge ${at ? 'on' : ''}`}><Icon name={at ? a.icon : 'lock'} size={22} /></span>
                <span><strong>{t(`ach_${a.id}`)}</strong><small>{t(`ach_${a.id}_desc`)}</small>{at && <small className="muted">{day(at, { day: 'numeric', month: 'short', year: 'numeric' })}</small>}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </Panel>
  )
}
