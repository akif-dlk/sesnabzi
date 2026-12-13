/**
 * Kayıt kalitesi: süre, kırpılma, seviye ve ortam gürültüsü (SNR).
 * DOM kullanmaz; `scripts/verify.mjs` Node.js içinde de çağırır.
 */

/**
 * Sinyal/gürültü oranı eşikleri (dB). Tur 4'te Jitter ve Shimmer döngü bazlı ölçülmeye başlayınca
 * gürültüye duyarlılık arttı: sağlıklı örneğe beyaz gürültü eklendiğinde skor SNR 30 dB'de ~6,
 * 25 dB'de ~14, 20 dB'de ~32 puan yükseliyor (npm run verify'daki duyarlılık tablosu; Praat
 * ölçümleri de gürültüyle aynı yönde bozulur). 30 dB altında uyarı verilir, 25 dB altında ses
 * ölçümü skora katılmaz.
 */
export const SNR_WARN_DB = 30
export const SNR_MIN_DB = 25

const median = (a) => {
  if (!a.length) return 0
  const s = [...a].sort((x, y) => x - y)
  return s[Math.floor(s.length / 2)]
}

/** 25 ms'lik çerçevelerin RMS değerleri */
function frameRms(samples, sr, from = 0, to = samples.length) {
  const n = Math.floor(0.025 * sr)
  const out = []
  for (let s = from; s + n <= to; s += n) {
    let sum = 0
    for (let i = s; i < s + n; i++) sum += samples[i] * samples[i]
    out.push(Math.sqrt(sum / n))
  }
  return out
}

/**
 * Ortam gürültüsüne göre sinyal/gürültü oranı (dB).
 * Gürültü tabanı: `noiseUntil` verilirse kaydın o saniyeye kadarki bölümü (mikrofon kaydında geri sayım
 * sırasında alınan sessizlik); verilmezse tepe seviyenin %3'ünün altındaki çerçeveler (en az 0,2 sn).
 * Sinyal: tepe seviyenin %10'unu aşan (sesli) çerçevelerin medyanı. Gürültü ölçülemiyorsa `null`.
 */
export function estimateSnr(samples, sr, { noiseUntil } = {}) {
  let peak = 0
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]))
  if (peak === 0) return null
  const split = noiseUntil ? Math.min(samples.length, Math.floor(noiseUntil * sr)) : 0
  const voiced = frameRms(samples, sr, split).filter((r) => r > 0.1 * peak)
  const noise = noiseUntil ? frameRms(samples, sr, 0, split) : frameRms(samples, sr).filter((r) => r < 0.03 * peak)
  if (voiced.length < 8 || noise.length < 8) return null
  const nf = Math.max(median(noise), 1e-7)
  return 20 * Math.log10(median(voiced) / nf)
}

/** Kayıt kalitesi ölçümleri: süre, kırpılma (clipping) oranı, tepe ve ortalama seviye, ortam gürültüsü. */
export function qualityReport(samples, sr, { noiseUntil } = {}) {
  let peak = 0
  let clipped = 0
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i])
    if (a > peak) peak = a
    if (a > 0.985) clipped++
    sum += samples[i] * samples[i]
  }
  const rms = Math.sqrt(sum / Math.max(1, samples.length))
  const snrDb = estimateSnr(samples, sr, { noiseUntil })
  const warnings = []
  if (samples.length / sr < 2) warnings.push('Kayıt çok kısa. En az 3 saniye kesintisiz ses verin.')
  if (peak < 0.05) warnings.push('Ses seviyesi çok düşük. Mikrofona biraz daha yaklaşın veya daha yüksek sesle deneyin.')
  if (clipped / samples.length > CLIP_MAX) {
    warnings.push('Ses çok yüksek ve kırpılmış. Kırpılma Jitter ve Shimmer ölçümünü bozduğu için bu ölçüm skora katılmaz; mikrofondan biraz uzaklaşıp tekrar deneyin.')
  } else if (clipped / samples.length > 0.002) {
    warnings.push('Ses çok yüksek, hafif kırpılma var. Mikrofondan biraz uzaklaşın.')
  }
  if (snrDb != null && snrDb < SNR_MIN_DB) {
    warnings.push(`Ortam çok gürültülü (sinyal/gürültü ${Math.round(snrDb)} dB). Gürültü skoru yükselttiği için bu ölçüm skora katılmaz; daha sessiz bir yerde tekrar deneyin.`)
  } else if (snrDb != null && snrDb < SNR_WARN_DB) {
    warnings.push(`Ortamda gürültü var (sinyal/gürültü ${Math.round(snrDb)} dB). Bu düzeyde gürültü ses skorunu yaklaşık 6–14 puan yükseltebilir (beyaz gürültüyle ölçüldü); mümkünse daha sessiz bir yerde tekrar deneyin.`)
  }
  return { duration: samples.length / sr, peak, rms, clippedRatio: clipped / Math.max(1, samples.length), snrDb, warnings }
}


/** Kırpılmış örnek oranı bunu aşarsa ses ölçümü güvenilir sayılmaz (tur 5, bulgu 1) */
export const CLIP_MAX = 0.005
/** Bundan az ses döngüsü ölçüldüyse Jitter/Shimmer güvenilir değildir (≈ 0,8 sn @ 125 Hz) */
export const MIN_CYCLES = 100

/**
 * Ses ölçümünün skora katılıp katılmayacağı. Önceki sürümde kırpılma ve kısa kayıt yalnızca uyarı
 * veriyordu: kırpılmış seste tepeler ±1'de düzleştiği için Shimmer 0 ölçülüyor, yine de eğitim
 * aralığında kaldığı için sonuç "güvenilir" sayılıyordu (tur 5, bulgu 1).
 * @param {{ reliable: boolean }} evaluation  modelin aralık kontrolü
 * @param {{ snrDb?: number|null, clippedRatio?: number }} quality
 * @param {number} [cycles]  ölçülen ses döngüsü sayısı
 * @returns {{ reliable: boolean, reason?: 'noise' | 'clipping' | 'short' }}
 */
export function voiceReliability(evaluation, quality, cycles) {
  if (quality?.snrDb != null && quality.snrDb < SNR_MIN_DB) return { reliable: false, reason: 'noise' }
  if ((quality?.clippedRatio ?? 0) > CLIP_MAX) return { reliable: false, reason: 'clipping' }
  if (cycles != null && cycles < MIN_CYCLES) return { reliable: false, reason: 'short' }
  return { reliable: !!evaluation.reliable }
}
