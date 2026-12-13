/**
 * Mikrofon kaydı ve ses dosyası çözümleme yardımcıları (tarayıcı).
 *
 * Neden MediaRecorder değil? MediaRecorder sesi Opus/AAC gibi kayıplı biçimlerde sıkıştırır;
 * bu sıkıştırma Jitter ve Shimmer gibi mikro düzensizlik ölçümlerini bozar. Bu yüzden ham PCM
 * örnekleri bir AudioWorklet ile doğrudan toplanır.
 */

// no-inline: küçük dosyalar data: URL olarak gömülür, bu da CSP script-src 'self' ile engellenirdi
import workletUrl from './pcm-collector.worklet.js?url&no-inline'

export const TARGET_SR = 16000 // 1. projedeki Colab akışı ile aynı (ffmpeg -ar 16000)

/** Tarayıcının mikrofon ve AudioWorklet desteğini kontrol eder. */
export function checkSupport() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!navigator.mediaDevices?.getUserMedia) return 'Tarayıcınız mikrofon erişimini desteklemiyor ya da sayfa güvenli (https) bağlantıda açılmamış.'
  if (!AC || !('audioWorklet' in AC.prototype)) return 'Tarayıcınız gerekli ses işleme özelliklerini (AudioWorklet) desteklemiyor. Chrome, Edge, Firefox veya Safari\'nin güncel sürümünü kullanın.'
  return null
}

/**
 * Mikrofon kaydını başlatır.
 * @returns {Promise<{ analyser: AnalyserNode, sampleRate: number, stop: () => Promise<{samples: Float32Array, sampleRate: number}>, cancel: () => void }>}
 */
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      // Tarayıcının otomatik ses işlemleri ölçümleri değiştirir; kapatılır
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  })
  const AC = window.AudioContext || window.webkitAudioContext
  let ctx
  try {
    ctx = new AC()
    await ctx.audioWorklet.addModule(workletUrl)
  } catch (err) {
    // Kurulum başarısızsa mikrofon açık kalmasın, ses bağlamı kapansın
    stream.getTracks().forEach((t) => t.stop())
    ctx?.close().catch(() => {})
    throw err
  }

  const source = ctx.createMediaStreamSource(stream)
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 2048
  const collector = new AudioWorkletNode(ctx, 'pcm-collector')
  const chunks = []
  let length = 0
  collector.port.onmessage = (e) => {
    chunks.push(e.data)
    length += e.data.length
  }
  source.connect(analyser)
  source.connect(collector)
  // Bazı tarayıcılar çıkışa bağlı olmayan düğümü çalıştırmaz; sessiz bir kazanç düğümüyle bağlanır
  const mute = ctx.createGain()
  mute.gain.value = 0
  collector.connect(mute).connect(ctx.destination)
  if (ctx.state === 'suspended') await ctx.resume()

  const cleanup = () => {
    stream.getTracks().forEach((t) => t.stop())
    collector.port.onmessage = null
    ctx.close().catch(() => {})
  }

  return {
    analyser,
    sampleRate: ctx.sampleRate,
    async stop() {
      const sampleRate = ctx.sampleRate
      cleanup()
      const samples = new Float32Array(length)
      let off = 0
      for (const c of chunks) {
        samples.set(c, off)
        off += c.length
      }
      return { samples, sampleRate }
    },
    cancel: cleanup,
  }
}

/** Örnekleri hedef örnekleme hızına (16 kHz) dönüştürür; OfflineAudioContext kenar yumuşatma filtresi uygular. */
export async function resample(samples, fromSr, toSr = TARGET_SR) {
  if (fromSr === toSr) return samples
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const outLen = Math.ceil((samples.length * toSr) / fromSr)
  const off = new OAC(1, outLen, toSr)
  const buf = off.createBuffer(1, samples.length, fromSr)
  buf.copyToChannel(samples, 0)
  const src = off.createBufferSource()
  src.buffer = buf
  src.connect(off.destination)
  src.start()
  const rendered = await off.startRendering()
  return rendered.getChannelData(0)
}

/** Yüklenen ses dosyasını (wav, mp3, m4a, ogg...) çözer ve mono 16 kHz'e dönüştürür. */
export async function decodeFile(arrayBuffer) {
  const AC = window.AudioContext || window.webkitAudioContext
  const ctx = new AC()
  try {
    const audio = await ctx.decodeAudioData(arrayBuffer.slice(0))
    const mono = new Float32Array(audio.length)
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const d = audio.getChannelData(c)
      for (let i = 0; i < d.length; i++) mono[i] += d[i] / audio.numberOfChannels
    }
    return { samples: await resample(mono, audio.sampleRate), sampleRate: TARGET_SR, originalRate: audio.sampleRate }
  } finally {
    ctx.close().catch(() => {})
  }
}

