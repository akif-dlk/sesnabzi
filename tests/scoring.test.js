import { describe, expect, it } from 'vitest'
import { SURVEY_QUESTIONS } from '../src/data/content.js'
import { WEIGHTS, combineScores, levelOf, ramp, sessionParts, spiralScore, surveyScore, tappingScore } from '../src/lib/scoring.js'

describe('ramp ve seviye', () => {
  it('aralığı 0..1 arasına taşır ve kırpar', () => {
    expect(ramp(5, 0, 10)).toBe(0.5)
    expect(ramp(-3, 0, 10)).toBe(0)
    expect(ramp(99, 0, 10)).toBe(1)
    // Ters yönlü aralık (azaldıkça artan): 70 vuruş → 0, 30 vuruş → 1
    expect(ramp(50, 70, 30)).toBe(0.5)
  })

  it('35 ve 60 eşiklerini doğru uygular', () => {
    expect(levelOf(0).key).toBe('low')
    expect(levelOf(34).key).toBe('low')
    expect(levelOf(35).key).toBe('mid')
    expect(levelOf(59).key).toBe('mid')
    expect(levelOf(60).key).toBe('high')
    expect(levelOf(100).key).toBe('high')
  })
})

describe('test skorları', () => {
  it('kusursuz spiral 0, çok bozuk spiral 100 alır', () => {
    expect(spiralScore({ deviation: 0, tremor: 0, speedCv: 0 })).toBe(0)
    expect(spiralScore({ deviation: 50, tremor: 10, speedCv: 3 })).toBe(100)
  })

  it('hızlı ve düzenli vuruş düşük, yavaş ve düzensiz vuruş yüksek skor alır', () => {
    const iyi = tappingScore({ taps: 90, cv: 0.05, decrement: 1, errors: 0 })
    const kotu = tappingScore({ taps: 25, cv: 0.6, decrement: 0.5, errors: 10 })
    expect(iyi).toBe(0)
    expect(kotu).toBe(100)
  })
  it('klavye girişinde vuruş sayısı skora katılmaz (tur 4, bulgu 9)', () => {
    const m = { taps: 20, cv: 0.1, decrement: 1, errors: 0 }
    expect(tappingScore(m, 'touch')).toBeGreaterThan(30) // az vuruş dokunmatikte skoru yükseltir
    expect(tappingScore(m, 'keyboard')).toBe(0) // klavyede yalnızca ritim/yorulma/hata
    expect(tappingScore({ ...m, taps: 90 }, 'keyboard')).toBe(tappingScore(m, 'keyboard'))
  })

  it('anket: hepsi "hayır" 0, hepsi "sık" 100', () => {
    const none = Object.fromEntries(SURVEY_QUESTIONS.map((q) => [q.id, 0]))
    const all = Object.fromEntries(SURVEY_QUESTIONS.map((q) => [q.id, 2]))
    expect(surveyScore(none, SURVEY_QUESTIONS)).toBe(0)
    expect(surveyScore(all, SURVEY_QUESTIONS)).toBe(100)
    expect(surveyScore({}, SURVEY_QUESTIONS)).toBe(0)
  })
})

describe('birleşik skor', () => {
  it('hiç test yoksa null döner', () => {
    expect(combineScores({ voice: null, survey: null, spiral: null, tapping: null })).toBeNull()
  })

  it('tek test varsa skor o testin skorudur ve ağırlığı %100 olur', () => {
    const c = combineScores({ voice: null, survey: 40, spiral: null, tapping: null })
    expect(c.score).toBe(40)
    expect(c.contributions).toEqual([{ key: 'survey', score: 40, weight: 1 }])
  })

  it('eksik testlerin ağırlığı kalanlara orantılı dağıtılır', () => {
    const c = combineScores({ voice: 100, survey: 0, spiral: null, tapping: null })
    const w = WEIGHTS.voice / (WEIGHTS.voice + WEIGHTS.survey)
    expect(c.score).toBe(Math.round(100 * w))
    expect(c.coverage).toBe(Math.round((WEIGHTS.voice + WEIGHTS.survey) * 100))
  })

  it('güvenilir olmayan ses ölçümü skora katılmaz', () => {
    const voice = { proba: 0.9, reliable: false, features: {} }
    expect(sessionParts({ voice }).voice).toBeNull()
    expect(sessionParts({ voice: { ...voice, reliable: true } }).voice).toBe(90)
    // Eski kayıtlarda reliable alanı yok: güvenilir sayılır
    expect(sessionParts({ voice: { proba: 0.25 } }).voice).toBe(25)
  })
})
