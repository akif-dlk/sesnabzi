/**
 * Doğrulama betiği: JavaScript ses analizi ve SVM çıkarımının Python (scikit-learn)
 * sonuçlarıyla aynı olduğunu kontrol eder.
 *
 * Önce:  python scripts/train_model.py
 * Sonra: npm run verify
 *
 * Kapsam dışı: tarayıcının çözme ve yeniden örnekleme adımı (decodeAudioData → resample). Uygulamada aynı
 * örneğin değerleri bu yüzden küçük farklılık gösterebilir (ör. HNR'de ~0,1 dB).
 *
 * Betik sonunda iki duyarlılık tablosu da basılır (yalnızca bilgi, eşik yok; README "Sınırlılıklar"):
 * sesin perdesi kaydırılınca ve ortama gürültü eklenince skorun nasıl değiştiği.
 */
import { readFileSync } from 'node:fs'
import { extractFeatures } from '../src/lib/audio/features.js'
import { createPredictor } from '../src/lib/model.js'
import { SNR_MIN_DB, estimateSnr } from '../src/lib/audio/quality.js'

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
  // (JS'nin kendi kısılmamış sonucuyla karşılaştırılır; Python ile değil)
  const kisik = model.predictProba(model.vectorize(extractFeatures(data.map((v) => v * 0.25), sr)))
  const asil = model.predictProba(model.vectorize(f))
  const kfark = Math.abs(kisik - asil)
  if (kfark > 1e-6) hata++
  console.log(`${kfark <= 1e-6 ? '✔' : '✘'} ${'12 dB kısık ses (JS↔JS)'.padEnd(28)} kısık=${kisik.toPrecision(7)}  orijinal=${asil.toPrecision(7)}  fark=${kfark.toExponential(1)}`)
  console.log(`ℹ Uygulamada gösterilen (önsel düzeltilmiş) skor: %${(model.riskProba(model.vectorize(f)) * 100).toFixed(1)}`)
  // İki demo örneği de aralık içinde olmalı: aksi hâlde uygulamada "güvenilir değil" çıkar (tur 3 bulgu 11)
  if (disarida.length) hata++
  console.log(disarida.length ? `✘ Eğitim aralığı dışında: ${disarida.map((d) => d.feature).join(', ')} → uygulamada "güvenilir değil" gösterilir` : '✔ Tüm özellikler eğitim aralığında')
}

