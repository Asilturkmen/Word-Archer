import React, { useState } from 'react'
import { useApp } from './ui.jsx'

// Klavye ısı haritası: bu turda hangi tuşta kaç kez yanıldın.
// Tek renk, açıktan koyuya beş adım (doğrulanmış sıralı rampa).
const RAMP = ['#e39a87', '#d6705a', '#c04c37', '#9a3020', '#731a0c']
const ROWS = {
  tr: ['qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç'],
  en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
}

export default function KeyMap({ stats, lang }) {
  const { t } = useApp()
  const [on, setOn] = useState(null)
  const up = (k) => k.toLocaleUpperCase(lang === 'tr' ? 'tr' : 'en')
  const s = on && stats[on]
  return (
    <div className="keymap">
      <div className="keys" role="group" aria-label={t('keysTitle')}>
        {ROWS[lang].map((row, r) => (
          <div key={r} style={{ '--r': r }}>
            {[...row].map((k) => {
              const q = stats[k], miss = q?.miss || 0
              return (
                <button type="button" key={k} className={`k ${q ? '' : 'none'} ${on === k ? 'on' : ''}`} tabIndex={miss ? 0 : -1}
                  style={miss ? { background: RAMP[Math.min(miss, 5) - 1], color: miss > 2 ? '#fff' : '#101d42' } : undefined}
                  aria-label={q ? line(t, up(k), q) : up(k)}
                  onPointerEnter={() => setOn(k)} onPointerLeave={() => setOn(null)} onFocus={() => setOn(k)} onBlur={() => setOn(null)}>{up(k)}</button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="key-foot">
        <span className="ramp" aria-hidden="true">{RAMP.map((c, i) => <i key={c} style={{ background: c, color: i > 1 ? '#fff' : '#101d42' }}>{i === 4 ? '5+' : i + 1}</i>)}<em>{t('keyMisses')}</em></span>
        <span className="key-read" role="status">{s ? line(t, up(on), s) : ''}</span>
      </div>
    </div>
  )
}

export const missRate = (q) => Math.round((q.miss / Math.max(1, q.n + q.miss)) * 100)
function line(t, k, q) {
  const ms = q.t ? `, ${t('keyMs', { n: Math.round(q.ms / q.t) })}` : ''
  return t('keyRow', { k, n: q.n, m: q.miss, p: missRate(q) }) + ms
}
