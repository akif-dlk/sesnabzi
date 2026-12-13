import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mulberry32 } from './helpers/rng.js'
import { extractFeatures, featureValue } from '../src/lib/audio/features.js'
import { createPredictor } from '../src/lib/model.js'

const model = JSON.parse(readFileSync(new URL('../src/data/model.json', import.meta.url), 'utf8'))
const dataset = JSON.parse(readFileSync(new URL('../src/data/dataset.json', import.meta.url), 'utf8'))
const p = createPredictor(model)

/** public/samples altındaki 16 kHz mono PCM16 WAV dosyasını okur */
function readWav(file) {
  const b = readFileSync(new URL(`../public/samples/${file}`, import.meta.url))
  const n = (b.length - 44) / 2
  return Float64Array.from({ length: n }, (_, i) => b.readInt16LE(44 + 2 * i) / 32768)
}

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
  it('kazanca ve cinsiyete bağlı özellikleri (ses şiddeti, MFCC 0, Fo) kullanmaz', () => {
    expect(model.features).not.toContain('meanIntensity')
    expect(model.features).not.toContain('MFCC_0')
    expect(model.features).not.toContain('Fo_Hz')
    expect(model.features).toHaveLength(model.scaler.mean.length)
  })

  it('özellikleri adlarına göre okur', () => {
    const f = meanVoice('all')
    expect(featureValue(f, 'MFCC_3')).toBe(f.MFCC[3])
    expect(featureValue(f, 'HNR')).toBe(f.HNR)
    expect(p.vectorize(f)).toHaveLength(model.features.length)
  })

  // Uygulamadaki iki örnek kayıt: ikisi de eğitim aralığında (tur 3 bulgu 8: önceki sentetik sinyal aralık
  // dışındaydı ve test yalnızca "güvenilir olmayan bir girdide skor sabit" olduğunu gösteriyordu).
  // Bu test yalnızca DİJİTAL ölçeklemeyi sınar (tur 4, bulgu 11): oran tabanlı özelliklerde bu zaten
  // beklenir; asıl koruduğu şey, modelden mutlak seviyeye bağlı bir özelliğin (meanIntensity, MFCC_0)
  // geri girmemesidir. Mikrofondan gerçek uzaklaşma SNR'yi de düşürür; onun etkisi
  // `npm run verify`'daki gürültü tablosunda ve aşağıdaki testte.
  for (const file of ['ornek_saglikli_ses.wav', 'ornek_parkinson_ses.wav']) {
    it(`${file}: aralık içinde; dijital 12 dB kısma skoru değiştirmez (mutlak seviye modele girmiyor)`, () => {
      const sig = readWav(file)
      const a = p.evaluate(extractFeatures(sig, 16000))
      const b = p.evaluate(extractFeatures(sig.map((v) => v * 0.25), 16000))
      expect(a.reliable).toBe(true)
      expect(b.proba).toBeCloseTo(a.proba, 6)
    })
  }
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

  it('uzaklaşma = kısık ses + aynı oda gürültüsü: SNR düştükçe skor yükselir (gürültü kapısının gerekçesi)', () => {
    const sig = readWav('ornek_saglikli_ses.wav')
    const rnd = mulberry32(5)
    const noise = Float64Array.from(sig, () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd()))
    const rms = Math.sqrt(sig.reduce((a, v) => a + v * v, 0) / sig.length)
    const at = (gain, noiseRms) => p.evaluate(extractFeatures(sig.map((v, i) => gain * v + noiseRms * noise[i]), 16000)).proba
    const floor = rms / 10 ** (40 / 20) // yakında 40 dB SNR
    const near = at(1, floor)
    const far = at(0.25, floor) // 12 dB uzak: SNR 28 dB
    // Sayısal sınır (tur 5, bulgu 13): yalnızca yön değil büyüklük de izlenir. 28 dB'de skor belirgin artar
    // ama "Yüksek" banda sıçramaz (ölçülen: 9,5 → 16,9); gürültü uyarısındaki "~6–14 puan" ile tutarlı.
    expect(far - near).toBeGreaterThan(0.02)
    expect(far - near).toBeLessThan(0.25)
  })
})
