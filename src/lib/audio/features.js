/**
 * Ses özelliği çıkarımı (tarayıcıda, sunucusuz).
 *
 * "Yapay Zeka İçin Basitleştirilmiş Python" projesindeki `sesten_ozellik_cikar()` ve
 * `mfcc_cikar()` fonksiyonlarının JavaScript karşılığıdır. Model bu fonksiyonların
 * ürettiği özellik ölçeğiyle uyumlu olduğu için hesaplamalar birebir korunmuştur.
 * Doğruluğu `scripts/verify.mjs` ile Python çıktısına karşı test edilir.
 *
 * Bu dosya DOM kullanmaz; Node.js içinde de çalışır.
 */
import { rfftPower } from './fft.js'

const hanning = (n) =>
  Float64Array.from({ length: n }, (_, i) => (n === 1 ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))))
const hamming = (n) =>
  Float64Array.from({ length: n }, (_, i) => (n === 1 ? 1 : 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (n - 1))))

const hzToMel = (hz) => 2595 * Math.log10(1 + hz / 700)
const melToHz = (mel) => 700 * (10 ** (mel / 2595) - 1)
const clip = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function maxAbs(sig) {
  let m = 0
  for (let i = 0; i < sig.length; i++) {
    const a = Math.abs(sig[i])
    if (a > m) m = a
  }
  return m
}

function frameRms(sig, start, len) {
  let s = 0
  for (let i = start; i < start + len; i++) s += sig[i] * sig[i]
  return Math.sqrt(s / len)
}

/** Sinyalin ortalamasını çıkarır (DC bileşenini temizler). Yeni bir dizi döndürür. */
export function removeDc(signal) {
  let mean = 0
  for (let i = 0; i < signal.length; i++) mean += signal[i]
  mean /= signal.length || 1
  const out = new Float64Array(signal.length)
  for (let i = 0; i < signal.length; i++) out[i] = signal[i] - mean
  return out
}

/** Mel filtre bankası: n_mels x (n_fft/2+1) */
function melFilterbank(sr, nMels, nFft) {
  const melLo = hzToMel(80)
  const melHi = hzToMel(sr / 2)
  const bins = []
  for (let i = 0; i < nMels + 2; i++) {
    const mel = melLo + ((melHi - melLo) * i) / (nMels + 1)
    bins.push(Math.floor(((nFft + 1) * melToHz(mel)) / sr))
  }
  const nBins = nFft / 2 + 1
  const fbank = []
  for (let m = 1; m <= nMels; m++) {
    const row = new Float64Array(nBins)
    const fl = bins[m - 1]
    const fc = bins[m]
    const fr = bins[m + 1]
    for (let k = fl; k < fc; k++) if (k < nBins) row[k] = (k - fl) / Math.max(fc - fl, 1)
    for (let k = fc; k < fr; k++) if (k < nBins) row[k] = (fr - k) / Math.max(fr - fc, 1)
    fbank.push(row)
  }
  return fbank
}

/** DCT-II (norm="ortho"), ilk `n` katsayı */
function dctOrtho(x, n) {
  const N = x.length
  const out = new Array(n)
  for (let k = 0; k < n; k++) {
    let s = 0
    for (let i = 0; i < N; i++) s += x[i] * Math.cos((Math.PI * k * (2 * i + 1)) / (2 * N))
    out[k] = s * (k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N))
  }
  return out
}

/**
 * 13 Mel-Frekans Kepstral Katsayısı (MFCC_0..MFCC_12).
 * @returns {{ mean: number[], frames: number[][] }}
 */
export function extractMfcc(sig, sr, nMfcc = 13, nMels = 26, nFft = 512) {
  const winLen = Math.floor(0.025 * sr)
  const hopLen = Math.floor(0.01 * sr)
  const win = hamming(winLen)
  const fbank = melFilterbank(sr, nMels, nFft)
  const thresh = 0.03 * maxAbs(sig)
  const frames = []
  const buf = new Float64Array(nFft)

  for (let start = 0; start < sig.length - winLen; start += hopLen) {
    if (frameRms(sig, start, winLen) < thresh) continue
    buf.fill(0)
    // numpy.fft.rfft(x, n) x'i n uzunluğuna kırpar ya da sıfırla doldurur
    const len = Math.min(winLen, nFft)
    for (let i = 0; i < len; i++) buf[i] = sig[start + i] * win[i]
    const pow = rfftPower(buf)
    const logMel = new Float64Array(nMels)
    for (let m = 0; m < nMels; m++) {
      let e = 0
      const row = fbank[m]
      for (let k = 0; k < row.length; k++) e += row[k] * (pow[k] / nFft)
      logMel[m] = Math.log10(Math.max(e, 1e-10))
    }
    frames.push(dctOrtho(logMel, nMfcc))
  }

  if (!frames.length) throw new Error('MFCC için yeterli sesli bölge bulunamadı.')
  const mean = new Array(nMfcc).fill(0)
  for (const f of frames) for (let k = 0; k < nMfcc; k++) mean[k] += f[k] / frames.length
  mean[0] = clip(mean[0] + 32, 9, 19)
  return { mean, frames }
}

/**
 * Ses sinyalinden 6 temel akustik ölçüt + 13 MFCC çıkarır.
 * @param {Float32Array|Float64Array|number[]} signal  -1..1 aralığında mono örnekler
 * @param {number} sr  örnekleme hızı (Hz)
 */
