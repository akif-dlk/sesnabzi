/**
 * Ses analizi Web Worker'ı: ağır hesaplamalar (otokorelasyon, FFT, SVM) ana iş parçacığını
 * kilitlemeden burada yapılır; arayüz animasyonları akıcı kalır.
 */
import modelJson from '../../data/model.json'
import { createPredictor } from '../model.js'
import { extractFeatures } from './features.js'

const predictor = createPredictor(modelJson)

self.onmessage = (e) => {
  const { samples, sampleRate } = e.data
  try {
    self.postMessage({ stage: 'features' })
    const features = extractFeatures(samples, sampleRate)
    self.postMessage({ stage: 'model' })
    const evaluation = predictor.evaluate(features)
    const result = {
      features: { ...features, extras: undefined },
      extras: {
        // Grafikler için seyreltilmiş perde eğrisi ve MFCC özeti
        contour: thin(features.extras.contour, 240).map((c) => ({ t: +c.t.toFixed(3), f0: +c.f0.toFixed(2), rms: +c.rms.toFixed(5), voicing: +c.voicing.toFixed(3) })),
        voicedFrames: features.extras.voicedFrames,
        cycles: features.extras.cycles,
        octaveJumpRatio: features.extras.octaveJumpRatio,
        duration: features.extras.duration,
        sampleRate,
      },
      ...evaluation,
    }
    self.postMessage({ ok: true, result })
  } catch (err) {
    self.postMessage({ ok: false, error: err.message || String(err) })
  }
}

function thin(arr, max) {
  if (arr.length <= max) return arr
  const step = arr.length / max
  return Array.from({ length: max }, (_, i) => arr[Math.floor(i * step)])
}
