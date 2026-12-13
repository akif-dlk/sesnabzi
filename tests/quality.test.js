import { describe, expect, it } from 'vitest'
import { mulberry32 } from './helpers/rng.js'
import { CLIP_MAX, MIN_CYCLES, SNR_MIN_DB, SNR_WARN_DB, estimateSnr, qualityReport, voiceReliability } from '../src/lib/audio/quality.js'

const SR = 16000
const rnd = mulberry32(3)
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd())

/** 2 sn yalnızca gürültü (geri sayım) + 3 sn sinüs ve aynı gürültü; sinüs RMS'i 0,2 */
function recording(snrDb) {
  const noiseRms = 0.2 / 10 ** (snrDb / 20)
  return Float64Array.from({ length: SR * 5 }, (_, i) => noiseRms * gauss() + (i >= SR * 2 ? 0.2 * Math.SQRT2 * Math.sin((2 * Math.PI * 150 * i) / SR) : 0))
}

describe('ortam gürültüsü ölçümü (tur 3 bulgu 7)', () => {
  it('geri sayım bölümünden SNR\'yi ±2 dB doğrulukla ölçer', () => {
    for (const snr of [15, 25, 35]) expect(estimateSnr(recording(snr), SR, { noiseUntil: 1.8 })).toBeCloseTo(snr, 0)
  })

  it('eşiklere göre uyarı verir', () => {
    expect(qualityReport(recording(35), SR, { noiseUntil: 1.8 }).warnings).toHaveLength(0)
    const warn = qualityReport(recording((SNR_WARN_DB + SNR_MIN_DB) / 2), SR, { noiseUntil: 1.8 })
    expect(warn.warnings.join(' ')).toMatch(/gürültü var/)
    expect(qualityReport(recording(SNR_MIN_DB - 5), SR, { noiseUntil: 1.8 }).warnings.join(' ')).toMatch(/skora katılmaz/)
  })

  it('sessiz bölüm yoksa gürültüyü ölçemez ve null döner (uyarı uydurmaz)', () => {
    const tone = Float64Array.from({ length: SR * 3 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 150 * i) / SR))
    expect(estimateSnr(tone, SR)).toBeNull()
  })
})

describe('voiceReliability (tur 5, bulgu 1)', () => {
  const ok = { reliable: true }
  it('temiz, uzun ve kırpılmamış ölçüm güvenilirdir', () => {
    expect(voiceReliability(ok, { snrDb: 40, clippedRatio: 0 }, 300)).toEqual({ reliable: true })
  })
  it('gürültü, kırpılma ve kısa kayıt ayrı nedenlerle reddedilir', () => {
    expect(voiceReliability(ok, { snrDb: SNR_MIN_DB - 1 }, 300).reason).toBe('noise')
    expect(voiceReliability(ok, { snrDb: 40, clippedRatio: CLIP_MAX * 2 }, 300).reason).toBe('clipping')
    expect(voiceReliability(ok, { snrDb: 40, clippedRatio: 0 }, MIN_CYCLES - 1).reason).toBe('short')
  })
  it('modelin aralık dışı kararı korunur', () => {
    expect(voiceReliability({ reliable: false }, { snrDb: 40 }, 300)).toEqual({ reliable: false })
  })
})
