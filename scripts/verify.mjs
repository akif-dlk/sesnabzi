/**
 * Doğrulama betiği: JavaScript ses analizi ve SVM çıkarımının Python (scikit-learn)
 * sonuçlarıyla aynı olduğunu kontrol eder.
 *
 * Önce:  python scripts/train_model.py
 * Sonra: npm run verify
 */
import { readFileSync } from 'node:fs'
import { extractFeatures } from '../src/lib/audio/features.js'
import { createPredictor } from '../src/lib/model.js'

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
const model = createPredictor(read('../src/data/model.json'))
const ref = read('./out/test_vectors.json')

/** Basit PCM16 WAV okuyucu */
function readWav(path) {
  const buf = readFileSync(new URL(path, import.meta.url))
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  let off = 12
  let sr = 0
  let ch = 1
  let bits = 16
  while (off < buf.length) {
    const id = buf.toString('ascii', off, off + 4)
    const size = view.getUint32(off + 4, true)
    if (id === 'fmt ') {
      ch = view.getUint16(off + 10, true)
      sr = view.getUint32(off + 12, true)
      bits = view.getUint16(off + 22, true)
    } else if (id === 'data') {
      if (bits !== 16) throw new Error('Yalnızca 16-bit PCM destekleniyor')
      const n = size / 2 / ch
      const out = new Float64Array(n)
      for (let i = 0; i < n; i++) {
        let s = 0
        for (let c = 0; c < ch; c++) s += view.getInt16(off + 8 + (i * ch + c) * 2, true)
        out[i] = s / ch / 32768
      }
      return { sr, data: out }
    }
    off += 8 + size + (size % 2)
  }
  throw new Error('data bölümü bulunamadı')
}

let hata = 0
const kontrol = (ad, js, py, tol) => {
  const fark = Math.abs(js - py)
  const ok = fark <= tol * Math.max(1, Math.abs(py))
  if (!ok) hata++
  console.log(`${ok ? '✔' : '✘'} ${ad.padEnd(28)} JS=${js.toPrecision(7).padStart(12)}  PY=${py.toPrecision(7).padStart(12)}`)
}

console.log('\n— SVM çıkarımı (test seti) —')
let maxP = 0
let maxD = 0
let uyusmayan = 0
for (const t of ref.model) {
  maxD = Math.max(maxD, Math.abs(model.decisionFunction(t.x) - t.decision))
  maxP = Math.max(maxP, Math.abs(model.predictProba(t.x) - t.proba))
  if (model.predict(t.x) !== t.pred) uyusmayan++
}
console.log(`${ref.model.length} örnek | maks. karar farkı=${maxD.toExponential(2)} | maks. olasılık farkı=${maxP.toExponential(2)} | sınıf uyuşmazlığı=${uyusmayan}`)
// libsvm iki sınıflı olasılığı yinelemeli eşleştirme (pairwise coupling) ile ~0.005/k
// toleransla hesaplar; JS ise kapalı Platt formülünü kullanır. Bu yüzden 5e-3 tolerans.
if (maxP > 5e-3 || uyusmayan > 0) hata++

for (const a of ref.audio) {
  console.log(`\n— Ses analizi: ${a.file} —`)
  const { sr, data } = readWav(`../public/samples/${a.file}`)
  const f = extractFeatures(data, sr)
  for (const k of ['Fo_Hz', 'Jitter', 'Shimmer', 'HNR', 'NHR', 'meanIntensity']) kontrol(k, f[k], a.features[k], 1e-6)
  f.MFCC.forEach((v, i) => kontrol(`MFCC_${i}`, v, a.features.MFCC[i], 1e-6))
  kontrol('Parkinson olasılığı', model.predictProba(model.vectorize(f)), a.proba, 5e-3)
  const disarida = model.outOfRange(model.vectorize(f))
  // Kazanç bağımsızlığı: aynı ses 12 dB kısıldığında (mikrofondan uzaklaşma) olasılık değişmemeli
  const kisik = model.predictProba(model.vectorize(extractFeatures(data.map((v) => v * 0.25), sr)))
  kontrol('Olasılık, ses −12 dB kısıldığında', kisik, model.predictProba(model.vectorize(f)), 1e-6)
  console.log(`ℹ Uygulamada gösterilen (önsel düzeltilmiş) skor: %${(model.riskProba(model.vectorize(f)) * 100).toFixed(1)}`)
  console.log(disarida.length ? `ℹ Eğitim aralığı dışında: ${disarida.map((d) => d.feature).join(', ')} → uygulamada "güvenilir değil" gösterilir` : 'ℹ Tüm özellikler eğitim aralığında')
}

console.log(hata ? `\n${hata} kontrol başarısız.` : '\nTüm kontroller başarılı: JS ve Python sonuçları aynı.')
process.exit(hata ? 1 : 0)
