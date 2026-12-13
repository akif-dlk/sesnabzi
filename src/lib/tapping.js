/**
 * Parmak vurma (finger tapping) testi için saf hesap fonksiyonları.
 * DOM / React bağımlılığı yoktur; Node ortamında da test edilebilir.
 *
 * Bu ölçümler klinikteki "dönüşümlü parmak vurma" (bradikinezi) muayenesinin SEZGİSEL dijital
 * karşılığıdır ve klinik olarak doğrulanmamıştır.
 */

/** Test süresi (ms). */
export const TAP_DURATION_MS = 15000

/** Bundan az vuruşlu test değerlendirilmez (ör. kullanıcı teste hiç başlamadı): sıfır vuruş 35 puan almasın. */
export const MIN_TAPS = 10

const round = (v, d = 0) => {
  const p = 10 ** d
  return Math.round(v * p) / p
}

/**
 * Ardışık vuruşlar arasındaki süreleri (ms) döndürür.
 * @param {{ t: number }[]} taps Zamana göre sıralı vuruşlar
 * @returns {number[]}
 */
export function tapIntervals(taps) {
  const out = []
  for (let i = 1; i < taps.length; i++) out.push(taps[i].t - taps[i - 1].t)
  return out
}

/**
 * Vuruş verisinden metrikleri hesaplar.
 *
 * - `taps`: doğru sırayla yapılan (geçerli) vuruş sayısı. Aynı hedefe art arda yapılan vuruşlar sayılmaz.
 * - `errors`: aynı hedefe art arda vuruş (sıra hatası) sayısı.
 * - `meanInterval` / `cv`: tüm ardışık vuruşlar arasındaki sürelerin ortalaması (ms) ve değişkenlik katsayısı (std / ort.).
 * - `decrement`: testin ikinci yarısındaki vuruş hızı ÷ ilk yarısındaki hız (1 = yavaşlama yok, <1 = yavaşlama / yorulma).
 * - `rate`: saniyedeki geçerli vuruş sayısı; `duration`: test süresi (sn).
 *
 * @param {{ t: number, side: 'L' | 'R' }[]} taps Test başlangıcına göre zaman (ms) ve hedef tarafı
 * @param {number} [durationMs=TAP_DURATION_MS] Test süresi (ms)
 * @returns {{ taps: number, cv: number, meanInterval: number, decrement: number, errors: number, duration: number, rate: number }}
 */
export function computeTappingMetrics(taps, durationMs = TAP_DURATION_MS) {
  const dur = durationMs > 0 ? durationMs : TAP_DURATION_MS
  const clean = (taps ?? [])
    .filter((p) => p && Number.isFinite(p.t) && p.t >= 0 && p.t <= dur && (p.side === 'L' || p.side === 'R'))
    .sort((a, b) => a.t - b.t)

  // Sıra hataları: önceki vuruşla aynı tarafa yapılan vuruşlar
  let errors = 0
  for (let i = 1; i < clean.length; i++) if (clean[i].side === clean[i - 1].side) errors++
  const valid = clean.length - errors

  // Ritim: ardışık vuruş aralıkları
  const iv = tapIntervals(clean)
  let meanInterval = 0
  let cv = 0
  if (iv.length) {
    meanInterval = iv.reduce((s, v) => s + v, 0) / iv.length
    const variance = iv.reduce((s, v) => s + (v - meanInterval) ** 2, 0) / iv.length
    cv = meanInterval > 0 ? Math.sqrt(variance) / meanInterval : 0
  }

  // Yavaşlama: iki yarı eşit uzunlukta olduğu için hız oranı = vuruş sayısı oranı
  const half = dur / 2
  const first = clean.filter((p) => p.t < half).length
  const second = clean.length - first
  const decrement = first > 0 ? second / first : 1

  const duration = dur / 1000
  return {
    taps: valid,
    cv: round(cv, 3),
    meanInterval: round(meanInterval),
    decrement: round(decrement, 3),
    errors,
    duration: round(duration, 2),
    rate: round(valid / duration, 2),
  }
}

/**
 * Vuruş aralıklarından (kümülatif toplamla) zaman pencerelerine göre vuruş hızını hesaplar.
 * İlk vuruş t = 0 kabul edilir; test başlangıcındaki tepki süresi bilinmediğinden, son vuruştan
 * bir ortalama aralık sonrasına kadar olan süre "kapsanan süre" sayılır ve son pencerenin hızı
 * yalnızca bu kapsanan kısma bölünerek hesaplanır (yapay bir düşüş görünmesin diye).
 * @param {number[]} intervals Ardışık vuruş aralıkları (ms)
 * @param {number} [windowMs=3000] Pencere uzunluğu (ms)
 * @param {number} [totalMs=TAP_DURATION_MS] Toplam süre (ms)
 * @returns {{ from: number, to: number, taps: number, rate: number }[]} from/to saniye, rate vuruş/sn
 */
export function rateByWindow(intervals, windowMs = 3000, totalMs = TAP_DURATION_MS) {
  const n = Math.max(1, Math.ceil(totalMs / windowMs))
  const counts = new Array(n).fill(0)
  let end = 0
  if (intervals?.length) {
    let t = 0
    counts[0] = 1 // ilk vuruş
    for (const d of intervals) {
      t += d
      const k = Math.floor(t / windowMs)
      if (k >= 0 && k < n) counts[k]++
    }
    end = Math.min(totalMs, t + t / intervals.length)
  }
  return counts.map((c, k) => {
    const from = k * windowMs
    const to = Math.min(totalMs, (k + 1) * windowMs)
    const covered = Math.min(to, end) - from
    const rate = c > 0 && covered > 0 ? c / (Math.max(covered, 500) / 1000) : 0
    return { from: from / 1000, to: to / 1000, taps: c, rate: round(rate, 2) }
  })
}
