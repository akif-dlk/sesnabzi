/**
 * İki ölçüm arasındaki değişimin anlamlı olup olmadığı (değerlendirme turu 3, bulgu 4 ve 5).
 *
 * Aynı kişinin aynı oturumda aldırdığı 3 klinik kayıtta ses skoru ortalama ~7,5 puan oynuyor
 * (kat dışı tahminlerden ölçüldü, bkz. metrics.retest). Bu gürültünün altındaki farkları
 * "kötüleşme / iyileşme" diye renklendirmek kullanıcıyı yanıltır. Eşik, %95 en küçük saptanabilir
 * değişimdir: MDC95 = 1,96 · √2 · kişi içi SD. Ev mikrofonunda gerçek gürültü daha da büyüktür;
 * bu eşik bir alt sınırdır.
 *
 * Sezgisel testlerin (anket, spiral, vurma) tekrar ölçüm gürültüsü bilinmiyor: onların farkı
 * renklendirilmez.
 */
import metrics from '../data/metrics.json'
import { combineScores, sessionParts } from './scoring.js'

export const MDC = metrics.retest.mdc95

/**
 * @param {'voice' | 'combined' | 'survey' | 'spiral' | 'tapping'} part
 * @param {number} d Yeni − eski
 * @returns {'up' | 'down' | 'noise' | 'unknown'}
 */
export function changeKind(part, d) {
  if (part !== 'voice' && part !== 'combined') return 'unknown'
  if (Math.abs(d) < MDC) return 'noise'
  return d > 0 ? 'up' : 'down'
}

/**
 * İki oturumu karşılaştırılabilir hâle getirir: ses skorlarından biri farklı model sürümüyle
 * hesaplandıysa ses ikisinden de çıkarılır; birleşik skor yalnızca ikisinde de bulunan testlerden
 * yeniden hesaplanır.
 */
export function comparablePair(now, prev, modelVersion) {
  const a = sessionParts(now)
  const b = sessionParts(prev)
  if (now.voice?.modelVersion !== modelVersion || prev.voice?.modelVersion !== modelVersion) {
    a.voice = null
    b.voice = null
  }
  for (const k of Object.keys(a)) {
    if (a[k] == null || b[k] == null) {
      a[k] = null
      b[k] = null
    }
  }
  return { now: a, prev: b, combinedNow: combineScores(a)?.score ?? null, combinedPrev: combineScores(b)?.score ?? null }
}
