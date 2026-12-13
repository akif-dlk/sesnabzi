/**
 * Model sayfası için ortak yardımcılar: özellik adları, kısa Türkçe etiketler
 * ve "Ne olur?" laboratuvarındaki MFCC tamamlama (en yakın komşu) hesabı.
 */
import { FEATURE_INFO } from '../../data/content'

/** Modelin 6 temel akustik özelliği (veri setindeki sütun adlarıyla). */
export const BASIC = ['Fo_Hz', 'Jitter', 'Shimmer', 'HNR', 'NHR', 'meanIntensity']

/** Grafiklerde yer kazanmak için kısa özellik adları. */
export const SHORT_LABEL = {
  Fo_Hz: 'Fo',
  Jitter: 'Jitter',
  Shimmer: 'Shimmer',
  HNR: 'HNR',
  NHR: 'NHR',
  meanIntensity: 'Şiddet',
}

/**
 * Bir özelliğin Türkçe etiketini döndürür. `MFCC_7` gibi katsayılar "MFCC 7" olarak yazılır.
 * `short` doğruysa parantez içi açıklama atılır ("Temel Frekans (Fo)" → "Temel Frekans").
 */
export function featureLabel(key, short = false) {
  if (key.startsWith('MFCC_')) return `MFCC ${key.slice(5)}`
  const label = FEATURE_INFO[key]?.label ?? key
  return short ? label.split(' (')[0] : label
}

/** Sıralı bir dizinin p. yüzdeliğini (0..1) doğrusal ara değerlemeyle hesaplar. */
export function quantile(sorted, p) {
  if (!sorted.length) return 0
  const pos = (sorted.length - 1) * p
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

/**
 * MFCC tamamlayıcı hazırlar (Python'daki `tahmin_et` ile aynı mantık):
 * 6 temel özellik veri setinin ortalama / standart sapmasıyla standartlaştırılır,
 * Öklid uzaklığına göre en yakın `k` kayıt bulunur ve onların MFCC vektörlerinin ortalaması alınır.
 *
 * @param {{ basic: number[][], mfcc: number[][], status: number[] }} rows Veri seti satırları
 * @returns {(basic: number[], k?: number) => { mfcc: number[], neighbors: number[] }}
 */
export function createMfccCompleter(rows) {
  const n = rows.basic.length
  const d = BASIC.length
  const mean = Array(d).fill(0)
  const std = Array(d).fill(0)
  for (const r of rows.basic) for (let j = 0; j < d; j++) mean[j] += r[j] / n
  for (const r of rows.basic) for (let j = 0; j < d; j++) std[j] += (r[j] - mean[j]) ** 2 / (n - 1)
  for (let j = 0; j < d; j++) std[j] = Math.sqrt(std[j]) || 1
  const z = rows.basic.map((r) => r.map((v, j) => (v - mean[j]) / std[j]))

  return function complete(basic, k = 5) {
    const q = basic.map((v, j) => (v - mean[j]) / std[j])
    // En yakın k komşu: küçük k için basit "en iyi k" listesi tam sıralamadan hızlıdır
    const best = []
    for (let i = 0; i < n; i++) {
      let dist = 0
      for (let j = 0; j < d; j++) {
        const t = z[i][j] - q[j]
        dist += t * t
      }
      if (best.length < k || dist < best[best.length - 1].dist) {
        best.push({ i, dist })
        best.sort((a, b) => a.dist - b.dist)
        if (best.length > k) best.pop()
      }
    }
    const m = rows.mfcc[0].length
    const mfcc = Array(m).fill(0)
    for (const { i } of best) for (let j = 0; j < m; j++) mfcc[j] += rows.mfcc[i][j] / best.length
    return { mfcc, neighbors: best.map((b) => b.i) }
  }
}
