// Yazım eşleştirme — oyundaki düşmanlar, tılsım seçimi ve menü aynı kuralı kullanır:
// yazılan harfler ekrandaki kelimelerin ÖNEKİYLE eşleşir. Hedef "kilitlenmez";
// "ka" yazınca hem "kale" hem "kapı" adaydır, üçüncü harf hangisi olduğuna karar verir.
import { lower } from '../lib/words.js'

const FOLD = { ı: 'i', ş: 's', ğ: 'g', ç: 'c', ö: 'o', ü: 'u', â: 'a', î: 'i', û: 'u' }

// loose: Türkçe klavyesi olmayanlar için ş≈s, ı≈i, ğ≈g ...
export function makeNorm(lang, loose = false) {
  return (s) => {
    let out = lower(s, lang).replace(/[\s'’-]/g, '')
    if (loose) out = out.replace(/[ışğçöüâîû]/g, (c) => FOLD[c])
    return out
  }
}

/**
 * Tek harf işle.
 * items: [{ id, key, near }] — key: normalize edilmiş kelime, near: küçük olan önce seçilir
 * Dönüş: { typed, id, done } ya da eşleşme yoksa null
 */
export function step(items, typed, ch, currentId) {
  const next = typed + ch
  let best = null
  for (const it of items) {
    if (!it.key.startsWith(next)) continue
    if (it.id === currentId) { best = it; break } // yazmakta olduğun hedef önceliklidir
    if (!best || it.near < best.near) best = it
  }
  if (!best) return null
  return { typed: next, id: best.id, done: best.key.length === next.length }
}

// Aynı anda ekranda duramayacak kelimeler (biri diğerinin öneki)
export function clashes(a, b) {
  return a.startsWith(b) || b.startsWith(a)
}
