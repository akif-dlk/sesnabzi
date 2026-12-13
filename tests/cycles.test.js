import { describe, expect, it } from 'vitest'
import { extractFeatures } from '../src/lib/audio/features.js'

/**
 * Kalibrasyon: bilinen jitter ve shimmer ile üretilmiş sentetik ünlü.
 * Glottal kapanma anları (GCI) bağımsız, gauss dağılımlı periyotlarla dizilir; darbe şekli sabit
 * uzunluktadır ve kapanması GCI'ya oturur. "Gerçek" değer, GCI aralıklarının ve darbe genliklerinin
 * yerel bozulmasıdır (Praat local jitter/shimmer tanımı). Ses yolu iki rezonatörle (700 ve 1200 Hz)
 * ünlüye benzetilir.
 *
 * Tur 4: eski pencere tabanlı ölçüm bu seslerde Jitter'ın ~%40-60'ını, Shimmer'ın ~%20'sini buluyordu.
 */
const SR = 16000

function synth(f0, sigma, ash, seed0) {
  const rnd = (() => { let a = seed0 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd())
  const n = SR * 3
  const x = new Float64Array(n)
  const T0 = SR / f0
  const L = Math.round(0.56 * T0)
  const gci = []
  const amp = []
  for (let c = L + 5; c < n - 5; c += Math.round(T0 * (1 + sigma * gauss()))) {
    gci.push(c)
    amp.push(1 + ash * gauss())
  }
  gci.forEach((g, j) => {
    for (let k = 0; k < L; k++) {
      const ph = k / L
      const v = ph < 0.71 ? 0.5 * (1 - Math.cos((Math.PI * ph) / 0.71)) : Math.cos((Math.PI * (ph - 0.71)) / 0.58)
      x[g - L + k] += amp[j] * v
    }
  })
  const res = (inp, f, r, diff) => {
    const out = new Float64Array(n)
    const a = 2 * r * Math.cos((2 * Math.PI * f) / SR)
    for (let i = 2; i < n; i++) out[i] = (diff ? inp[i] - inp[i - 1] : inp[i]) + a * out[i - 1] - r * r * out[i - 2]
    return out
  }
  const y = res(res(x, 700, 0.97, true), 1200, 0.95, false)
  let m = 0
  for (const v of y) m = Math.max(m, Math.abs(v))
  for (let i = 0; i < n; i++) y[i] *= 0.5 / m
  const local = (a) => {
    let d = 0
    for (let i = 1; i < a.length; i++) d += Math.abs(a[i] - a[i - 1])
    return d / (a.length - 1) / (a.reduce((p, q) => p + q) / a.length)
  }
  return { y, jitter: local(gci.slice(1).map((g, i) => g - gci[i])), shimmer: local(amp) }
}

describe('Jitter ve Shimmer kalibrasyonu (döngü bazlı ölçüm)', () => {
  const cases = []
  for (const f0 of [110, 210]) for (const [s, a] of [[0.005, 0.05], [0.01, 0.08], [0.02, 0.15]]) cases.push([f0, s, a])

  it.each(cases)('f0=%i Hz, jitter σ=%f, shimmer σ=%f: ölçüm gerçeğin ±%20\'si içinde', (f0, s, a) => {
    const { y, jitter, shimmer } = synth(f0, s, a, 7 + f0)
    const f = extractFeatures(y, SR)
    expect(f.Jitter / jitter).toBeGreaterThan(0.8)
    expect(f.Jitter / jitter).toBeLessThan(1.2)
    expect(f.Shimmer / shimmer).toBeGreaterThan(0.8)
    expect(f.Shimmer / shimmer).toBeLessThan(1.2)
  })

  it('ölçüm sıralamayı korur: daha düzensiz ses daha yüksek Jitter ve Shimmer verir', () => {
    const az = extractFeatures(synth(150, 0.004, 0.03, 11).y, SR)
    const cok = extractFeatures(synth(150, 0.015, 0.12, 11).y, SR)
    expect(cok.Jitter).toBeGreaterThan(az.Jitter * 2)
    expect(cok.Shimmer).toBeGreaterThan(az.Shimmer * 2)
  })
})

describe('Sesli/sessiz kapısı', () => {
  it('başta ve sonda yalnızca gürültü olan bölümler perde ve HNR ölçümüne girmez', () => {
    const { y } = synth(150, 0.005, 0.05, 5)
    const rnd = (() => { let a = 9 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
    const pad = SR
    const z = new Float64Array(y.length + 2 * pad)
    // Gürültü, enerji eşiğini (tepenin %3'ü) aşacak kadar güçlü: eski kod bunu "sesli" sayıyordu
    for (let i = 0; i < z.length; i++) z[i] = (i >= pad && i < pad + y.length ? y[i - pad] : 0) + 0.08 * (rnd() - 0.5)
    const temiz = extractFeatures(y, SR)
    const gurultulu = extractFeatures(z, SR)
    expect(gurultulu.extras.voicedFrames).toBeLessThan(temiz.extras.voicedFrames * 1.1)
    expect(Math.abs(gurultulu.Fo_Hz - temiz.Fo_Hz)).toBeLessThan(3)
    expect(gurultulu.Jitter).toBeLessThan(temiz.Jitter * 2)
  })
})
