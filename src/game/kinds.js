// Oyun dengesi: düşman türleri, tılsımlar ve saha ölçüleri tek yerde.

// Okçudan metre cinsinden uzaklık
export const FIELD = { spawn: 38, reach: 5.5 }
export const LANE_W = 5.5 // şerit yarı genişliği (lane: -1..1)

// tier: [kolay, orta, zor] kelime ağırlıkları (zorluk karışımıyla çarpılır)
export const KINDS = {
  koncolos: { hp: 1, speed: 2.0, bonus: 50, tier: [1.2, 1, 0.5] },
  cin: { hp: 1, speed: 3.1, bonus: 80, tier: [1, 0, 0] },
  hortlak: { hp: 2, speed: 1.7, bonus: 150, tier: [1, 1.1, 0.8] },
  gulyabani: { hp: 4, speed: 1.25, bonus: 400, tier: [0.2, 1.1, 1] },
  tepegoz: { hp: 10, speed: 0.95, bonus: 1500, tier: [0, 0.7, 1.3], boss: true },
  puta: { hp: 1, speed: 0, bonus: 0, tier: [1, 1, 1] },
}

export const DIFF = {
  easy: { speed: 0.78, gap: 1.25, field: 4 },
  normal: { speed: 1, gap: 1, field: 5 },
  hard: { speed: 1.2, gap: 0.84, field: 6 },
}

// Dalgalar modunun tılsımları: her dalgadan sonra üçünden biri, adı YAZILARAK alınır.
export const BOONS = {
  nar: { max: 3 }, // ölen düşman patlar
  ayaz: { max: 3 }, // vurulan yavaşlar
  cift: { max: 3 }, // her N. kelimede ikinci ok
  karayel: { max: 3 }, // isabet geri iter
  kalkan: { max: 2 }, // +1 can
  kartal: { max: 3 }, // ok yağmuru hızlı dolar
  demren: { max: 2 }, // hatasız kelimede +1 hasar
  usta: { max: 2 }, // kombo tabanı
  kum: { max: 3 }, // herkes yavaş
  bereket: { max: 3 }, // daha çok puan
}
export const MAX_HEARTS = 5

export const BOON_FX = {
  narEvery: [0, 5, 4, 3], // her N. ölümde patlama
  narRadius: 5,
  ayazSlow: [0, 0.22, 0.32, 0.42], // isabet noktasının çevresi üşür
  ayazMs: 2500,
  ayazRadius: 7,
  ciftEvery: [0, 6, 5, 4],
  karayelPush: [0, 0.8, 1.3, 1.8],
  karayelRadius: 6,
  kartalGain: [1, 1.25, 1.5, 1.75],
  ustaFloor: [0, 5, 15],
  kumSlow: [1, 0.93, 0.87, 0.81],
  bereketGain: [1, 1.1, 1.2, 1.3],
}

// Bir dalga: kaç düşman, ne sıklıkta, ne hızda.
// Sayılar tools/balance.mjs ile ayarlandı: normalde 30 kelime/dk ~6., 60 kelime/dk ~12. dalgayı görür.
export function waveShape(n, difficulty = 'normal') {
  const d = DIFF[difficulty] || DIFF.normal
  const boss = n % 5 === 0
  return {
    n,
    boss,
    count: Math.min(60, boss ? 4 + Math.round(n * 1.4) : 4 + n * 2),
    gap: Math.max(200, 2700 * Math.pow(0.88, n - 1)) * d.gap * (boss ? 1.35 : 1),
    speed: Math.pow(1.055, n - 1) * d.speed,
    armor: Math.floor(n / 6), // her 6 dalgada bir dayanıklı türler +1 can kazanır
  }
}

export function kindWeights(n) {
  return {
    koncolos: 1,
    cin: n >= 2 ? 0.32 + 0.02 * n : 0,
    hortlak: n >= 3 ? 0.30 + 0.05 * n : 0,
    gulyabani: n >= 4 ? 0.05 + 0.028 * n : 0,
  }
}
