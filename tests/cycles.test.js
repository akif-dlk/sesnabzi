import { describe, expect, it } from 'vitest'
import { extractFeatures } from '../src/lib/audio/features.js'
import { mulberry32 } from './helpers/rng.js'
import { SR, synthVowel } from './helpers/synth.js'
import { CLIP_MAX, MIN_CYCLES, qualityReport, voiceReliability } from '../src/lib/audio/quality.js'

/**
 * Kalibrasyon: bilinen jitter ve shimmer ile üretilmiş sentetik ünlü.
 * Glottal kapanma anları (GCI) bağımsız, gauss dağılımlı periyotlarla dizilir; darbe şekli sabit
 * uzunluktadır ve kapanması GCI'ya oturur. "Gerçek" değer, GCI aralıklarının ve darbe genliklerinin
 * yerel bozulmasıdır (Praat local jitter/shimmer tanımı). Ses yolu iki rezonatörle (700 ve 1200 Hz)
 * ünlüye benzetilir.
 *
 * Tur 4: eski pencere tabanlı ölçüm bu seslerde Jitter'ın ~%40-60'ını, Shimmer'ın ~%20'sini buluyordu.
 */
const synth = (f0, jitter, shimmer, seed) => synthVowel({ f0, jitter, shimmer, seed })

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
    const rnd = mulberry32(9)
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

describe('Kırpılma ve kısa kayıt (tur 5, bulgu 1)', () => {
  it('kırpılmış seste Shimmer çöker; kalite kapısı bunu güvenilir saymaz', () => {
    const temiz = synthVowel({ f0: 130, jitter: 0.008, shimmer: 0.08, seed: 3 })
    const kirpik = synthVowel({ f0: 130, jitter: 0.008, shimmer: 0.08, seed: 3, gain: 3 })
    const ft = extractFeatures(temiz.y, SR)
    const fk = extractFeatures(kirpik.y, SR)
    expect(fk.Shimmer).toBeLessThan(ft.Shimmer * 0.5) // ölçüm bozuluyor: kapı gerekli
    const q = qualityReport(kirpik.y, SR)
    expect(q.clippedRatio).toBeGreaterThan(CLIP_MAX)
    expect(voiceReliability({ reliable: true }, q, fk.extras.cycles).reason).toBe('clipping')
  })
  it('0,4 sn\'lik ses skor almaz (döngü sayısı yetersiz)', () => {
    const k = synthVowel({ f0: 150, jitter: 0.005, shimmer: 0.05, seconds: 0.4 })
    const f = extractFeatures(k.y, SR)
    expect(f.extras.cycles).toBeLessThan(MIN_CYCLES)
    expect(voiceReliability({ reliable: true }, qualityReport(k.y, SR), f.extras.cycles).reason).toBe('short')
  })
})

describe('Perde aralığı ve oktav (tur 5, bulgu 7)', () => {
  it.each([65, 100, 220, 400, 480])('%i Hz doğru ölçülür (eski 70–350 Hz aralığı 400 Hz\'i 200 Hz ölçüyordu)', (f0) => {
    const f = extractFeatures(synthVowel({ f0, jitter: 0.006, shimmer: 0.05, seed: 4 }).y, SR)
    expect(Math.abs(f.Fo_Hz / f0 - 1)).toBeLessThan(0.03)
    expect(f.extras.octaveJumpRatio).toBe(0)
  })
  it('güçlü dönüşümlü genlikte (diplofoni) perde izi oktav sıçraması olarak işaretlenir', () => {
    const f = extractFeatures(synthVowel({ f0: 220, jitter: 0.006, shimmer: 0.05, alt: 0.6, seed: 4 }).y, SR)
    expect(f.extras.octaveJumpRatio).toBeGreaterThan(0.1)
  })
})

describe('Gerçekçi formant bant genişlikleri (tur 5, bulgu 3)', () => {
  // Geniş formantlı sentetik ses ±%20 veriyordu; gerçek ünlülerde F1 bant genişliği 50–100 Hz.
  // Burada hata perdeye bağlı: harmoniklerden biri F1'e denk gelince (~160 Hz) ×1,4'e çıkıyor.
  // Sınırlar gevşek tutuldu; amaç belgelenen aralığın (×0,9–1,4) bozulmadığını izlemek.
  const real = [{ f: 700, bw: 80 }, { f: 1200, bw: 90 }, { f: 2600, bw: 120 }]
  it.each([100, 130, 160, 200, 250])('%i Hz: Jitter ve Shimmer gerçeğin ×0,75–1,6 aralığında', (f0) => {
    const s = synthVowel({ f0, jitter: 0.008, shimmer: 0.06, seed: 2, formants: real })
    const f = extractFeatures(s.y, SR)
    expect(f.Jitter / s.jitter).toBeGreaterThan(0.75)
    expect(f.Jitter / s.jitter).toBeLessThan(1.6)
    expect(f.Shimmer / s.shimmer).toBeGreaterThan(0.75)
    expect(f.Shimmer / s.shimmer).toBeLessThan(1.6)
  })
})
