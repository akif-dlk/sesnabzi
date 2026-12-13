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
 * seçilen temel özellikler veri setinin ortalama / standart sapmasıyla standartlaştırılır,
 * Öklid uzaklığına göre en yakın `k` kayıt bulunur ve onların MFCC vektörlerinin ortalaması alınır.
 *
 * Değerlendirme turu 3, bulgu 10: komşuluk yalnızca `keys` (modelin kullandığı ve kullanıcının
 * kaydırıcıyla gördüğü özellikler) üzerinden hesaplanır. Önceki sürüm modelden çıkarılan Fo ve ses
 * şiddetini de kullanıyordu; görünmeyen bu değerler MFCC'yi ve dolayısıyla skoru değiştiriyordu.
 *
 * Tur 4, bulgu 8: `exclude` verilen kaydın kişisinin (rows.group) bütün kayıtları komşulardan çıkarılır.
 *
 * @param {{ basic: number[][], mfcc: number[][], status: number[], group?: number[] }} rows Veri seti satırları
 * @param {string[]} keys Komşuluk için kullanılacak temel özellikler (BASIC'in alt kümesi)
 * @returns {(values: Record<string, number>, k?: number, exclude?: number) => { mfcc: number[], neighbors: number[] }}
 */
export function createMfccCompleter(rows, keys = BASIC) {
  const cols = keys.map((key) => BASIC.indexOf(key))
  const n = rows.basic.length
  const d = cols.length
  const mean = Array(d).fill(0)
  const std = Array(d).fill(0)
  for (const r of rows.basic) for (let j = 0; j < d; j++) mean[j] += r[cols[j]] / n
  for (const r of rows.basic) for (let j = 0; j < d; j++) std[j] += (r[cols[j]] - mean[j]) ** 2 / (n - 1)
  for (let j = 0; j < d; j++) std[j] = Math.sqrt(std[j]) || 1
  const z = rows.basic.map((r) => cols.map((c, j) => (r[c] - mean[j]) / std[j]))

  /** `exclude`: komşulardan çıkarılacak kayıt ve aynı kişinin diğer kayıtları (MFCC sızmasın diye) */
  return function complete(values, k = 5, exclude = -1) {
    const exGroup = exclude >= 0 && rows.group ? rows.group[exclude] : null
    const q = keys.map((key, j) => (values[key] - mean[j]) / std[j])
    // En yakın k komşu: küçük k için basit "en iyi k" listesi tam sıralamadan hızlıdır
    const best = []
    for (let i = 0; i < n; i++) {
      if (i === exclude || (exGroup !== null && rows.group[i] === exGroup)) continue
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
