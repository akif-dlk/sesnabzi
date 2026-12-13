import { describe, expect, it } from 'vitest'
import metrics from '../src/data/metrics.json'
import { MDC, changeKind, comparablePair } from '../src/lib/change'
import { FEATURE_VERSION } from '../src/lib/voiceVersion'

const voice = (proba, modelVersion, featureVersion = FEATURE_VERSION) => ({ proba, reliable: true, modelVersion, featureVersion })

describe('changeKind (tur 3 bulgu 4, tur 4 bulgu 4)', () => {
  it('eşik metrics.json\'daki tekrar ölçüm MDC95\'idir', () => {
    expect(MDC).toBe(metrics.retest.mdc95)
  })
  it('ses skorunda gürültü altındaki değişim renklendirilmez, üstündeki yönüyle renklendirilir', () => {
    expect(changeKind('voice', 3)).toBe('noise')
    expect(changeKind('voice', -(MDC - 0.5))).toBe('noise')
    expect(changeKind('voice', Math.ceil(MDC))).toBe('up')
    expect(changeKind('voice', -Math.ceil(MDC))).toBe('down')
  })
  it('birleşik skorun tekrar ölçüm gürültüsü bilinmediği için büyük farklar bile "unknown"', () => {
    expect(changeKind('combined', -60)).toBe('unknown')
    expect(changeKind('combined', 2)).toBe('unknown')
  })
  it('sezgisel testlerde tekrar ölçüm gürültüsü bilinmediği için "unknown"', () => {
    for (const k of ['survey', 'spiral', 'tapping']) expect(changeKind(k, 40)).toBe('unknown')
  })
})

describe('comparablePair (tur 3 bulgu 5)', () => {
  it('farklı model sürümleriyle hesaplanan ses skorları karşılaştırılmaz', () => {
    const now = { voice: voice(0.8, 'yeni'), survey: { score: 20 } }
    const prev = { voice: voice(0.1, 'eski'), survey: { score: 20 } }
    const r = comparablePair(now, prev, 'yeni')
    expect(r.now.voice).toBeNull()
    expect(r.prev.voice).toBeNull()
    expect(r.combinedNow).toBe(r.combinedPrev)
  })
  it('aynı sürümde ses skoru karşılaştırılır; yalnızca birinde olan test birleşik skora girmez', () => {
    const now = { voice: voice(0.5, 'v'), tapping: { score: 90 } }
    const prev = { voice: voice(0.2, 'v') }
    const r = comparablePair(now, prev, 'v')
    expect(r.now.voice).toBe(50)
    expect(r.prev.voice).toBe(20)
    expect(r.now.tapping).toBeNull()
    expect(r.combinedNow).toBe(50)
    expect(r.combinedPrev).toBe(20)
  })
  it('parmak vurma farklı girdi yöntemi ya da elle yapıldıysa karşılaştırılmaz (tur 4, bulgu 9)', () => {
    const tap = (score, input, hand) => ({ score, input, hand })
    const a = comparablePair({ tapping: tap(70, 'keyboard', 'sağ') }, { tapping: tap(20, 'touch', 'sağ') }, 'v')
    expect(a.now.tapping).toBeNull()
    const b = comparablePair({ tapping: tap(70, 'touch', 'sol') }, { tapping: tap(20, 'touch', 'sağ') }, 'v')
    expect(b.now.tapping).toBeNull()
    const c = comparablePair({ tapping: tap(70, 'touch', 'sağ') }, { tapping: tap(20, 'touch', 'sağ') }, 'v')
    expect(c.now.tapping).toBe(70)
  })
  it('model aynı ama ölçüm yöntemi farklıysa ses karşılaştırılmaz (tur 5, bulgu 2)', () => {
    const r = comparablePair({ voice: voice(0.9, 'v') }, { voice: voice(0.75, 'v', null) }, 'v')
    expect(r.now.voice).toBeNull()
    expect(r.prev.voice).toBeNull()
  })
})
