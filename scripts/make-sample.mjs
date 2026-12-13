/**
 * "Örnek: Titrek ses" demosunu sentezler (değerlendirme turu 3, bulgu 11).
 *
 * Önceki örnek o kadar gürültülüydü ki (HNR −1,3 dB, NHR 1,35) modelin eğitim aralığının dışında kalıyor ve
 * uygulamada her zaman "güvenilir değil" çıkıyordu: mikrofonsuz deneyen biri modelin titrek bir seste ne
 * yaptığını hiç göremiyordu. Bu betik, ölçülen özellikleri eğitim aralığında kalan, Parkinson ile ilişkili
 * yönde (yüksek jitter/shimmer, düşük HNR, 5 Hz titreme) bir sesli harf sentezler.
 *
 * Bu bir hasta kaydı DEĞİLDİR; yalnızca arayüzü denemek için yapay bir sinyaldir.
 *
 * Çalıştırma: node scripts/make-sample.mjs           (yalnızca ölçülen özellikleri yazdırır)
 *            node scripts/make-sample.mjs --write   (public/samples/ornek_parkinson_ses.wav dosyasını yazar)
 */
import { writeFileSync } from 'node:fs'
import { extractFeatures } from '../src/lib/audio/features.js'
import { createPredictor } from '../src/lib/model.js'
import modelJson from '../src/data/model.json' with { type: 'json' }

const SR = 16000
const DUR = 3
const P = { f0: 125, jitter: 0.01, shimmer: 0.09, tremorHz: 5, tremorDepth: 0.03, noise: 0.035, seed: 7 }

// mulberry32: JS'de `seed * 1103515245` 2^53'ü aştığı için eski LCG hassasiyet kaybediyor ve ~10 bin örnekte tekrarlıyordu (tur 4)
const rnd = (() => { let a = P.seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd())

/** Döngü döngü glottal darbe dizisi: her periyodun uzunluğu (jitter) ve genliği (shimmer) rastgele oynar. */
function source() {
  const n = SR * DUR
  const out = new Float64Array(n)
  let t = 0
  while (t < n) {
    const tremor = 1 + P.tremorDepth * Math.sin((2 * Math.PI * P.tremorHz * t) / SR)
    const period = (SR / (P.f0 * tremor)) * (1 + P.jitter * gauss())
    const amp = (1 + P.shimmer * gauss()) * (0.85 + 0.15 * tremor)
    const len = Math.round(period)
    // Rosenberg darbesi: %40 açılma, %16 kapanma
    const op = Math.round(0.4 * len)
    const cl = Math.round(0.16 * len)
    for (let k = 0; k < len && t + k < n; k++) {
      let g = 0
      if (k < op) g = 0.5 * (1 - Math.cos((Math.PI * k) / op))
      else if (k < op + cl) g = Math.cos((Math.PI * (k - op)) / (2 * cl))
      out[t + k] = amp * g
    }
    t += len
  }
  // Türev (dudak yayılımı)
  for (let i = n - 1; i > 0; i--) out[i] -= out[i - 1]
  return out
}

/** İki kutuplu rezonatör (formant) */
function resonator(x, f, bw) {
  const r = Math.exp((-Math.PI * bw) / SR)
  const a1 = 2 * r * Math.cos((2 * Math.PI * f) / SR)
  const a2 = -r * r
  const y = new Float64Array(x.length)
  for (let i = 0; i < x.length; i++) y[i] = (1 - r) * x[i] + a1 * (y[i - 1] ?? 0) + a2 * (y[i - 2] ?? 0)
  return y
}

function synth() {
  let x = source()
  // /a/ sesli harfi formantları
  const formants = [
    [730, 90],
    [1090, 110],
    [2440, 170],
    [3400, 250],
  ]
  const y = new Float64Array(x.length)
  for (const [f, bw] of formants) {
    const r = resonator(x, f, bw)
    for (let i = 0; i < y.length; i++) y[i] += r[i] / (f / 730)
  }
  x = y
  let peak = 0
  for (const v of x) peak = Math.max(peak, Math.abs(v))
  const rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length) / peak
  for (let i = 0; i < x.length; i++) {
    const fade = Math.min(1, i / (0.05 * SR), (x.length - i) / (0.05 * SR))
    x[i] = ((x[i] / peak) * 0.6 + P.noise * rms * 0.6 * gauss() * 4) * fade
  }
  return x
}

const x = synth()
const model = createPredictor(modelJson)
const f = extractFeatures(x, SR)
const e = model.evaluate(f)
console.log(
  `Fo=${f.Fo_Hz.toFixed(1)} Jitter=${f.Jitter.toFixed(5)} Shimmer=${f.Shimmer.toFixed(4)} HNR=${f.HNR.toFixed(1)} NHR=${f.NHR.toFixed(4)}`,
  `→ skor %${(model.riskProba(model.vectorize(f)) * 100).toFixed(1)} güvenilir=${e.reliable} ${e.outOfRange.map((o) => o.feature).join(',')}`,
)
if (process.argv.includes('--write')) {
  const pcm = Buffer.alloc(44 + x.length * 2)
  pcm.write('RIFF', 0)
  pcm.writeUInt32LE(36 + x.length * 2, 4)
  pcm.write('WAVEfmt ', 8)
  pcm.writeUInt32LE(16, 16)
  pcm.writeUInt16LE(1, 20)
  pcm.writeUInt16LE(1, 22)
  pcm.writeUInt32LE(SR, 24)
  pcm.writeUInt32LE(SR * 2, 28)
  pcm.writeUInt16LE(2, 32)
  pcm.writeUInt16LE(16, 34)
  pcm.write('data', 36)
  pcm.writeUInt32LE(x.length * 2, 40)
  x.forEach((v, i) => pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2))
  writeFileSync(new URL('../public/samples/ornek_parkinson_ses.wav', import.meta.url), pcm)
  console.log('public/samples/ornek_parkinson_ses.wav yazıldı')
}
