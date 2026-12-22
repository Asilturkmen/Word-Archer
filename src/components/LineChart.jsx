import React, { useEffect, useId, useMemo, useRef, useState } from 'react'

// Tek serili çizgi grafiği (bağımlılıksız SVG). Ölçüler kapsayıcıya göre: yazılar hep okunur boyda.
// points: [{ x, y, marks?, label }]   ref: { y, label }   tip(p): [değer, açıklama, ek?]
const INK = '#2f57b8'
export const BAD = '#d63a26'
const PAD = { l: 34, r: 14, t: 14, b: 24 }

export default function LineChart({ points, refLine, height = 168, xTicks, tip, label }) {
  const box = useRef(null)
  const [w, setW] = useState(0)
  const [at, setAt] = useState(null)
  const clip = useId()
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const g = useMemo(() => {
    if (!w || points.length < 2) return null
    const W = w - PAD.l - PAD.r, H = height - PAD.t - PAD.b
    const x0 = points[0].x, x1 = points[points.length - 1].x
    const top = niceMax(Math.max(20, refLine?.y || 0, ...points.map((p) => p.y)))
    const sx = (x) => PAD.l + ((x - x0) / (x1 - x0 || 1)) * W
    const sy = (y) => PAD.t + H - (Math.max(0, y) / top) * H
    const xy = points.map((p) => [sx(p.x), sy(p.y)])
    const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
    // Ortalama yazısı çizginin üstüne binmesin: dört köşeden en boş olanı seç
    let tag = null
    if (refLine) {
      const ry = sy(refLine.y), tw = refLine.label.length * 7 + 12
      for (const right of [true, false]) for (const up of [true, false]) {
        const y = ry + (up ? -7 : 16), mid = y - 4
        if (y < 12 || y > PAD.t + H) continue
        const inside = xy.filter(([x]) => (right ? x > PAD.l + W - tw : x < PAD.l + tw))
        const room = Math.min(60, ...inside.map(([, py]) => Math.abs(py - mid)))
        if (!tag || room > tag.room + 1) tag = { room, y, right }
      }
    }
    return { W, H, top, sx, sy, xy, tag, line, area: `${line}L${xy[xy.length - 1][0].toFixed(1)} ${sy(0)}L${xy[0][0].toFixed(1)} ${sy(0)}Z` }
  }, [w, height, points, refLine?.y, refLine?.label])

  const near = (e) => {
    if (!g) return
    const x = e.clientX - box.current.getBoundingClientRect().left
    let best = 0
    g.xy.forEach(([px], i) => { if (Math.abs(px - x) < Math.abs(g.xy[best][0] - x)) best = i })
    setAt(best)
  }
  const onKey = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!d) return
    e.preventDefault()
    setAt((i) => Math.max(0, Math.min(points.length - 1, i == null ? (d > 0 ? 0 : points.length - 1) : i + d)))
  }

  const p = at != null && g ? points[Math.min(at, points.length - 1)] : null
  const [v, d, extra] = p ? tip(p) : []
  const px = p ? g.xy[Math.min(at, points.length - 1)] : null
  return (
    <div className="chart" ref={box} style={{ height }} role="group" aria-label={label} tabIndex={0}
      onPointerMove={near} onPointerDown={near} onPointerLeave={() => setAt(null)} onKeyDown={onKey} onFocus={() => setAt((i) => i ?? points.length - 1)} onBlur={() => setAt(null)}>
      {g && (
        <svg width={w} height={height} aria-hidden="true">
          <clipPath id={clip}><rect x={PAD.l} y="0" width={g.W + PAD.r} height={height} /></clipPath>
          {[0, 0.5, 1].map((k) => (
            <g key={k}>
              <path d={`M${PAD.l} ${Math.round(g.sy(g.top * k)) + 0.5}h${g.W}`} className="grid" />
              <text x={PAD.l - 8} y={g.sy(g.top * k) + 4} textAnchor="end">{Math.round(g.top * k)}</text>
            </g>
          ))}
          {xTicks.map(([x, s], i) => <text key={i} x={g.sx(x)} y={height - 6} textAnchor={i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'}>{s}</text>)}
          {refLine && <path d={`M${PAD.l} ${g.sy(refLine.y)}h${g.W}`} className="ref" />}
          <g clipPath={`url(#${clip})`}>
            <path d={g.area} fill={INK} opacity=".10" />
            <path d={g.line} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </g>
          {points.map((q, i) => q.marks > 0 && <circle key={i} cx={g.xy[i][0]} cy={g.xy[i][1]} r="4.500" fill={BAD} className="ring" />)}
          {g.tag && <text x={g.tag.right ? PAD.l + g.W : PAD.l + 4} y={g.tag.y} textAnchor={g.tag.right ? 'end' : 'start'} className="ref-t">{refLine.label}</text>}
          {px && <><path d={`M${px[0]} ${PAD.t}V${PAD.t + g.H}`} className="cross" /><circle cx={px[0]} cy={px[1]} r="5" fill={p.marks ? BAD : INK} className="ring" /></>}
        </svg>
      )}
      {p && (
        <div className="tip" role="status" style={{ left: Math.max(64, Math.min(w - 64, px[0])), top: Math.max(4, px[1] - 12) }}>
          <b>{v}</b><span>{d}</span>{extra && <span className="tip-bad"><i style={{ background: BAD }} />{extra}</span>}
        </div>
      )}
    </div>
  )
}

// Eksen tepesi yuvarlak sayı olsun
function niceMax(v) {
  return [20, 40, 60, 80, 100, 120, 160, 200, 240, 300].find((s) => s >= v) || Math.ceil(v / 100) * 100
}
