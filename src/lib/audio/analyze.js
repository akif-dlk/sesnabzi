/**
 * Ses analizini Web Worker'da çalıştırır. Worker desteklenmezse ana iş parçacığında çalışır.
 * @param {Float32Array} samples 16 kHz mono örnekler
 * @returns {Promise<{features, extras, vector, decision, proba, scaled}>}
 */
export function analyzeVoice(samples, sampleRate) {
  return new Promise((resolve, reject) => {
    let worker
    try {
      worker = new Worker(new URL('./analyze.worker.js', import.meta.url), { type: 'module' })
    } catch {
      return fallback(samples, sampleRate).then(resolve, reject)
    }
    const timer = setTimeout(() => {
      worker.terminate()
      reject(new Error('Analiz zaman aşımına uğradı.'))
    }, 30000)
    worker.onmessage = (e) => {
      clearTimeout(timer)
      worker.terminate()
      if (e.data.ok) resolve(e.data.result)
      else reject(new Error(e.data.error))
    }
    worker.onerror = (err) => {
      clearTimeout(timer)
      worker.terminate()
      reject(new Error(err.message || 'Analiz sırasında hata oluştu.'))
    }
    // Kopyalamak yerine sahipliği aktar (hızlı)
    const copy = new Float32Array(samples)
    worker.postMessage({ samples: copy, sampleRate }, [copy.buffer])
  })
}

async function fallback(samples, sampleRate) {
  const [{ extractFeatures, toVector }, { predictor }] = await Promise.all([import('./features.js'), import('../predictor.js')])
  const f = extractFeatures(samples, sampleRate)
  const vector = toVector(f)
  return {
    features: { ...f, extras: undefined },
    extras: { contour: f.extras.contour, voicedFrames: f.extras.voicedFrames, duration: f.extras.duration, sampleRate },
    vector,
    decision: predictor.decisionFunction(vector),
    proba: predictor.predictProba(vector),
    scaled: predictor.scale(vector),
  }
}
