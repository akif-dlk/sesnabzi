import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { featureValue } from '../src/lib/audio/features.js'
import { createPredictor } from '../src/lib/model.js'

const model = JSON.parse(readFileSync(new URL('../src/data/model.json', import.meta.url), 'utf8'))
const dataset = JSON.parse(readFileSync(new URL('../src/data/dataset.json', import.meta.url), 'utf8'))
const p = createPredictor(model)

/** Veri setindeki bir grubun ortalamasıyla özellik nesnesi */
function meanVoice(group) {
  const st = dataset.stats
  return {
    Fo_Hz: st.Fo_Hz[group].mean,
    Jitter: st.Jitter[group].mean,
    Shimmer: st.Shimmer[group].mean,
    HNR: st.HNR[group].mean,
    NHR: st.NHR[group].mean,
    meanIntensity: st.meanIntensity[group].mean,
    MFCC: Array.from({ length: 13 }, (_, i) => st[`MFCC_${i}`][group].mean),
  }
}

describe('model girdisi', () => {
  it('kazanca bağlı özellikleri (ses şiddeti, MFCC 0) kullanmaz', () => {
    expect(model.features).not.toContain('meanIntensity')
    expect(model.features).not.toContain('MFCC_0')
    expect(model.features).toHaveLength(model.scaler.mean.length)
  })

  it('özellikleri adlarına göre okur', () => {
    const f = meanVoice('all')
    expect(featureValue(f, 'MFCC_3')).toBe(f.MFCC[3])
    expect(featureValue(f, 'HNR')).toBe(f.HNR)
    expect(p.vectorize(f)).toHaveLength(model.features.length)
  })

  it('ses şiddeti değişse de skor değişmez', () => {
    const f = meanVoice('healthy')
    const a = p.evaluate(f).proba
    const b = p.evaluate({ ...f, meanIntensity: 50, MFCC: [9, ...f.MFCC.slice(1)] }).proba
    expect(b).toBe(a)
  })
})

describe('olasılık', () => {
  it('Parkinson grup ortalaması, sağlıklı grup ortalamasından daha yüksek skor alır', () => {
    expect(p.evaluate(meanVoice('parkinson')).proba).toBeGreaterThan(p.evaluate(meanVoice('healthy')).proba)
  })

  it('önsel düzeltme ham olasılığı düşürür (veri setinde Parkinson çoğunlukta)', () => {
    const x = p.vectorize(meanVoice('all'))
    expect(model.svm.priorLogOdds).toBeGreaterThan(0)
    expect(p.riskProba(x)).toBeLessThan(p.predictProba(x))
  })

  it('olasılık her zaman 0..1 aralığındadır', () => {
    for (const g of ['healthy', 'parkinson', 'all']) {
      const { proba, rawProba } = p.evaluate(meanVoice(g))
      for (const v of [proba, rawProba]) {
        expect(v).toBeGreaterThan(0)
        expect(v).toBeLessThan(1)
      }
    }
  })
})

describe('eğitim aralığı kontrolü', () => {
  it('grup ortalamaları aralık içindedir', () => {
    expect(p.evaluate(meanVoice('healthy')).reliable).toBe(true)
  })

  it('aşırı değer güvenilir değil olarak işaretlenir', () => {
    const r = p.evaluate({ ...meanVoice('healthy'), NHR: 5 })
    expect(r.reliable).toBe(false)
    expect(r.outOfRange.map((o) => o.feature)).toContain('NHR')
  })

  it('sayı olmayan ölçüm de aralık dışı sayılır', () => {
    expect(p.evaluate({ ...meanVoice('healthy'), Jitter: Number.NaN }).reliable).toBe(false)
  })
})