export function extractFeatures(signal, sr) {
  const sig = removeDc(signal)
  const winLen = Math.floor(0.04 * sr)
  const hopLen = Math.floor(0.01 * sr)
  const minLag = Math.floor(sr / 350)
  const maxLag = Math.floor(sr / 70)
  const win = hanning(winLen)

  // Pencerenin kendi otokorelasyonu (normalize)
  const winAc = new Float64Array(maxLag + 2)
  for (let k = 0; k < winAc.length && k < winLen; k++) {
    let s = 0
    for (let i = 0; i + k < winLen; i++) s += win[i] * win[i + k]
    winAc[k] = s
  }
  const winAc0 = winAc[0]

  const periods = []
  const amps = []
  const rList = []
  const rmsList = []
  const contour = [] // grafikler için: { t, f0, rms, voicing }
  const energyThresh = 0.03 * maxAbs(sig)
  const frame = new Float64Array(winLen)
  const acLen = Math.min(maxLag + 2, winLen)
  const ac = new Float64Array(acLen)

  for (let start = 0; start < sig.length - winLen; start += hopLen) {
    const rms = frameRms(sig, start, winLen)
    if (rms < energyThresh) continue
    rmsList.push(rms)
    let peak = 0
    for (let i = 0; i < winLen; i++) {
      const v = sig[start + i]
      if (Math.abs(v) > peak) peak = Math.abs(v)
      frame[i] = v * win[i]
    }
    amps.push(peak)

    for (let k = 0; k < acLen; k++) {
      let s = 0
      for (let i = 0; i + k < winLen; i++) s += frame[i] * frame[i + k]
      ac[k] = s
    }
    if (ac[0] <= 1e-12) continue
    const ac0 = ac[0]

    let lag = minLag
    let best = -Infinity
    for (let k = minLag; k < maxLag; k++) {
      const v = ac[k] / ac0
      if (v > best) {
        best = v
        lag = k
      }
    }
    const rVal = clip(ac[lag] / ac0 / Math.max(winAc[lag] / winAc0, 1e-6), 0.05, 0.996)

    let refined = lag
    if (lag >= 1 && lag < winLen - 1 && lag + 1 < acLen) {
      const y0 = ac[lag - 1] / ac0
      const y1 = ac[lag] / ac0
      const y2 = ac[lag + 1] / ac0
      const den = y0 - 2 * y1 + y2
      if (Math.abs(den) > 1e-12) refined = lag + (0.5 * (y0 - y2)) / den
    }
    periods.push(refined / sr)
    rList.push(rVal)
    contour.push({ t: start / sr, f0: sr / refined, rms, voicing: rVal })
  }

  if (periods.length < 5) {
    throw new Error("Ses kaydında yeterli sesli bölge bulunamadı. Lütfen 3-5 saniye kesintisiz 'Aaaaa' deyin.")
  }

  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length
  const meanAbsDiff = (a) => {
    let s = 0
    for (let i = 1; i < a.length; i++) s += Math.abs(a[i] - a[i - 1])
    return s / (a.length - 1)
  }
  const meanPeriod = mean(periods)
  const rMean = clip(mean(rList), 0.05, 0.995)
  const meanRms = mean(rmsList)
  const mfcc = extractMfcc(sig, sr)

  return {
    Fo_Hz: 1 / meanPeriod,
    Jitter: meanAbsDiff(periods) / meanPeriod,
    Shimmer: meanAbsDiff(amps) / mean(amps),
    HNR: 10 * Math.log10(rMean / (1 - rMean)),
    NHR: (1 - rMean) / rMean,
    meanIntensity: clip(90 + 20 * Math.log10(Math.max(meanRms, 1e-5)), 50, 90),
    MFCC: mfcc.mean,
    // Görselleştirme için ek bilgiler (modele girmez)
    extras: {
      contour,
      mfccFrames: mfcc.frames,
      voicedFrames: periods.length,
      duration: sig.length / sr,
      sampleRate: sr,
    },
  }
}

/** Özellik nesnesini modelin beklediği 19 elemanlı vektöre çevirir. */
export function toVector(f) {
  return [f.Fo_Hz, f.Jitter, f.Shimmer, f.HNR, f.NHR, f.meanIntensity, ...f.MFCC]
}

/**
 * Canlı göstergeler için hızlı perde (pitch) tahmini.
 * Analiz sonucunu etkilemez; yalnızca kayıt sırasında ekranda gösterilir.
 */
export function quickPitch(buf, sr) {
  const n = buf.length
  let rms = 0
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / n)
  if (rms < 0.01) return { f0: null, rms }
  const minLag = Math.floor(sr / 400)
  const maxLag = Math.min(Math.floor(sr / 60), n - 1)
  let best = 0
  let bestLag = -1
  let e0 = 0
  for (let i = 0; i < n; i++) e0 += buf[i] * buf[i]
  for (let lag = minLag; lag < maxLag; lag++) {
    let s = 0
    for (let i = 0; i + lag < n; i++) s += buf[i] * buf[i + lag]
    const v = s / e0
    if (v > best) {
      best = v
      bestLag = lag
    }
  }
  return { f0: best > 0.3 && bestLag > 0 ? sr / bestLag : null, rms }
}
