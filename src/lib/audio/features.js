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
    const melE = new Float64Array(nMels)
    let maxE = 0
    for (let m = 0; m < nMels; m++) {
      let e = 0
      const row = fbank[m]
      for (let k = 0; k < row.length; k++) e += row[k] * (pow[k] / nFft)
      melE[m] = e
      if (e > maxE) maxE = e
    }
    // Taban, çerçevenin en güçlü bandına göre görelidir (−100 dB). Sabit bir taban (1e-10), neredeyse boş
    // bantlarda kazanca göre farklı kesilip MFCC 1–12'yi ses yüksekliğine bağımlı yapıyordu.
    const floor = Math.max(maxE * 1e-10, 1e-30)
    const logMel = melE.map((e) => Math.log10(Math.max(e, floor)))
    frames.push(dctOrtho(logMel, nMfcc))
  }

  if (!frames.length) throw new Error('MFCC için yeterli sesli bölge bulunamadı.')
  const mean = new Array(nMfcc).fill(0)
  for (const f of frames) for (let k = 0; k < nMfcc; k++) mean[k] += f[k] / frames.length
  mean[0] = clip(mean[0] + 32, 9, 19)
  return { mean, frames }
}

/**
 * Özellik çıkarım yönteminin sürümü. Model sürümünden ayrıdır: model aynı kalsa da ölçüm yöntemi
 * değişirse (tur 4: döngü bazlı Jitter/Shimmer) eski kayıtların skorları yenileriyle karşılaştırılamaz
 * (tur 5, bulgu 2). Kayıtlı ses sonuçlarına `featureVersion` olarak yazılır. Yöntemi değiştiren her
 * düzenlemede artırın.
 */
export const FEATURE_VERSION = 'dongu-2' // dongu-2: 60–500 Hz perde aralığı ve oktav denetimi (tur 5)

/** Sesli/sessiz kapısı: periyodiklik (normalize otokorelasyon) bunun altındaysa çerçeve sessiz sayılır. */
export const VOICING_MIN = 0.45
/** Ölçülebilen perde aralığı (Hz) */
export const F0_MIN = 60
export const F0_MAX = 500
/** Oktav denetimi: T/2'deki tepe, T'dekinin bu oranını aşarsa T/2 seçilir */
const OCTAVE_RATIO = 0.9

/**
 * Döngü bazlı periyot ve genlik ölçümü (Praat'ın "local jitter/shimmer" tanımına yakın).
 *
 * Tur 4'e kadar Jitter, %75 örtüşen 40 ms pencerelerin otokorelasyon periyotlarından
 * hesaplanıyordu; pencere birkaç döngüyü ortaladığı için döngüden döngüye değişimin
 * yalnızca ~%30–60'ı ölçülüyordu. Veri setindeki değerler ise döngü bazlıdır. Burada her
 * sesli bölümde ilk tepe işaretlenir, sonraki döngünün başlangıcı dalga biçimi eşleştirme
 * ile (bir önceki döngüyle en yüksek korelasyonu veren kayma, 0,8T–1,2T) bulunur.
 *
 * @param {Float64Array} sig  DC'si alınmış sinyal
 * @param {{start:number, period:number}[]} frames  sesli çerçeveler (örnek indeksi, saniye)
 * @returns {{ periods: number[][], amps: number[][] }}  kesintisiz döngü dizileri
 */
