// Menüler de yazılarak gezilir: ekrandaki adlardan birini yaz, son harfte seçilir.
import { useEffect, useMemo, useRef, useState } from 'react'
import { makeNorm, step } from '../game/typing.js'
import { sfx } from './audio.js'

const isField = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)

/**
 * items: [{ id, word }]  — onPick(id), onProgress(0..1)
 * Dönüş: { id, n } — hangi ad, kaç harfi yazıldı
 */
export function useTyping(items, { lang, enabled = true, onPick, onProgress } = {}) {
  const [st, setSt] = useState({ id: null, n: 0 })
  const ref = useRef({ typed: '', id: null })
  const cb = useRef({}); cb.current = { onPick, onProgress }
  const norm = useMemo(() => makeNorm(lang, true), [lang])
  const list = useMemo(() => items.map((x, i) => ({ id: x.id, key: norm(x.word), near: i })), [items, norm])

  useEffect(() => {
    const set = (typed, id, len = 1) => { ref.current = { typed, id }; setSt({ id, n: typed.length }); cb.current.onProgress?.(typed.length / len) }
    if (!enabled) { set('', null); return }
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isField(e.target)) return
      if (e.key === 'Backspace') { if (ref.current.typed) set('', null); return }
      if (e.key.length !== 1) return
      const ch = norm(e.key)
      if (!/^\p{L}$/u.test(ch)) return
      e.preventDefault()
      const { typed, id } = ref.current
      const hit = step(list, typed, ch, id) || step(list, '', ch, null)
      if (!hit) { if (typed) { set('', null); sfx.slip(false) } return } // hiçbir adla başlamayan tuş sessizce geçilir
      const len = list.find((x) => x.id === hit.id).key.length
      sfx.letter(hit.typed.length, len, 1)
      if (hit.done) { ref.current = { typed: '', id: null }; setSt({ id: null, n: 0 }); cb.current.onPick?.(hit.id) } else set(hit.typed, hit.id, len)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [list, enabled, norm])
  return st
}

// Boşluklu adlarda vurgulanacak gerçek harf sayısı ("Çift Ok" -> yazılan 5 harf, görünen 6)
export function visibleCount(word, n) {
  let k = 0
  const cs = [...word]
  for (let i = 0; i < cs.length; i++) { if (k >= n) return i; if (/\p{L}/u.test(cs[i])) k++ }
  return cs.length
}
