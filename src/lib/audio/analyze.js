/**
 * Ses analizini Web Worker'da çalıştırır. Worker desteklenmezse ana iş parçacığında çalışır.
 * @param {Float32Array} samples 16 kHz mono örnekler
 * @returns {Promise<{features, extras, vector, decision, proba, outOfRange, reliable}>}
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
    // Çağıranın dizisi bozulmasın diye kopya alınır; kopyanın belleği ise worker'a aktarılır (ikinci kopya yok)
    const copy = new Float32Array(samples)
    worker.postMessage({ samples: copy, sampleRate }, [copy.buffer])
  })
}

async function fallback(samples, sampleRate) {
  const [{ extractFeatures }, { predictor }] = await Promise.all([import('./features.js'), import('../predictor.js')])
  const f = extractFeatures(samples, sampleRate)
  return {
    features: { ...f, extras: undefined },
    extras: { contour: f.extras.contour, voicedFrames: f.extras.voicedFrames, duration: f.extras.duration, sampleRate },
    ...predictor.evaluate(f),
  }
}