// ---------------------------------------------------------------- Duyarlılık (bilgi amaçlı)
const { data: saglikli } = readWav('../public/samples/ornek_saglikli_ses.wav')
const skor = (x) => {
  const f = extractFeatures(x, 16000)
  const e = model.evaluate(f)
  return { fo: f.Fo_Hz, risk: model.riskProba(model.vectorize(f)) * 100, reliable: e.reliable }
}
console.log('\n— Duyarlılık: perde (sağlıklı örnek, perde ve formantlar birlikte kaydırıldı) —')
for (const k of [0.6, 0.75, 0.9, 1, 1.25]) {
  const m = Math.floor((saglikli.length - 2) / k)
  const x = Float64Array.from({ length: m }, (_, i) => {
    const t = i * k
    const j = Math.floor(t)
    return saglikli[j] * (1 - (t - j)) + saglikli[j + 1] * (t - j)
  })
  const r = skor(x)
  console.log(`ℹ ×${String(k).padEnd(5)} Fo=${r.fo.toFixed(0).padStart(4)} Hz  skor=${r.risk.toFixed(1).padStart(5)}  güvenilir=${r.reliable}`)
}
console.log('\n— Duyarlılık: ortam gürültüsü (sağlıklı örnek + beyaz gürültü) —')
// mulberry32: JS'de `seed * 1103515245` 2^53'ü aştığı için eski LCG hassasiyet kaybediyor ve ~10 bin örnekte tekrarlıyordu (tur 4)
const rnd = (() => { let a = 1 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
const gurultu = Float64Array.from(saglikli, () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd()))
const rms = Math.sqrt(saglikli.reduce((a, v) => a + v * v, 0) / saglikli.length)
for (const snr of [Infinity, 30, 25, 20, 15]) {
  const k = snr === Infinity ? 0 : rms / 10 ** (snr / 20)
  const r = skor(saglikli.map((v, i) => v + k * gurultu[i]))
  console.log(`ℹ SNR ${String(snr).padEnd(8)} skor=${r.risk.toFixed(1).padStart(5)}  güvenilir=${r.reliable}`)
}

// Uygulamanın gerçek mikrofon yolu: kayıt 2,15 sn'lik geri sayım sessizliğiyle (yalnızca gürültü) başlar.
// SNR bu sessizlikten ölçülür, analiz geri sayımdan sonrasına yapılır (VoiceTest.jsx: COUNTDOWN_END_S).
console.log('\n— Uygulama yolu: geri sayım (gürültü) + ses; SNR geri sayımdan, analiz sonrasından —')
const ON = Math.floor(2.15 * 16000)
for (const snr of [Infinity, 35, 30, 25, 20]) {
  const k = snr === Infinity ? 0 : rms / 10 ** (snr / 20)
  const kayit = new Float64Array(ON + saglikli.length)
  for (let i = 0; i < kayit.length; i++) kayit[i] = (i >= ON ? saglikli[i - ON] : 0) + k * gurultu[i % gurultu.length]
  const olculen = estimateSnr(kayit, 16000, { noiseUntil: 1.8 })
  const r = skor(kayit.subarray(ON))
  const kapi = olculen != null && olculen < SNR_MIN_DB
  console.log(`ℹ SNR ${String(snr).padEnd(8)} ölçülen=${olculen == null ? '  —  ' : olculen.toFixed(1).padStart(5)} skor=${r.risk.toFixed(1).padStart(5)}  güvenilir=${r.reliable && !kapi}${kapi ? ' (gürültü kapısı)' : ''}`)
}

// Alçak frekanslı gürültü (fan/şebeke uğultusu: 50 Hz ve harmonikleri + kırmızı gürültü), uygulama yolu
console.log('\n— Uygulama yolu: alçak frekanslı uğultu (50 Hz + harmonikler + kırmızı gürültü) —')
for (const snr of [35, 30, 25]) {
  let kirmizi = 0
  const ugultu = Float64Array.from({ length: ON + saglikli.length }, (_, i) => {
    kirmizi = 0.98 * kirmizi + 0.2 * gurultu[i % gurultu.length]
    return Math.sin((2 * Math.PI * 50 * i) / 16000) + 0.5 * Math.sin((2 * Math.PI * 100 * i) / 16000) + 0.3 * Math.sin((2 * Math.PI * 150 * i) / 16000) + kirmizi
  })
  const urms = Math.sqrt(ugultu.reduce((a, v) => a + v * v, 0) / ugultu.length)
  const k = rms / 10 ** (snr / 20) / urms
  const kayit = Float64Array.from(ugultu, (u, i) => (i >= ON ? saglikli[i - ON] : 0) + k * u)
  const olculen = estimateSnr(kayit, 16000, { noiseUntil: 1.8 })
  const r = skor(kayit.subarray(ON))
  const kapi = olculen != null && olculen < SNR_MIN_DB
  console.log(`ℹ SNR ${String(snr).padEnd(8)} ölçülen=${olculen.toFixed(1).padStart(5)} skor=${r.risk.toFixed(1).padStart(5)}  güvenilir=${r.reliable && !kapi}${kapi ? ' (gürültü kapısı)' : ''}`)
}

console.log(hata ? `\n${hata} kontrol başarısız.` : '\nTüm kontroller başarılı: JS ve Python sonuçları aynı.')
process.exit(hata ? 1 : 0)
