import { describe, expect, it } from 'vitest'
import dataset from '../src/data/dataset.json'
import { featureZone } from '../src/lib/featureZone'

describe('featureZone (ses sonucu rozeti)', () => {
  it('iki ortalamanın da sağlıklı tarafındaki çok düşük Jitter "sağlıklı" sayılır (tur 3 bulgu 1)', () => {
    // Uygulamanın "Temiz ses" örneğinin Jitter değeri; eski std-ölçekli kural bunu "Parkinson'a yakın" diyordu
    expect(featureZone(dataset.stats.Jitter, 0.00027)).toBe('healthy')
  })

  it('Parkinson ortalamasını aşan değer "parkinson", aradaki "between" olur', () => {
    const s = dataset.stats.Shimmer
    expect(featureZone(s, s.parkinson.mean * 1.5)).toBe('parkinson')
    expect(featureZone(s, (s.healthy.mean + s.parkinson.mean) / 2)).toBe('between')
  })

  it('Parkinson\'da azalan özelliklerde (HNR) yön tersine döner', () => {
    const s = dataset.stats.HNR
    expect(s.parkinson.mean).toBeLessThan(s.healthy.mean)
    expect(featureZone(s, s.healthy.mean + 5)).toBe('healthy')
    expect(featureZone(s, s.parkinson.mean - 5)).toBe('parkinson')
  })
})
