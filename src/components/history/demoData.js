import { SURVEY_QUESTIONS } from '../../data/content'
import { combineScores, sessionParts, spiralScore, surveyScore, tappingScore } from '../../lib/scoring'

/**
 * Geçmiş panosunu tanıtmak için gerçekçi ÖRNEK oturumlar üretir.
 * Tüm kayıtlar `demo: true` ve "Örnek veri" notuyla işaretlenir; böylece tek tıkla silinebilir.
 * Değerler veri setindeki sağlıklı/Parkinson grup ortalamaları arasında, zamanla hafif iyileşen
 * bir seyir izleyecek şekilde seçilmiştir. Rastgelelik tohumludur: her yüklemede aynı veri oluşur.
 */

/** Basit tohumlu sözde rastgele sayı üreteci (mulberry32). */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MFCC_BASE = [14.94, 6.29, 1.27, 0.19, -1.42, -0.8, -1.18, 0.11, 0.4, 0.1, -0.68, -0.32, -0.11]

/** Ses testi sonucu: olasılığa bağlı olarak tutarlı akustik özellikler üretir. */
function demoVoice(p, rnd) {
  const n = (s) => (rnd() - 0.5) * 2 * s // ±s gürültü
  const Fo = 168 - p * 22 + n(4)
  const contour = Array.from({ length: 48 }, (_, i) => {
    const t = +(0.2 + i * 0.1).toFixed(2)
    return { t, f0: +(Fo + Math.sin(i / 3) * (1.5 + p * 4) + n(1.2)).toFixed(2), rms: +(0.07 + Math.sin(i / 9) * 0.012 + n(0.005)).toFixed(4) }
  })
  return {
    proba: p,
    decision: +Math.log(p / (1 - p)).toFixed(3),
    features: {
      Fo_Hz: +Fo.toFixed(3),
      Jitter: +(0.0011 + p * 0.0022 + n(0.00015)).toFixed(6),
      Shimmer: +(0.034 + p * 0.045 + n(0.004)).toFixed(5),
      HNR: +(24.5 - p * 9 + n(0.6)).toFixed(3),
      NHR: +(0.006 + p * 0.028 + n(0.002)).toFixed(6),
      meanIntensity: +(76.8 - p * 4 + n(0.5)).toFixed(3),
      MFCC: MFCC_BASE.map((m) => +(m + n(0.6)).toFixed(4)),
    },
    contour,
    sourceLabel: 'Örnek veri (mikrofon kaydı değil)',
    duration: +(4.6 + rnd() * 0.6).toFixed(2),
    voicedFrames: 380 + Math.round(rnd() * 60),
  }
}

/** Spiral çizim sonucu; `level` 0..1 arası bulgu belirginliği. */
function demoSpiral(level, rnd) {
  const metrics = {
    deviation: +(3 + level * 7 + rnd()).toFixed(2),
    tremor: +(0.5 + level * 1.4 + rnd() * 0.2).toFixed(3),
    speedCv: +(0.4 + level * 0.35 + rnd() * 0.05).toFixed(3),
    duration: +(9 + rnd() * 5).toFixed(1),
    points: 420 + Math.round(rnd() * 160),
    lifts: Math.round(rnd() * 2),
    turns: 3,
  }
  return { score: spiralScore(metrics), metrics, hand: 'sağ' }
}

/** Parmak vurma sonucu; `level` 0..1 arası bulgu belirginliği. */
function demoTapping(level, rnd) {
  const taps = Math.round(68 - level * 26 + rnd() * 4)
  const metrics = {
    taps,
    cv: +(0.13 + level * 0.18 + rnd() * 0.03).toFixed(3),
    meanInterval: Math.round(15000 / taps),
    decrement: +(0.95 - level * 0.18 - rnd() * 0.03).toFixed(3),
    errors: Math.round(level * 4 + rnd() * 1.5),
    duration: 15,
    rate: +(taps / 15).toFixed(2),
  }
  return { score: tappingScore(metrics), metrics, hand: 'sağ' }
}

/** Belirti anketi; `level` 0..1 arası olumlu yanıt eğilimi. */
function demoSurvey(level, rnd) {
  const answers = Object.fromEntries(SURVEY_QUESTIONS.map((q) => [q.id, rnd() < level ? (rnd() < 0.35 ? 2 : 1) : 0]))
  return { score: surveyScore(answers, SURVEY_QUESTIONS), answers }
}

// [kaç gün önce, tür, ses olasılığı, diğer testlerin bulgu düzeyi]
const PLAN = [
  [118, 'full', 0.54, 0.45],
  [104, 'voice', 0.49, 0],
  [90, 'spiral', 0, 0.42],
  [71, 'full', 0.44, 0.36],
  [55, 'tapping', 0, 0.3],
  [38, 'survey', 0, 0.28],
  [20, 'voice', 0.35, 0],
  [6, 'full', 0.31, 0.22],
]

/**
 * Örnek oturumları eskiden yeniye sıralı döndürür (addSession ile sırayla eklenince
 * listede en yeni en üstte kalır).
 * @param {Date} [now]
 * @returns {object[]}
 */
export function buildDemoSessions(now = new Date()) {
  const rnd = seeded(20261212)
  return PLAN.map(([daysAgo, kind, p, level], i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - daysAgo)
    d.setHours(9 + ((i * 5) % 11), (i * 17) % 60, 0, 0)
    const s = { createdAt: d.toISOString(), kind, demo: true, note: 'Örnek veri' }
    if (kind === 'full' || kind === 'voice') s.voice = demoVoice(p, rnd)
    if (kind === 'full' || kind === 'spiral') s.spiral = demoSpiral(level, rnd)
    if (kind === 'full' || kind === 'tapping') s.tapping = demoTapping(level, rnd)
    if (kind === 'full' || kind === 'survey') s.survey = demoSurvey(level, rnd)
    s.combined = combineScores(sessionParts(s))
    return s
  })
}
