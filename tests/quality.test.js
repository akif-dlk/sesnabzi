import { describe, expect, it } from 'vitest'
import { SNR_MIN_DB, SNR_WARN_DB, estimateSnr, qualityReport } from '../src/lib/audio/recorder.js'

const SR = 16000
let seed = 3
const gauss = () => {
  const u = ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) || 1e-9
  const v = (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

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
