import React, { useEffect, useMemo, useRef, useState } from 'react'
import LineChart, { BAD } from '../components/LineChart.jsx'
import KeyMap, { missRate } from '../components/KeyMap.jsx'
import Charm from '../components/Charm.jsx'
import Icon from '../components/Icon.jsx'
import { ACHIEVEMENTS } from '../lib/achievements.js'
import { useTyping } from '../lib/useTyping.js'
import { sfx } from '../lib/audio.js'
import { useApp, IconButton, Panel, WordButton, nf, pct } from '../components/ui.jsx'

export function modeLabel(t, r) {
  const parts = [t(`mode_${r.mode}`)]
  if (r.mode === 'classic') parts.push(t('secs', { n: r.duration }))
  if (r.mode === 'daily') { const [y, m, d] = r.dailyKey.split('-'); parts.push(new Date(y, m - 1, d).toLocaleDateString(t.lang === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long' })) }
  else parts.push(t(`diff_${r.difficulty}`))
  return parts.join(', ')
}

function useCountUp(target, still) {
  const [v, setV] = useState(still ? target : 0)
  useEffect(() => {
    if (still) { setV(target); return }
    let raf
    const t0 = performance.now()
    const f = (now) => {
      const k = Math.min(1, Math.max(0, now - t0) / 1100)
      setV(Math.round(target * (1 - (1 - k) ** 4)))
      if (k < 1) raf = requestAnimationFrame(f)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [target, still])
  return v
}

// Anlık hız: son 5 saniyede yazılan harfler. Yazacak bir şey yokken geçen süre sayılmaz.
export function speedSeries(samples) {
  const out = []
  samples.forEach((s, i) => {
    const p = samples[i - 5] || { n: 0, ms: 0 }
    const ms = s.ms - p.ms
    out.push({ x: s.t, y: ms > 600 ? Math.round((s.n - p.n) / 5 / (ms / 60000)) : out[i - 1]?.y || 0, marks: s.errors })
  })
  return out
}

export default function ResultsScreen({ run, onPlay, onMenu }) {
  const { t, settings, calm, toast, world } = useApp()
  const r = run.result
  const fmt = nf(settings.lang), per = pct(settings.lang)
  const score = useCountUp(r.score, calm)
  const [table, setTable] = useState(false)
  const born = useRef(performance.now())
  const zen = r.mode === 'zen', waves = r.mode === 'survival'

  const items = useMemo(() => [{ id: 'again', word: t('again') }, { id: 'menu', word: t('toMenu') }], [t])
  const go = (id) => { if (id === 'again') { world.archer.release(2); sfx.loose(2); onPlay() } else onMenu() }
  const typed = useTyping(items, { lang: settings.lang, onPick: go, onProgress: (k) => world.archer.setDraw(k ? 0.25 + k * 0.75 : 0) })

  useEffect(() => {
    const on = (e) => {
      if (performance.now() - born.current < 700) return // turun son tuşu yanlışlıkla yeniden başlatmasın
      if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); go('again') } else if (e.key === 'Escape') { e.preventDefault(); onMenu() }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }) // go her çizimde yenilenir

  const share = async () => {
    const text = t('shareText', { mode: modeLabel(t, r), score: fmt(r.score), wpm: r.wpm, acc: fmt(r.acc) })
    const url = window.location.href.split('#')[0]
    try {
      if (navigator.share) { await navigator.share({ title: 'Word Archer', text, url }); return }
      await navigator.clipboard.writeText(`${text} ${url}`)
      toast({ icon: 'check', title: t('copied') })
    } catch (err) {
      if (err?.name !== 'AbortError') toast({ icon: 'close', title: t('copyFailed'), kind: 'bad' })
    }
  }

  const speed = useMemo(() => speedSeries(r.samples), [r])
  const secs = Math.round(r.elapsed / 1000)
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
  const missedKeys = Object.entries(r.keyStats).filter(([, q]) => q.miss > 0).sort((a, b) => b[1].miss - a[1].miss)
  const prev = run.prevBest
  const versus = !r.ranked ? t('unranked') : !r.score ? '' : run.isBest ? (prev ? t('beatBy', { n: fmt(r.score - prev.score) }) : t('firstRecord')) : prev && prev.score > r.score ? t('toBest', { n: fmt(prev.score - r.score) }) : ''
  const charms = Object.entries(r.boons)

  return (
    <Panel side="right" className="results" title={t({ dead: 'fallen', time: 'sunset' }[r.endReason] || 'finished')} sub={modeLabel(t, r)}
      foot={<>
        <WordButton word={t('again')} n={typed.id === 'again' ? typed.n : 0} size="l" kind="go" onClick={() => go('again')} />
        <WordButton word={t('toMenu')} n={typed.id === 'menu' ? typed.n : 0} size="l" onClick={() => go('menu')} />
        <IconButton icon="share" label={t('share')} onClick={share} />
      </>}>
      <div className={`final ${run.isBest ? 'best' : ''}`}>
        {run.isBest && <span className="ribbon">{t('newRecord')}</span>}
        <div className="final-score" aria-label={`${t('score')}: ${fmt(r.score)}`}>{fmt(score)}</div>
        {versus && <p>{versus}</p>}
        {run.online && <p className={`online ${run.online}`} role="status"><Icon name={run.online === 'sent' ? 'check' : 'globe'} size={16} />{t(`online_${run.online}`)}</p>}
      </div>

      <dl className="facts">
        <div><dt>{t('wpm')}</dt><dd>{r.wpm}</dd></div>
        <div><dt>{t('acc')}</dt><dd>{per(r.acc)}</dd></div>
        <div><dt>{t('bestCombo')}</dt><dd>{r.bestStreak}</dd></div>
        <div><dt>{t(zen ? 'targets' : 'kills')}</dt><dd>{r.kills}</dd></div>
        {waves ? <div><dt>{t('waveReached')}</dt><dd>{r.level}</dd></div> : <div><dt>{t('words')}</dt><dd>{r.correctWords}</dd></div>}
      </dl>

      {run.unlocked.length > 0 && (
        <section>
          <h3>{t(run.unlocked.length > 1 ? 'achUnlockedMany' : 'achUnlocked')}</h3>
          <ul className="badges fresh">
            {run.unlocked.map((id, i) => (
              <li key={id} className="on" style={{ '--i': i }}><span className="badge on"><Icon name={ACHIEVEMENTS.find((x) => x.id === id).icon} size={22} /></span>
                <span><strong>{t(`ach_${id}`)}</strong><small>{t(`ach_${id}_desc`)}</small></span></li>
            ))}
          </ul>
        </section>
      )}

      {charms.length > 0 && (
        <section>
          <h3>{t('charms')}</h3>
          <ul className="charms">{charms.map(([id, lv]) => <li key={id}><Charm id={id} size={44} /><span>{t(`b_${id}`)}</span><Level n={lv} /></li>)}</ul>
        </section>
      )}

      <section>
        <div className="sec-head"><h3>{t('chartTitle')}</h3>
          {speed.some((p) => p.marks) && <span className="legend"><i style={{ background: BAD }} />{t('chartErr')}</span>}
          {speed.length > 3 && <IconButton icon={table ? 'chart' : 'table'} size={18} label={t(table ? 'asChart' : 'asTable')} onClick={() => setTable(!table)} />}</div>
        {speed.length <= 3 ? <p className="muted">{t('notEnough')}</p> : table ? (
          <div className="scroll"><table><thead><tr><th>{t('time')}</th><th>{t('wpm')}</th><th>{t('chartErr')}</th></tr></thead>
            <tbody>{speed.map((p) => <tr key={p.x}><td>{clock(p.x)}</td><td>{p.y}</td><td>{p.marks || ''}</td></tr>)}</tbody></table></div>
        ) : (
          <LineChart points={speed} refLine={{ y: r.wpm, label: t('chartAvg', { n: r.wpm }) }} label={t('chartTitle')}
            xTicks={[[speed[0].x, clock(speed[0].x)], [speed[Math.floor(speed.length / 2)].x, clock(speed[Math.floor(speed.length / 2)].x)], [speed[speed.length - 1].x, clock(secs)]]}
            tip={(p) => [`${p.y} ${t('wpm')}`, clock(p.x), p.marks ? t('chartErrs', { n: p.marks }) : null]} />
        )}
      </section>

      {r.missed.length > 0 && (
        <section>
          <h3>{t('missedTitle')}</h3>
          <ul className="missed">{r.missed.map((m, i) => <li key={i}><Missed {...m} /></li>)}</ul>
        </section>
      )}

      <section>
        <h3>{t('keysTitle')}</h3>
        <p className="muted">{t(missedKeys.length ? 'keysHint' : 'keysClean')}</p>
        {missedKeys.length > 0 && (table ? (
          <div className="scroll"><table><thead><tr><th>{t('key')}</th><th>{t('hits')}</th><th>{t('chartErr')}</th><th>{t('errRate')}</th></tr></thead>
            <tbody>{missedKeys.map(([k, q]) => <tr key={k}><td>{k.toLocaleUpperCase(r.lang)}</td><td>{q.n}</td><td>{q.miss}</td><td>{per(missRate(q))}</td></tr>)}</tbody></table></div>
        ) : <KeyMap stats={r.keyStats} lang={r.lang} />)}
      </section>
    </Panel>
  )
}

export const Level = ({ n, max = n }) => <span className="lv">{Array.from({ length: max }, (_, k) => <i key={k} className={k < n ? 'on' : ''} />)}</span>

// Yanlış basılan harfi, basılması gerekenin üstünde göster
function Missed({ word, errs }) {
  const at = {}
  for (const e of errs) (at[e.i] ||= []).push(e.ch)
  return <span className="miss">{[...word].map((c, i) => (at[i] ? <ruby key={i}>{c}<rt>{at[i].slice(0, 3).join('')}</rt></ruby> : c))}</span>
}