export function markCycles(sig, sr, frames, winLen, hopLen) {
  const runs = []
  // Ardışık sesli çerçevelerden bölümler
  const segs = []
  let cur = []
  for (const f of frames) {
    if (cur.length && f.start - cur[cur.length - 1].start !== hopLen) {
      segs.push(cur)
      cur = []
    }
    cur.push(f)
  }
  if (cur.length) segs.push(cur)

  for (const seg of segs) {
    if (seg.length < 3) continue
    const s0 = seg[0].start
    const s1 = seg[seg.length - 1].start + winLen
    let mx = 0
    let mn = 0
    for (let i = s0; i < s1; i++) {
      if (sig[i] > mx) mx = sig[i]
      if (sig[i] < mn) mn = sig[i]
    }
    const sign = -mn > mx ? -1 : 1
    const periodAt = (pos) => {
      const k = Math.min(seg.length - 1, Math.max(0, Math.floor((pos - s0 - winLen / 2) / hopLen + 0.5)))
      return seg[k].period * sr
    }
    const peakIn = (a, b) => {
      let best = a
      for (let i = a; i < b; i++) if (sign * sig[i] > sign * sig[best]) best = i
      return best
    }

    let m = peakIn(s0, Math.min(s1, s0 + Math.floor(periodAt(s0) + 0.5)))
    let per = []
    let amp = []
    for (;;) {
      const T = periodAt(m)
      const m0 = Math.floor(m + 0.5)
      const n = Math.floor(T + 0.5)
      const lo = Math.floor(0.8 * T)
      const hi = Math.ceil(1.2 * T)
      if (m0 + hi + n + 1 > s1) break
      let e1 = 0
      for (let i = 0; i < n; i++) e1 += sig[m0 + i] * sig[m0 + i]
      const corr = new Float64Array(hi - lo + 1)
      let bestK = 0
      for (let L = lo; L <= hi; L++) {
        let c = 0
        let e2 = 0
        for (let i = 0; i < n; i++) {
          const b = sig[m0 + L + i]
          c += sig[m0 + i] * b
          e2 += b * b
        }
        corr[L - lo] = c / Math.sqrt(Math.max(e1 * e2, 1e-30))
        if (corr[L - lo] > corr[bestK]) bestK = L - lo
      }
      if (corr[bestK] < 0.5) {
        // Döngü kaybedildi: diziyi kapat, bir periyot ileride yeniden başla
        if (per.length >= 2) runs.push({ per, amp })
        per = []
        amp = []
        const next = m0 + n
        if (next + n >= s1) break
        m = peakIn(next, Math.min(s1, next + n))
        continue
      }
      // Eşleşmenin gösterdiği yerin ±%10'unda gerçek tepeyi bul ve tepeye kilitlen;
      // kayma birikmesin, periyot tepeden tepeye ölçülsün.
      const guess = m0 + lo + bestK
      const w = Math.max(1, Math.floor(0.1 * T + 0.5))
      const pk = peakIn(guess - w, guess + w + 1)
      let next = pk
      if (pk > 0 && pk < sig.length - 1) {
        const y0 = sign * sig[pk - 1]
        const y1 = sign * sig[pk]
        const y2 = sign * sig[pk + 1]
        const den = y0 - 2 * y1 + y2
        if (Math.abs(den) > 1e-12) next = pk + (0.5 * (y0 - y2)) / den
      }
      const L = next - m
      if (L < lo || L > hi) {
        if (per.length >= 2) runs.push({ per, amp })
        per = []
        amp = []
        m = next
        continue
      }
      per.push(L / sr)
      amp.push(sign * sig[m0]) // döngünün genliği: başladığı tepenin değeri
      m = next
    }
    if (per.length >= 2) runs.push({ per, amp })
  }
  return { periods: runs.map((r) => r.per), amps: runs.map((r) => r.amp) }
}

/** Çerçeve periyotlarından medyana göre yarım ya da iki katına sıçramış olanların oranı */
export function octaveJumps(periods) {
  if (!periods.length) return 0
  const s = [...periods].sort((a, b) => a - b)
  const med = s[Math.floor(s.length / 2)]
  let n = 0
  for (const p of periods) if (Math.abs(Math.log2(p / med)) > 0.75) n++
  return n / periods.length
}

