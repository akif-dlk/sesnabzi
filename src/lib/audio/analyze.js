/**
 * Ses analizini Web Worker'da çalıştırır. Worker desteklenmezse ana iş parçacığında çalışır.
 * @param {Float32Array} samples 16 kHz mono örnekler
 * @param {number} sampleRate
 * @param {(stage: 'features'|'model') => void} [onStage] gerçek ilerleme: hangi aşamanın başladığı
 * @returns {Promise<{features, extras, vector, decision, proba, outOfRange, reliable}>}
 */
export function analyzeVoice(samples, sampleRate, onStage) {
  return new Promise((resolve, reject) => {
    let worker
    try {
      worker = new Worker(new URL('./analyze.worker.js', import.meta.url), { type: 'module' })
    } catch {
      return fallback(samples, sampleRate, onStage).then(resolve, reject)
    }
    const timer = setTimeout(() => {
      worker.terminate()
      reject(new Error('Analiz zaman aşımına uğradı.'))
    }, 30000)
    worker.onmessage = (e) => {
      if (e.data.stage) {
        onStage?.(e.data.stage)
        return
      }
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

async function fallback(samples, sampleRate, onStage) {
  const [{ extractFeatures }, { predictor }] = await Promise.all([import('./features.js'), import('../predictor.js')])
  onStage?.('features')
  const f = extractFeatures(samples, sampleRate)
  onStage?.('model')
  return {
    features: { ...f, extras: undefined },
    extras: { contour: f.extras.contour, voicedFrames: f.extras.voicedFrames, cycles: f.extras.cycles, octaveJumpRatio: f.extras.octaveJumpRatio, duration: f.extras.duration, sampleRate },
    ...predictor.evaluate(f),
  }
}