/**
 * Sinyal/gürültü oranı eşikleri (dB). Değerlendirme turu 3, bulgu 7: sağlıklı örneğe beyaz gürültü
 * eklendiğinde skor SNR 30 dB'de ~3, 20 dB'de ~13, 15 dB'de ~21 puan yükseliyor (npm run verify'daki
 * duyarlılık tablosu). 25 dB altında uyarı verilir, 20 dB altında ses ölçümü skora katılmaz.
 */
export const SNR_WARN_DB = 25
export const SNR_MIN_DB = 20

const median = (a) => {
  if (!a.length) return 0
  const s = [...a].sort((x, y) => x - y)
  return s[Math.floor(s.length / 2)]
}

/** 25 ms'lik çerçevelerin RMS değerleri */
function frameRms(samples, sr, from = 0, to = samples.length) {
  const n = Math.floor(0.025 * sr)
  const out = []
  for (let s = from; s + n <= to; s += n) {
    let sum = 0
    for (let i = s; i < s + n; i++) sum += samples[i] * samples[i]
    out.push(Math.sqrt(sum / n))
  }
  return out
}

/**
 * Ortam gürültüsüne göre sinyal/gürültü oranı (dB).
 * Gürültü tabanı: `noiseUntil` verilirse kaydın o saniyeye kadarki bölümü (mikrofon kaydında geri sayım
 * sırasında alınan sessizlik); verilmezse tepe seviyenin %3'ünün altındaki çerçeveler (en az 0,2 sn).
 * Sinyal: tepe seviyenin %10'unu aşan (sesli) çerçevelerin medyanı. Gürültü ölçülemiyorsa `null`.
 */
export function estimateSnr(samples, sr, { noiseUntil } = {}) {
  let peak = 0
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]))
  if (peak === 0) return null
  const split = noiseUntil ? Math.min(samples.length, Math.floor(noiseUntil * sr)) : 0
  const voiced = frameRms(samples, sr, split).filter((r) => r > 0.1 * peak)
  const noise = noiseUntil ? frameRms(samples, sr, 0, split) : frameRms(samples, sr).filter((r) => r < 0.03 * peak)
  if (voiced.length < 8 || noise.length < 8) return null
  const nf = Math.max(median(noise), 1e-7)
  return 20 * Math.log10(median(voiced) / nf)
}

/** Kayıt kalitesi ölçümleri: süre, kırpılma (clipping) oranı, tepe ve ortalama seviye, ortam gürültüsü. */
export function qualityReport(samples, sr, { noiseUntil } = {}) {
  let peak = 0
  let clipped = 0
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i])
    if (a > peak) peak = a
    if (a > 0.985) clipped++
    sum += samples[i] * samples[i]
  }
  const rms = Math.sqrt(sum / Math.max(1, samples.length))
  const snrDb = estimateSnr(samples, sr, { noiseUntil })
  const warnings = []
  if (samples.length / sr < 2) warnings.push('Kayıt çok kısa. En az 3 saniye kesintisiz ses verin.')
  if (peak < 0.05) warnings.push('Ses seviyesi çok düşük. Mikrofona biraz daha yaklaşın veya daha yüksek sesle deneyin.')
  if (clipped / samples.length > 0.002) warnings.push('Ses çok yüksek, kırpılma (bozulma) var. Mikrofondan biraz uzaklaşın.')
  if (snrDb != null && snrDb < SNR_MIN_DB) {
    warnings.push(`Ortam çok gürültülü (sinyal/gürültü ${Math.round(snrDb)} dB). Gürültü skoru yükselttiği için bu ölçüm skora katılmaz; daha sessiz bir yerde tekrar deneyin.`)
  } else if (snrDb != null && snrDb < SNR_WARN_DB) {
    warnings.push(`Ortamda gürültü var (sinyal/gürültü ${Math.round(snrDb)} dB). Gürültü skoru bir miktar yükseltebilir; mümkünse daha sessiz bir yerde tekrar deneyin.`)
  }
  return { duration: samples.length / sr, peak, rms, clippedRatio: clipped / Math.max(1, samples.length), snrDb, warnings }
}

/** Float32 örneklerden oynatılabilir 16-bit WAV dosyası (Blob) üretir. */
export function encodeWav(samples, sr) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buffer)
  const str = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, sr, true)
  v.setUint32(28, sr * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

/** Çizim için örnekleri `points` adet min/max çiftine indirger. */
export function downsampleEnvelope(samples, points = 400) {
  const step = Math.max(1, Math.floor(samples.length / points))
  const out = []
  for (let i = 0; i < samples.length; i += step) {
    let mn = 1
    let mx = -1
    for (let j = i; j < Math.min(i + step, samples.length); j++) {
      if (samples[j] < mn) mn = samples[j]
      if (samples[j] > mx) mx = samples[j]
    }
    out.push([mn, mx])
  }
  return out
}