/** Ardışık değer çiftlerinin ortalama mutlak farkı / ortalama değer; oranı `factor`'ü aşan çiftler atlanır (Praat). */
export function localPerturbation(runs, factor) {
  let sum = 0
  let total = 0
  let pairs = 0
  let n = 0
  for (const r of runs) {
    for (let i = 0; i < r.length; i++) {
      total += r[i]
      n++
      if (i > 0) {
        const a = r[i - 1]
        const b = r[i]
        if (Math.max(a, b) / Math.max(Math.min(a, b), 1e-12) <= factor) {
          sum += Math.abs(b - a)
          pairs++
        }
      }
    }
  }
  if (pairs < 10) return null
  return sum / pairs / (total / n)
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
  // Perde aralığı 60–500 Hz (tur 5, bulgu 7: eski 70–350 Hz sınırı 400 Hz'lik sesi sessizce 200 Hz ölçüyordu)
  const minLag = Math.floor(sr / F0_MAX)
  const maxLag = Math.floor(sr / F0_MIN)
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
  const voiced = []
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
    for (let i = 0; i < winLen; i++) frame[i] = sig[start + i] * win[i]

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
    // Oktav denetimi: yarım gecikmede de neredeyse aynı güçte bir tepe varsa gerçek periyot odur
    // (en büyük otokorelasyon bazen iki periyotta, 2T'de çıkar ve perde yarıya düşer).
    const half = Math.floor(lag / 2 + 0.5)
    if (half - 1 >= minLag) {
      let hb = half - 1
      for (let k = half; k <= half + 1; k++) if (ac[k] > ac[hb]) hb = k
      if (ac[hb] / ac0 > OCTAVE_RATIO * best) lag = hb
    }
    const rVal = clip(ac[lag] / ac0 / Math.max(winAc[lag] / winAc0, 1e-6), 0.05, 0.9997)

    let refined = lag
    if (lag >= 1 && lag < winLen - 1 && lag + 1 < acLen) {
      const y0 = ac[lag - 1] / ac0
      const y1 = ac[lag] / ac0
      const y2 = ac[lag + 1] / ac0
      const den = y0 - 2 * y1 + y2
      if (Math.abs(den) > 1e-12) refined = lag + (0.5 * (y0 - y2)) / den
    }
    contour.push({ t: start / sr, f0: sr / refined, rms, voicing: rVal })
    // Sesli/sessiz kapısı: periyodik olmayan (gürültü, nefes) çerçeveler perde ve HNR'ye girmez.
    if (rVal < VOICING_MIN) continue
    rmsList.push(rms)
    periods.push(refined / sr)
    rList.push(rVal)
    voiced.push({ start, period: refined / sr })
  }

  if (periods.length < 5) {
    throw new Error("Ses kaydında yeterli sesli bölge bulunamadı. Lütfen 3-5 saniye kesintisiz 'Aaaaa' deyin.")
  }

  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length
  const meanPeriod = mean(periods)
  const cycles = markCycles(sig, sr, voiced, winLen, hopLen)
  const jitter = localPerturbation(cycles.periods, 1.3)
  const shimmer = localPerturbation(cycles.amps, 1.6)
  if (jitter === null || shimmer === null) {
    throw new Error("Ses kaydında yeterli düzenli ses döngüsü bulunamadı. Lütfen 3-5 saniye kesintisiz 'Aaaaa' deyin.")
  }
  // Üst sınır 0,9995 ≈ 33 dB: veri setindeki en yüksek HNR (33,2 dB) kesilmeden ölçülebilsin.
  // (Eski 0,995 sınırı HNR'yi 23 dB'de kesiyordu; temiz sesler tavana takılıyordu.)
  const rMean = clip(mean(rList), 0.05, 0.9995)
  const meanRms = mean(rmsList)
  const mfcc = extractMfcc(sig, sr)

  return {
    Fo_Hz: 1 / meanPeriod,
    Jitter: jitter,
    Shimmer: shimmer,
    HNR: 10 * Math.log10(rMean / (1 - rMean)),
    NHR: (1 - rMean) / rMean,
    meanIntensity: clip(90 + 20 * Math.log10(Math.max(meanRms, 1e-5)), 50, 90),
    MFCC: mfcc.mean,
    // Görselleştirme için ek bilgiler (modele girmez)
    extras: {
      contour,
      mfccFrames: mfcc.frames,
      voicedFrames: periods.length,
      cycles: cycles.periods.reduce((s, r) => s + r.length, 0),
      // Perde izinde oktav sıçraması oranı (diplofoni ya da kararsız perde; tur 5, bulgu 7)
      octaveJumpRatio: octaveJumps(periods),
      duration: sig.length / sr,
      sampleRate: sr,
    },
  }
}

/**
 * Özellik nesnesinden veri setindeki sütun adına göre değer okur ("MFCC_3" → f.MFCC[3]).
 * Modelin hangi özellikleri hangi sırayla kullandığı model.json'daki `features` listesinden gelir.
 */
export function featureValue(f, key) {
  return key.startsWith('MFCC_') ? f.MFCC[Number(key.slice(5))] : f[key]
}
