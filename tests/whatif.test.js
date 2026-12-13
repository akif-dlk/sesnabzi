import { describe, expect, it } from 'vitest'
import rows from '../src/data/dataset-rows.json'
import { createMfccCompleter } from '../src/components/model/modelUtils.js'

const KEYS = ['Jitter', 'Shimmer', 'HNR', 'NHR']
const BASIC = ['Fo_Hz', 'Jitter', 'Shimmer', 'HNR', 'NHR', 'meanIntensity']
const valuesOf = (i) => Object.fromEntries(KEYS.map((k) => [k, rows.basic[i][BASIC.indexOf(k)]]))

describe('"Ne olur?" MFCC tamamlayıcısı (tur 4, bulgu 8)', () => {
  it('veri setinde her kaydın kişi kimliği var; kişi başına en çok 3 kayıt', () => {
    expect(rows.group).toHaveLength(rows.basic.length)
    const say = new Map()
    for (const g of rows.group) say.set(g, (say.get(g) ?? 0) + 1)
    expect(Math.max(...say.values())).toBeLessThanOrEqual(3)
  })

  it('seçilen kaydın kişisinin hiçbir kaydı komşular arasında yer almaz (tüm kayıtlar)', () => {
    const complete = createMfccCompleter(rows, KEYS)
    let sizinti = 0
    for (let i = 0; i < rows.basic.length; i++) {
      const { neighbors } = complete(valuesOf(i), 5, i)
      if (neighbors.some((j) => rows.group[j] === rows.group[i])) sizinti++
    }
    expect(sizinti).toBe(0)
  })
})
