import { SURVEY_QUESTIONS } from '../../data/content.js'
import { combineScores, sessionParts, surveyScore, tappingScore } from '../../lib/scoring.js'
import { SPIRAL_TEMPLATE, analyzeSpiral } from '../../lib/spiral.js'
import { computeTappingMetrics, tapIntervals } from '../../lib/tapping.js'
import { FEATURE_VERSION } from '../../lib/audio/features.js'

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

// Veri setindeki sağlıklı ve Parkinson grup ortalamaları (src/data/dataset.json'dan)
const H = { Fo_Hz: 194.6, Jitter: 0.001405, Shimmer: 0.05557, HNR: 20.87, NHR: 0.03317, meanIntensity: 77.07 }
const P = { Fo_Hz: 162.3, Jitter: 0.002638, Shimmer: 0.07157, HNR: 18.17, NHR: 0.05732, meanIntensity: 72.93 }
const MFCC_H = [15.68, 6.43, 0.13, -0.43, -1.64, -1.13, -1.03, -0.08, 0.29, -0.04, -0.64, -0.38, -0.14]
const MFCC_P = [14.69, 6.25, 1.65, 0.41, -1.35, -0.69, -1.24, 0.17, 0.44, 0.15, -0.7, -0.3, -0.1]

/**
 * Ses testi sonucu: `p` (0..1) sağlıklı ortalamadan Parkinson ortalamasına doğru konumdur.
 * Özellikler iki grup ortalaması arasında ara değerlenir; olasılık sonradan gerçek modelle hesaplanır.
 */
function demoVoice(p, rnd) {
  const n = (s) => (rnd() - 0.5) * 2 * s // ±s gürültü
  const mix = (k) => H[k] + (P[k] - H[k]) * p
  const Fo = mix('Fo_Hz') + n(4)
  const contour = Array.from({ length: 48 }, (_, i) => {
    const t = +(0.2 + i * 0.1).toFixed(2)
    return { t, f0: +(Fo + Math.sin(i / 3) * (1.5 + p * 4) + n(1.2)).toFixed(2), rms: +(0.07 + Math.sin(i / 9) * 0.012 + n(0.005)).toFixed(4) }
  })
  return {
    proba: p,
    decision: +Math.log(p / (1 - p)).toFixed(3),
    features: {
      Fo_Hz: +Fo.toFixed(3),
      Jitter: +(mix('Jitter') + n(0.00012)).toFixed(6),
      Shimmer: +(mix('Shimmer') + n(0.003)).toFixed(5),
      HNR: +(mix('HNR') + n(0.4)).toFixed(3),
      NHR: +(mix('NHR') + n(0.002)).toFixed(6),
      meanIntensity: +(mix('meanIntensity') + n(0.5)).toFixed(3),
      MFCC: MFCC_H.map((h, i) => +(h + (MFCC_P[i] - h) * p + n(0.12)).toFixed(4)),
    },
    contour,
    sourceLabel: 'Örnek veri (mikrofon kaydı değil)',
    duration: +(4.6 + rnd() * 0.6).toFixed(2),
    voicedFrames: 380 + Math.round(rnd() * 60),
  }
}

/**
 * Spiral çizim sonucu; `level` 0..1 arası bulgu belirginliği.
 * Sentetik bir çizim (titreme + gürültü + hız dalgalanması) üretilir ve uygulamanın gerçek
 * analiz fonksiyonundan (analyzeSpiral) geçirilir; böylece metrikler, grafik ve tekrar tutarlıdır.
 */
function demoSpiral(level, rnd) {
  const { turns, maxRadius, center } = SPIRAL_TEMPLATE
  const thetaMax = turns * Math.PI * 2
  const b = maxRadius / thetaMax
  const n = 600
  const duration = 9000 + rnd() * 5000
  const tremorAmp = maxRadius * (0.004 + level * 0.03)
  const tremorHz = 5 + rnd()
  const lifts = Math.round(rnd() * 2 * level)
  const points = []
  let t = 0
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * thetaMax
    // Hız dalgalanması: zaman adımı rastgele uzar/kısalır
    t += (duration / n) * (1 + (rnd() - 0.5) * (0.3 + level))
    const r = b * th + Math.sin((t / 1000) * 2 * Math.PI * tremorHz) * tremorAmp + (rnd() - 0.5) * maxRadius * 0.01 * (1 + level * 2)
    const s = lifts ? Math.floor((i / (n + 1)) * (lifts + 1)) : 0
    points.push({ x: center[0] + r * Math.cos(th), y: center[1] + r * Math.sin(th), t, s })
  }
  return { ...analyzeSpiral(points), hand: 'sağ' }
}

