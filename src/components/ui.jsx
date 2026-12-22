import React, { createContext, useContext, useEffect, useRef } from 'react'
import Icon from './Icon.jsx'
import { sfx } from '../lib/audio.js'
import { visibleCount } from '../lib/useTyping.js'

// Uygulama geneli bağlam: t(), ayarlar, profil, veri, dünya, bildirim
export const AppCtx = createContext(null)
export const useApp = () => useContext(AppCtx)

const click = (fn) => (e) => { sfx.ui(); fn?.(e) }

// Çini kartuş içinde kelime. Oyundaki levhalarla aynı görünüm; n harfi yazılmış.
export function Word({ children, n = 0, size }) {
  const word = String(children)
  const cs = [...word], k = visibleCount(word, n)
  return (
    <span className={`cart ${n ? 'on' : ''} ${size ? `cart-${size}` : ''}`}>
      <span className="cart-w">
        {n ? <><b>{cs.slice(0, k).join('')}</b><i>{cs[k]}</i><u>{cs.slice(k + 1).join('')}</u></> : word}
      </span>
    </span>
  )
}

// Yazılarak ya da tıklanarak seçilen düğme
export function WordButton({ word, n, size, kind = '', onClick, children, className = '', ...rest }) {
  return (
    <button type="button" className={`word-btn ${kind} ${className}`} onClick={click(onClick)} {...rest}>
      <Word n={n} size={size}>{word}</Word>
      {children}
    </button>
  )
}

export function Button({ icon, children, onClick, kind = 'plain', className = '', ...rest }) {
  return (
    <button type="button" className={`btn btn-${kind} ${className}`} onClick={click(onClick)} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children != null && <span>{children}</span>}
    </button>
  )
}

export function IconButton({ icon, label, onClick, className = '', size = 22, children, ...rest }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} onClick={click(onClick)} {...rest}>
      {icon && <Icon name={icon} size={size} />}{children}
    </button>
  )
}

// Tek seçimli düğme dizisi. Ok tuşlarıyla da gezilir.
export function Segmented({ label, value, options, onChange, dark }) {
  const ref = useRef(null)
  const move = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!d) return
    e.preventDefault(); e.stopPropagation()
    const i = options.findIndex((o) => o.value === value)
    const j = (i + d + options.length) % options.length
    sfx.ui(j); onChange(options[j].value)
    ref.current?.children[j]?.focus()
  }
  return (
    <div className={`seg ${dark ? 'seg-dark' : ''}`} role="radiogroup" aria-label={label} ref={ref} onKeyDown={move}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1}
          onClick={click(() => onChange(o.value))}>{o.label}</button>
      ))}
    </div>
  )
}

export function Toggle({ label, hint, checked, onChange }) {
  const id = React.useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}{hint && <small>{hint}</small>}</label>
      <button id={id} type="button" role="switch" aria-checked={checked} className="switch" onClick={click(() => onChange(!checked))}><span /></button>
    </div>
  )
}

export function Slider({ label, value, onChange, onDone }) {
  const id = React.useId()
  const pct = Math.round(value * 100)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="slider"><input id={id} type="range" min="0" max="100" step="5" value={pct} style={{ '--v': `${pct}%` }}
        onChange={(e) => onChange(+e.target.value / 100)} onPointerUp={onDone} onKeyUp={onDone} /><output htmlFor={id}>{pct}</output></span>
    </div>
  )
}

/** Çini pano: çift kenarlıklı beyaz sır. onClose verilirse Esc ile kapanır, odak içeride kalır. */
export function Panel({ title, sub, onClose, children, className = '', side, foot }) {
  const ref = useRef(null)
  const { t } = useApp()
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    const el = ref.current, prev = document.activeElement
    el.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape' && close.current) { e.preventDefault(); sfx.ui(-2); close.current(); return }
      if (e.key !== 'Tab') return
      const f = [...el.querySelectorAll('button, input, select, a[href], [tabindex="0"]')].filter((x) => !x.disabled && x.tabIndex >= 0 && x.offsetParent)
      if (!f.length) return
      const first = f[0], last = f[f.length - 1], a = document.activeElement
      if (e.shiftKey && (a === first || a === el)) { e.preventDefault(); last.focus() } else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); prev?.isConnected && prev.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <section className={`panel ${side ? `panel-${side}` : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <header className="panel-head">
        <h2>{title}</h2>{sub && <span className="panel-sub">{sub}</span>}
        {onClose && <IconButton icon="close" label={t('close')} onClick={onClose} />}
      </header>
      <div className="panel-body">{children}</div>
      {foot && <footer className="panel-foot">{foot}</footer>}
    </section>
  )
}

// Yapımcı imzası: menüde ve yükleme ekranında aynı yerde durur (3B sahne açılmasa da görünür)
export const Credit = ({ t }) => (
  <a className="credit" href="https://asilturkmen.com" target="_blank" rel="noopener"><span>{t('madeBy')}</span> <b>asilturkmen.com</b></a>
)

export function Toasts({ items }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((x) => (
        <div key={x.id} className={`toast ${x.kind || ''}`}>
          {x.icon && <Icon name={x.icon} size={22} />}
          <span><strong>{x.title}</strong>{x.text && <small>{x.text}</small>}</span>
        </div>
      ))}
    </div>
  )
}

export const nf = (lang) => { const f = new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US'); return (n) => f.format(n) }
// Türkçede yüzde işareti sayının önündedir: %94,5
export const pct = (lang) => { const f = nf(lang); return (n) => (lang === 'tr' ? `%${f(n)}` : `${f(n)}%`) }
