import { gaussian } from './rng.js'

export const SR = 16000

/**
 * Bilinen jitter ve shimmer ile sentetik ünlü (testlerde kalibrasyon için).
 * Glottal kapanma anları (GCI) bağımsız, gauss dağılımlı periyotlarla dizilir; darbe şekli sabit
 * uzunluktadır ve kapanması GCI'ya oturur. "Gerçek" değer, GCI aralıklarının ve darbe genliklerinin
 * yerel bozulmasıdır (Praat local jitter/shimmer tanımı).
 *
 * Ses yolu: ilk rezonatör türevli (dudak yayılımı), ardından diğerleri. `bw` Hz cinsinden formant bant
 * genişliğidir; r = exp(−π·bw/SR). Varsayılan formantlar (700/1200 Hz; ~155/260 Hz bant genişliği)
 * geniştir. Gerçek ünlülerde F1 bant genişliği 50–100 Hz civarındadır (tur 5, bulgu 3).
 *
 * @param {{ f0: number, jitter: number, shimmer: number, seed?: number, seconds?: number,
 *           formants?: {f: number, bw: number}[], alt?: number, gain?: number }} o
 *   alt: ardışık döngülerde dönüşümlü genlik oranı (diplofoni); gain: tepe seviyesi (1'i aşarsa kırpılır)
 */
export function synthVowel({ f0, jitter, shimmer, seed = 7, seconds = 3, formants, alt = 0, gain = 0.5 }) {
  const gauss = gaussian(seed)
  const n = Math.round(SR * seconds)
  const x = new Float64Array(n)
  const T0 = SR / f0
  const L = Math.round(0.56 * T0)
  const gci = []
  const amp = []
  for (let c = L + 5; c < n - 5; c += Math.round(T0 * (1 + jitter * gauss()))) {
    gci.push(c)
    amp.push((1 + shimmer * gauss()) * (alt && gci.length % 2 ? 1 - alt : 1))
  }
  gci.forEach((g, j) => {
    for (let k = 0; k < L; k++) {
      const ph = k / L
      const v = ph < 0.71 ? 0.5 * (1 - Math.cos((Math.PI * ph) / 0.71)) : Math.cos((Math.PI * (ph - 0.71)) / 0.58)
      x[g - L + k] += amp[j] * v
    }
  })
  const fs = formants ?? [
    { f: 700, bw: (-Math.log(0.97) * SR) / Math.PI },
    { f: 1200, bw: (-Math.log(0.95) * SR) / Math.PI },
  ]
  let y = x
  fs.forEach(({ f, bw }, idx) => {
    const r = Math.exp((-Math.PI * bw) / SR)
    const a = 2 * r * Math.cos((2 * Math.PI * f) / SR)
    const out = new Float64Array(n)
    for (let i = 2; i < n; i++) out[i] = (idx === 0 ? y[i] - y[i - 1] : y[i]) + a * out[i - 1] - r * r * out[i - 2]
    y = out
  })
  let m = 0
  for (const v of y) m = Math.max(m, Math.abs(v))
  for (let i = 0; i < n; i++) y[i] = Math.max(-1, Math.min(1, (y[i] * gain) / m))
  const local = (a) => {
    let d = 0
    for (let i = 1; i < a.length; i++) d += Math.abs(a[i] - a[i - 1])
    return d / (a.length - 1) / (a.reduce((p, q) => p + q) / a.length)
  }
  return { y, jitter: local(gci.slice(1).map((g, i) => g - gci[i])), shimmer: local(amp) }
}