/**
 * Parmak vurma sonucu; `level` 0..1 arası bulgu belirginliği.
 * Sentetik vuruş dizisi uygulamanın gerçek ölçüm fonksiyonundan geçirilir.
 */
function demoTapping(level, rnd) {
  const taps = []
  let t = 300
  let side = 'L'
  let interval = 190 + level * 120
  while (t < 15000) {
    taps.push({ t, side })
    // Bazen aynı hedefe art arda vuruş (sıra hatası)
    if (rnd() > level * 0.08) side = side === 'L' ? 'R' : 'L'
    interval *= 1 + level * 0.0035 // yorulma: aralık giderek uzar
    t += interval * (1 + (rnd() - 0.5) * (0.2 + level * 0.6))
  }
  const metrics = computeTappingMetrics(taps, 15000)
  return { score: tappingScore(metrics), metrics, intervals: tapIntervals(taps).map(Math.round).slice(0, 300), hand: 'sağ' }
}

/** Belirti anketi; `level` 0..1 arası olumlu yanıt eğilimi. */
function demoSurvey(level, rnd) {
  const answers = Object.fromEntries(SURVEY_QUESTIONS.map((q) => [q.id, rnd() < level ? (rnd() < 0.35 ? 2 : 1) : 0]))
  return { score: surveyScore(answers, SURVEY_QUESTIONS), answers }
}

// [kaç gün önce, tür, ses özelliklerinin Parkinson ortalamasına yakınlığı (0..1), diğer testlerin bulgu düzeyi]
const PLAN = [
  [118, 'full', 0.62, 0.45],
  [104, 'voice', 0.55, 0],
  [90, 'spiral', 0, 0.42],
  [71, 'full', 0.45, 0.36],
  [55, 'tapping', 0, 0.3],
  [38, 'survey', 0, 0.28],
  [20, 'voice', 0.3, 0],
  [6, 'full', 0.2, 0.22],
]

/**
 * Örnek oturumları eskiden yeniye sıralı döndürür (addSession ile sırayla eklenince
 * listede en yeni en üstte kalır).
 * Ses oturumlarının olasılığı, verilirse uygulamanın gerçek modeliyle (`predictor.evaluate`) hesaplanır;
 * böylece örnek raporda gösterilen ölçümler ile risk değeri birbiriyle tutarlıdır.
 * @param {Date} [now]
 * @param {{ evaluate: Function }} [predictor]
 * @returns {object[]}
 */
export function buildDemoSessions(now = new Date(), predictor = null) {
  const rnd = seeded(20261212)
  return PLAN.map(([daysAgo, kind, p, level], i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - daysAgo)
    d.setHours(9 + ((i * 5) % 11), (i * 17) % 60, 0, 0)
    const s = { createdAt: d.toISOString(), kind, demo: true, note: 'Örnek veri' }
    if (kind === 'full' || kind === 'voice') {
      s.voice = demoVoice(p, rnd)
      if (predictor) {
        const { decision, proba, reliable, outOfRange } = predictor.evaluate(s.voice.features)
        Object.assign(s.voice, { decision, proba, reliable, outOfRange, modelVersion: predictor.info.version, featureVersion: FEATURE_VERSION })
      }
    }
    if (kind === 'full' || kind === 'spiral') s.spiral = demoSpiral(level, rnd)
    if (kind === 'full' || kind === 'tapping') s.tapping = demoTapping(level, rnd)
    if (kind === 'full' || kind === 'survey') s.survey = demoSurvey(level, rnd)
    s.combined = combineScores(sessionParts(s))
    return s
  })
}
