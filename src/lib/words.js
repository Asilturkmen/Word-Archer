import en from '../data/words-en.js'
import tr from '../data/words-tr.js'

export const PACKS = { en, tr }

// Dile duyarlı küçük harf: Türkçe'de "I" -> "ı", "İ" -> "i" olmalı.
export function lower(s, lang) {
  return lang === 'tr' ? s.toLocaleLowerCase('tr-TR') : s.toLowerCase()
}

// Zorluk başına [başlangıç, bitiş] karışımı: [kolay, orta, zor] olasılıkları.
// Tur ilerledikçe başlangıçtan bitişe doğru kayar (bkz. game/roster.js).
export const MIX = {
  easy: [[0.8, 0.2, 0], [0.5, 0.45, 0.05]],
  normal: [[0.6, 0.37, 0.03], [0.15, 0.55, 0.3]],
  hard: [[0.2, 0.55, 0.25], [0, 0.4, 0.6]],
}
