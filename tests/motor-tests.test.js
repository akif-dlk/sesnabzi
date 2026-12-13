import { describe, expect, it } from 'vitest'
import { SPIRAL_TEMPLATE, analyzeSpiral, computeSpiralMetrics, timeMovingAverage } from '../src/lib/spiral.js'
import { MIN_TAPS, computeTappingMetrics, tapIntervals } from '../src/lib/tapping.js'

/** Şablonla aynı Arşimet spirali; isteğe bağlı titreme (genlik normalize, frekans Hz). */
function spiral({ hz = 60, durationMs = 10000, tremorAmp = 0, tremorHz = 6, clockwise = false } = {}) {
  const { turns, maxRadius, center } = SPIRAL_TEMPLATE
  const thetaMax = turns * 2 * Math.PI
  const n = Math.round((durationMs / 1000) * hz)
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = (i * 1000) / hz
    const th = (t / durationMs) * thetaMax
    const r = (maxRadius * th) / thetaMax + tremorAmp * Math.sin((2 * Math.PI * tremorHz * t) / 1000)
    const a = clockwise ? -th : th
    pts.push({ x: center[0] + r * Math.cos(a), y: center[1] + r * Math.sin(a), t, s: 0 })
  }
  return pts
}

describe('spiral analizi', () => {
  it('kusursuz spiralde sapma ve titreme sıfıra yakındır', () => {
    const m = computeSpiralMetrics(spiral())
    expect(m.deviation).toBeLessThan(0.5)
    expect(m.tremor).toBeLessThan(0.1)
    expect(m.turns).toBeGreaterThan(2.8)
  })

  it('titreme eklenince titreme indeksi belirgin artar', () => {
    const duz = computeSpiralMetrics(spiral()).tremor
    const titrek = computeSpiralMetrics(spiral({ tremorAmp: 0.006 })).tremor
    expect(titrek).toBeGreaterThan(duz + 0.3)
  })

  it('titreme ölçümü cihazın örnekleme hızına bağlı değildir (60 Hz ↔ 240 Hz)', () => {
    const a = computeSpiralMetrics(spiral({ hz: 60, tremorAmp: 0.006 })).tremor
    const b = computeSpiralMetrics(spiral({ hz: 240, tremorAmp: 0.006 })).tremor
    expect(Math.abs(a - b) / a).toBeLessThan(0.15)
  })

  it('saat yönü fark etmez', () => {
    const a = computeSpiralMetrics(spiral({ tremorAmp: 0.004 }))
    const b = computeSpiralMetrics(spiral({ tremorAmp: 0.004, clockwise: true }))
    expect(b.deviation).toBeCloseTo(a.deviation, 1)
    expect(b.tremor).toBeCloseTo(a.tremor, 1)
  })

  it('çok az nokta çökmeye yol açmaz', () => {
    const r = analyzeSpiral([{ x: 0.5, y: 0.5, t: 0, s: 0 }])
    expect(r.score).toBe(0)
    expect(r.path).toHaveLength(1)
  })

  it('zamana dayalı hareketli ortalama sabit diziyi değiştirmez', () => {
    expect(timeMovingAverage([2, 2, 2, 2], [0, 10, 20, 30], 15)).toEqual([2, 2, 2, 2])
  })
})

describe('parmak vurma', () => {
  /** Düzenli, dönüşümlü vuruşlar */
  const alternating = (count, interval) => Array.from({ length: count }, (_, i) => ({ t: 200 + i * interval, side: i % 2 ? 'R' : 'L' }))

  it('düzenli vuruşta ritim değişkenliği ~0, sıra hatası 0', () => {
    // 74 vuruş × 200 ms ≈ 15 sn: testin tamamı dolu (12 sn'de durmak yavaşlama sayılır)
    const m = computeTappingMetrics(alternating(74, 200))
    expect(m.taps).toBe(74)
    expect(m.errors).toBe(0)
    expect(m.cv).toBeCloseTo(0, 5)
    expect(m.decrement).toBeCloseTo(1, 1)
  })

  it('aynı hedefe art arda vuruş sıra hatası sayılır ve geçerli vuruştan düşülür', () => {
    const taps = [
      { t: 100, side: 'L' },
      { t: 300, side: 'L' },
      { t: 500, side: 'R' },
    ]
    const m = computeTappingMetrics(taps)
    expect(m.errors).toBe(1)
    expect(m.taps).toBe(2)
  })

  it('giderek yavaşlayan vuruşta azalma oranı 1\'in altına düşer', () => {
    const taps = []
    let t = 100
    let iv = 150
    for (let i = 0; t < 15000; i++) {
      taps.push({ t, side: i % 2 ? 'R' : 'L' })
      iv *= 1.01
      t += iv
    }
    expect(computeTappingMetrics(taps).decrement).toBeLessThan(0.8)
  })

  it('geçersiz ve süre dışı vuruşları yok sayar', () => {
    const m = computeTappingMetrics([{ t: -5, side: 'L' }, { t: 99999, side: 'R' }, { t: 100, side: 'X' }, null])
    expect(m.taps).toBe(0)
  })

  it('aralıkları doğru hesaplar; boş test için alt sınır tanımlıdır', () => {
    expect(tapIntervals([{ t: 0 }, { t: 150 }, { t: 400 }])).toEqual([150, 250])
    expect(MIN_TAPS).toBeGreaterThan(0)
  })
})
