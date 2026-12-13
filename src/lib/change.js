/**
 * İki ölçüm arasındaki değişimin anlamlı olup olmadığı (değerlendirme turu 3, bulgu 4 ve 5).
 *
 * Aynı kişinin aynı oturumda aldırdığı 3 klinik kayıtta ses skorunun kişi içi standart sapması
 * metrics.retest.sd puandır (kat dışı tahminlerden ölçüldü). Bu gürültünün altındaki farkları
 * "kötüleşme / iyileşme" diye renklendirmek kullanıcıyı yanıltır. Eşik, %95 en küçük saptanabilir
 * değişimdir: MDC95 = 1,96 · √2 · kişi içi SD. Bir üst sınır değildir: farkların ~%5'i bunu aşar.
 * Ev mikrofonunda gerçek gürültü daha da büyüktür; eşik bir alt sınırdır.
 *
 * Sezgisel testlerin (anket, spiral, vurma) ve onları içeren birleşik skorun tekrar ölçüm
 * gürültüsü bilinmiyor (tur 4, bulgu 4: sesin eşiği birleşik skora uygulanıyordu): onların farkı
 * renklendirilmez.
 */
import metrics from '../data/metrics.json'
import { combineScores, sessionParts } from './scoring.js'
import { FEATURE_VERSION, isCurrentVoice } from './voiceVersion.js'

export const MDC = metrics.retest.mdc95

/**
 * @param {'voice' | 'combined' | 'survey' | 'spiral' | 'tapping'} part
 * @param {number} d Yeni − eski
 * @returns {'up' | 'down' | 'noise' | 'unknown'}
 */
export function changeKind(part, d) {
  if (part !== 'voice') return 'unknown'
  if (Math.abs(d) < MDC) return 'noise'
  return d > 0 ? 'up' : 'down'
}

/**
 * İki oturumu karşılaştırılabilir hâle getirir: ses skorlarından biri farklı model sürümüyle ya da
 * farklı ölçüm yöntemiyle (featureVersion) hesaplandıysa ses, parmak vurma farklı girdi yöntemi ya da elle yapıldıysa vurma ikisinden de
 * çıkarılır; birleşik skor yalnızca ikisinde de bulunan testlerden
 * yeniden hesaplanır.
 */
export function comparablePair(now, prev, modelVersion, featureVersion = FEATURE_VERSION) {
  const a = sessionParts(now)
  const b = sessionParts(prev)
  if (!isCurrentVoice(now.voice, modelVersion, featureVersion) || !isCurrentVoice(prev.voice, modelVersion, featureVersion)) {
    a.voice = null
    b.voice = null
  }
  // Parmak vurma yalnızca aynı girdi yöntemi ve aynı elle karşılaştırılır (tur 4, bulgu 9)
  if (now.tapping?.input !== prev.tapping?.input || now.tapping?.hand !== prev.tapping?.hand) {
    a.tapping = null
    b.tapping = null
  }
  for (const k of Object.keys(a)) {
    if (a[k] == null || b[k] == null) {
      a[k] = null
      b[k] = null
    }
  }
  return { now: a, prev: b, combinedNow: combineScores(a)?.score ?? null, combinedPrev: combineScores(b)?.score ?? null }
}
