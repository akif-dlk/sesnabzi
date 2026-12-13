/**
 * Bir ölçümün, veri setindeki sağlıklı ve Parkinson grup ortalamalarına göre konumu.
 *
 * Değerlendirme turu 3, bulgu 1: önceki sürüm uzaklığı her grubun kendi standart sapmasına bölüyordu.
 * Parkinson grubunun yayılımı büyük olduğu için, iki ortalamanın da sağlıklı tarafında kalan bir değer
 * (ör. çok düşük Jitter) "Parkinson ortalamasına daha yakın" etiketi alabiliyordu.
 *
 * Bu sürüm yalnızca sıralamaya bakar. Yön, iki ortalamanın farkından belirlenir:
 *   - 'healthy': değer sağlıklı ortalamada ya da onun Parkinson'dan uzak tarafında
 *   - 'parkinson': değer Parkinson ortalamasında ya da onun ötesinde
 *   - 'between': iki ortalamanın arasında
 *
 * @param {{healthy: {mean: number}, parkinson: {mean: number}}} stats Veri seti grup istatistikleri
 * @param {number} value Ölçülen değer
 * @returns {'healthy' | 'between' | 'parkinson'}
 */
export function featureZone(stats, value) {
  const h = stats.healthy.mean
  const p = stats.parkinson.mean
  const dir = Math.sign(p - h) || 1
  const v = dir * value
  if (v <= dir * h) return 'healthy'
  if (v >= dir * p) return 'parkinson'
  return 'between'
}

export const ZONE_LABEL = {
  healthy: 'Sağlıklı ortalamanın tarafında',
  between: 'İki ortalamanın arasında',
  parkinson: 'Parkinson ortalaması düzeyinde',
}
