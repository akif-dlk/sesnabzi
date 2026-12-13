import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, FileAudio, Loader2, Mic, Music2, RotateCcw, Sparkles, Square, Upload, Wand2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAppData } from '../../context/AppDataContext'
import { analyzeVoice } from '../../lib/audio/analyze'
import { quickPitch } from '../../lib/audio/livePitch'
import { TARGET_SR, voiceReliability, checkSupport, decodeFile, encodeWav, qualityReport, resample, startRecording } from '../../lib/audio/recorder'
import { Badge, Button, Card, Segmented } from '../ui/ui'
import { cx } from '../../lib/cx'
import { StaticWaveform } from '../charts/Waveform'
import { num } from '../../lib/format'

const SAMPLES = [
  { file: 'ornek_saglikli_ses.wav', label: 'Örnek: Temiz ses', desc: '210 Hz, düşük titreşim, sentetik "aaa"', color: 'emerald' },
  { file: 'ornek_parkinson_ses.wav', label: 'Örnek: Titrek ses', desc: 'Yapay: 125 Hz, yüksek jitter ve shimmer, 5 Hz titreme', color: 'rose' },
]

// Gerçek aşamalar: dönüştürme kayıt/dosya hazırlanırken biter; diğer iki aşamayı worker bildirir
const ANALYSIS_STEPS = [
  'Ses 16 kHz mono formata dönüştürüldü',
  'Perde (Fo), Jitter, Shimmer, HNR ve MFCC hesaplanıyor',
  'Yapay zeka modeli (SVM) değerlendiriyor',
]
const STAGE_INDEX = { features: 1, model: 2 }
/** Yüklenen dosya sınırları (tur 5, bulgu 8) */
const MAX_FILE_MB = 10
const MAX_FILE_SECONDS = 15

const TIPS = [
  'Sessiz bir odada olun; TV, fan ve klima gibi sesleri kapatın. Geri sayım sırasında sessiz kalın: ortam gürültüsü o sırada ölçülür.',
  'Mikrofonu ağzınızdan yaklaşık 20 cm uzakta tutun.',
  'Derin bir nefes alın ve rahat, sabit bir tonda "Aaaaa" deyin.',
  'Kayıt boyunca sesinizi kesmeyin; bağırmayın, fısıldamayın.',
]

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Geri sayım 3 × 0,8 sn sürer; ilk 0,25 sn atıldıktan sonra kalan bölümün güvenli kısmı (sn) */
const COUNTDOWN_NOISE_S = 1.8
/** Geri sayımın kırpılmış kayıttaki sonu (sn): analiz buradan başlar, öncesi yalnızca gürültü ölçümü içindir */
const COUNTDOWN_END_S = 3 * 0.8 - 0.25

/**
 * Ses testi: mikrofon kaydı / dosya yükleme / örnek ses → önizleme → analiz.
 * @param {{ onComplete: (voice: object) => void, compact?: boolean }} props
 */
export default function VoiceTest({ onComplete }) {
  const { settings } = useAppData()
  const seconds = settings.recordSeconds
  const [source, setSource] = useState('mic')
  const [phase, setPhase] = useState('idle') // idle | countdown | recording | review | analyzing | error
  const [count, setCount] = useState(3)
  const [elapsed, setElapsed] = useState(0)
  const [audio, setAudio] = useState(null) // { samples, sampleRate, url, label, quality }
  const [error, setError] = useState(null)
  const [step, setStep] = useState(0)
  const [live, setLive] = useState({ f0: null, rms: 0 })
  const recRef = useRef(null)
  const mountedRef = useRef(true)
  const canvasRef = useRef(null)
  const rafRef = useRef(0)
  const support = checkSupport()
  // Sabit referans: satır içi ref her yeniden çizimde tekrar çağrılır ve odağı geri çalardı
  const focusOnMount = useCallback((el) => el?.focus(), [])

  // Ekran okuyucuya duyurulan durum metni (aria-live)
  const statusText =
    phase === 'countdown'
      ? `Kayıt ${count} saniye sonra başlıyor; sessiz kalın.`
      : phase === 'recording'
        ? 'Kayıt sürüyor. Sabit bir tonda Aaaa deyin.'
        : phase === 'review'
          ? 'Ses hazır. Yapay zeka ile analiz et düğmesine basabilirsiniz.'
          : phase === 'analyzing'
            ? `Analiz ediliyor: ${ANALYSIS_STEPS[step] ?? ''}`
            : ''

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      cancelAnimationFrame(rafRef.current)
      recRef.current?.cancel()
      recRef.current = null // geri sayım döngüsü bunu görüp durur
    }
  }, [])
  useEffect(() => () => audio?.url && URL.revokeObjectURL(audio.url), [audio])

  const reset = () => {
    setAudio(null)
    setError(null)
    setPhase('idle')
    setElapsed(0)
  }

  const prepare = useCallback(async (samples, sampleRate, label, opts) => {
    const quality = qualityReport(samples, sampleRate, opts)
    const analysisFrom = opts?.analysisFrom ?? 0
    setAudio({ samples, sampleRate, analysisFrom, url: URL.createObjectURL(encodeWav(samples, sampleRate)), label, quality })
    setPhase('review')
  }, [])

  /* ---------------- Mikrofon kaydı */
  const finishRecording = useCallback(async () => {
    cancelAnimationFrame(rafRef.current)
    const rec = recRef.current
    recRef.current = null
    if (!rec) return
    try {
      const { samples, sampleRate } = await rec.stop()
      // İlk 0,25 sn'yi at: mikrofon açılırken oluşan tıkırtı ölçümleri bozmasın
      const trimmed = samples.subarray(Math.floor(sampleRate * 0.25))
      const s16 = await resample(trimmed, sampleRate, TARGET_SR)
      // Kayıt geri sayımla birlikte başlar: geri sayımın kalan ~2 saniyesi ortam gürültüsü ölçümü için kullanılır
      // Analiz yalnızca geri sayımdan sonraki bölümde yapılır (tur 4: geri sayım gürültüsü perde izine giriyordu)
      await prepare(s16, TARGET_SR, 'Mikrofon kaydı', { noiseUntil: COUNTDOWN_NOISE_S, analysisFrom: COUNTDOWN_END_S })
    } catch (e) {
      setError(e.message)
      setPhase('error')
    }
  }, [prepare])

  const drawLive = useCallback(
    (analyser, sr, startedAt) => {
      const buf = new Float32Array(analyser.fftSize)
      let lastPitch = 0
      const tick = (now) => {
        analyser.getFloatTimeDomainData(buf)
        const el = (now - startedAt) / 1000
        setElapsed(Math.min(el, seconds))
        if (now - lastPitch > 120) {
          lastPitch = now
          setLive(quickPitch(buf, sr))
        }
        const c = canvasRef.current
        if (c) {
          const ctx = c.getContext('2d')
          const { width: w, height: h } = c
          ctx.clearRect(0, 0, w, h)
          const grad = ctx.createLinearGradient(0, 0, w, 0)
          grad.addColorStop(0, '#6366f1')
          grad.addColorStop(0.5, '#a855f7')
          grad.addColorStop(1, '#14b8a6')
          ctx.strokeStyle = grad
          ctx.lineWidth = 3
          ctx.lineJoin = 'round'
          ctx.beginPath()
          for (let i = 0; i < buf.length; i += 2) {
            const x = (i / buf.length) * w
            const y = h / 2 + buf[i] * h * 0.9
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }
        if (el >= seconds) finishRecording()
        else rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [seconds, finishRecording],
  )

  const startMic = async () => {
    setError(null)
    try {
      // Önce izin iste ve kaydı hazırla; geri sayım sırasında mikrofon ısınır
      const rec = await startRecording()
      if (!mountedRef.current) {
        rec.cancel() // izin beklenirken sayfadan çıkıldı
        return
      }
      recRef.current = rec
      setPhase('countdown')
      for (let i = 3; i >= 1; i--) {
        setCount(i)
        await wait(800)
        if (!recRef.current || !mountedRef.current) return
      }
      setPhase('recording')
      drawLive(rec.analyser, rec.sampleRate, performance.now())
    } catch (e) {
      recRef.current?.cancel()
      recRef.current = null
      setError(
        e.name === 'NotAllowedError'
          ? 'Mikrofon izni reddedildi. Adres çubuğundaki kilit simgesinden mikrofon iznini açıp tekrar deneyin.'
          : e.name === 'NotFoundError'
            ? 'Mikrofon bulunamadı. Bir mikrofon bağlayıp tekrar deneyin.'
            : `Kayıt başlatılamadı: ${e.message}`,
      )
      setPhase('error')
    }
  }

  /* ---------------- Dosya ve örnek */
  const onFile = async (file) => {
    if (!file) return
    // 10 MB: tarayıcı dosyanın tamamını çözer (48 kHz stereo, 10 MB MP3 ≈ 10 dk ≈ 230 MB bellek)
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`Dosya ${MAX_FILE_MB} MB'tan büyük olamaz. Yalnızca ilk ${MAX_FILE_SECONDS} saniye kullanılır; kısa bir "Aaaa" kaydı yeterli.`)
      setPhase('error')
      return
    }
    try {
      const { samples, sampleRate } = await decodeFile(await file.arrayBuffer(), MAX_FILE_SECONDS)
      await prepare(samples.subarray(0, sampleRate * MAX_FILE_SECONDS), sampleRate, file.name)
    } catch {
      setError('Dosya çözümlenemedi. WAV, MP3, M4A veya OGG formatında bir ses dosyası seçin.')
      setPhase('error')
    }
  }

  const onSample = async (s) => {
    try {
      const res = await fetch(`/samples/${s.file}`)
      const { samples, sampleRate } = await decodeFile(await res.arrayBuffer())
      await prepare(samples, sampleRate, s.label)
    } catch {
      setError('Örnek ses yüklenemedi.')
      setPhase('error')
    }
  }

  /* ---------------- Analiz */
  const analyze = async () => {
    setPhase('analyzing')
    setStep(1)
    try {
      const from = Math.floor(audio.analysisFrom * audio.sampleRate)
      const samples = from > 0 && from < audio.samples.length ? audio.samples.subarray(from) : audio.samples
      const result = await analyzeVoice(samples, audio.sampleRate, (stage) => setStep(STAGE_INDEX[stage] ?? 1))
      if (!mountedRef.current) return
      const rel = voiceReliability(result, audio.quality, result.extras.cycles)
      onComplete({
        features: result.features,
        proba: result.proba,
        decision: result.decision,
        // Gürültü, kırpılma ya da çok kısa ses varsa ölçüm skora katılmaz (lib/audio/quality.js)
        reliable: rel.reliable,
        ...(rel.reason ? { unreliableReason: rel.reason } : {}),
        outOfRange: result.outOfRange,
        contour: result.extras.contour,
        voicedFrames: result.extras.voicedFrames,
        octaveJumpRatio: result.extras.octaveJumpRatio,
        duration: result.extras.duration,
        source: source === 'mic' ? 'mic' : source === 'file' ? 'file' : 'sample',
        sourceLabel: audio.label,
        quality: { peak: audio.quality.peak, clippedRatio: audio.quality.clippedRatio, snrDb: audio.quality.snrDb, warnings: audio.quality.warnings },
      })
    } catch (e) {
      setError(e.message)
      setPhase('error')
    }
  }

  const progress = Math.min(1, elapsed / seconds)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Sol: kayıt alanı */}
      <Card className="relative overflow-hidden lg:col-span-3">
        <div className="grid-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="relative">
          {(phase === 'idle' || phase === 'error') && (
            <div className="mb-6 flex justify-center">
              <Segmented
                label="Ses kaynağı"
                value={source}
                onChange={setSource}
                options={[
                  { value: 'mic', label: 'Mikrofon' },
                  { value: 'file', label: 'Dosya Yükle' },
                  { value: 'sample', label: 'Örnek Ses' },
                ]}
              />
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* ---------- Başlangıç ---------- */}
            {(phase === 'idle' || phase === 'error') && source === 'mic' && (
              <motion.div key="mic" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-6 text-center">
                <button
                  onClick={startMic}
                  disabled={!!support}
                  className="group relative grid size-36 place-items-center rounded-full bg-gradient-to-br from-brand-600 via-violet-600 to-teal-500 text-white shadow-2xl shadow-brand-600/40 transition hover:scale-105 disabled:opacity-50"
                  aria-label={`${seconds} saniyelik ses kaydını başlat`}
                >
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand-500/40" />
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-violet-500/30 [animation-delay:0.6s]" />
                  <Mic className="relative size-14 transition group-hover:scale-110" />
                </button>
                <p className="mt-6 text-lg font-bold text-slate-900 dark:text-white">Kayda başlamak için dokunun</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Geri sayım sırasında sessiz kalın, ardından <strong>{seconds} saniye</strong> boyunca sabit bir tonda <strong>"Aaaaa"</strong> deyin.
                </p>
                {support && <p className="mt-4 text-sm font-medium text-rose-600">{support}</p>}
              </motion.div>
            )}

            {(phase === 'idle' || phase === 'error') && source === 'file' && (
              <motion.label
                key="file"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed border-slate-300 px-6 py-14 text-center transition hover:border-brand-400 hover:bg-brand-50/50 dark:border-slate-700 dark:hover:bg-brand-500/5"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  onFile(e.dataTransfer.files[0])
                }}
              >
                <Upload className="size-12 text-brand-500" />
                <p className="mt-4 font-bold text-slate-900 dark:text-white">Ses dosyasını sürükleyip bırakın</p>
                <p className="mt-1 text-sm text-slate-500">veya seçmek için tıklayın · WAV, MP3, M4A, OGG · en fazla 15 sn analiz edilir</p>
                <input type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg" className="sr-only" onChange={(e) => onFile(e.target.files[0])} />
              </motion.label>
            )}

            {(phase === 'idle' || phase === 'error') && source === 'sample' && (
              <motion.div key="sample" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-3 py-4 sm:grid-cols-2">
                {SAMPLES.map((s) => (
                  <button key={s.file} onClick={() => onSample(s)} className="card group p-5 text-left transition hover:-translate-y-1 hover:border-brand-300">
                    <Music2 className="size-8 text-brand-500 transition group-hover:scale-110" />
                    <p className="mt-3 font-bold text-slate-900 dark:text-white">{s.label}</p>
                    <p className="mt-1 text-sm text-slate-500">{s.desc}</p>
                    <Badge color={s.color} className="mt-3">Demo amaçlı</Badge>
                  </button>
                ))}
                <p className="text-xs text-slate-500 sm:col-span-2">
                  Örnek sesler formant sentezi ile üretilmiş yapay "aaa" sesleridir, hasta kaydı değildir (temiz ses 1. projeden, titrek ses <code>scripts/make-sample.mjs</code> ile). Uygulamayı mikrofonsuz denemek içindir.
                </p>
              </motion.div>
            )}

            {/* ---------- Geri sayım ---------- */}
            {phase === 'countdown' && (
              <motion.div key="cd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid place-items-center py-16">
                <AnimatePresence mode="popLayout">
                  <motion.span key={count} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} className="text-gradient text-9xl font-black">
                    {count}
                  </motion.span>
                </AnimatePresence>
                <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">Derin bir nefes alın…</p>
              </motion.div>
            )}

            {/* ---------- Kayıt ---------- */}
            {phase === 'recording' && (
              <motion.div key="rec" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-4">
                <div className="relative grid size-40 place-items-center">
                  <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
                    <circle cx="60" cy="60" r="54" fill="none" strokeWidth="8" className="stroke-slate-200 dark:stroke-slate-800" />
                    <circle cx="60" cy="60" r="54" fill="none" strokeWidth="8" stroke="url(#recg)" strokeLinecap="round" strokeDasharray={339.3} strokeDashoffset={339.3 * (1 - progress)} />
                    <defs>
                      <linearGradient id="recg">
                        <stop offset="0" stopColor="#6366f1" />
                        <stop offset="1" stopColor="#14b8a6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="text-center">
                    <span className="mx-auto mb-1 block size-3 animate-pulse rounded-full bg-rose-500" />
                    <p className="text-3xl font-black text-slate-900 tabular-nums dark:text-white">{num(seconds - elapsed)}</p>
                    <p className="text-xs font-semibold text-slate-500">saniye</p>
                  </div>
                </div>
                <p className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">"Aaaaaaaa…"</p>
                <canvas ref={canvasRef} width={720} height={140} className="mt-4 h-28 w-full rounded-2xl bg-slate-50 dark:bg-slate-950/60" aria-label="Canlı ses dalgası" />
                <div className="mt-4 grid w-full grid-cols-2 gap-3 text-center">
                  <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-500">Anlık perde</p>
                    <p className="font-mono text-xl font-bold text-brand-600 dark:text-brand-300">{live.f0 ? `${num(live.f0, 0)} Hz` : '—'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-500">Ses seviyesi</p>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div className={cx('h-full rounded-full transition-all', live.rms > 0.5 ? 'bg-rose-500' : live.rms > 0.03 ? 'bg-emerald-500' : 'bg-amber-400')} style={{ width: `${Math.min(100, live.rms * 250)}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{live.rms > 0.5 ? 'Çok yüksek' : live.rms > 0.03 ? 'İyi' : 'Biraz daha yüksek'}</p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" icon={Square} className="mt-5" onClick={finishRecording}>
                  Erken bitir
                </Button>
              </motion.div>
            )}

            {/* ---------- Önizleme ---------- */}
            {phase === 'review' && audio && (
              <motion.div key="review" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-3">
                  <FileAudio className="size-6 text-brand-500" />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{audio.label}</p>
                    <p className="text-xs text-slate-500">
                      {num(audio.quality.duration)} sn · 16 kHz mono · tepe seviye %{Math.round(audio.quality.peak * 100)}
                    </p>
                  </div>
                </div>
                <StaticWaveform samples={audio.samples} className="mt-4" />
                <audio controls src={audio.url} className="mt-4 w-full" />
                {audio.quality.warnings.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {audio.quality.warnings.map((w) => (
                      <p key={w} className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                        <AlertCircle className="size-4.5 shrink-0" /> {w}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <CheckCircle2 className="size-4.5" /> Kayıt kalitesi analiz için uygun görünüyor.
                  </p>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  {/* Ses hazır olunca odak birincil düğmeye geçer (tur 5, bulgu 5). Effect yerine bağlanma anında:
                      AnimatePresence çıkış animasyonu bitene kadar düğme DOM'da olmuyor */}
                  <Button ref={focusOnMount} icon={Wand2} onClick={analyze} size="lg">
                    Yapay Zeka ile Analiz Et
                  </Button>
                  <Button variant="secondary" icon={RotateCcw} onClick={reset} size="lg">
                    Tekrar kaydet
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ---------- Analiz ---------- */}
            {phase === 'analyzing' && (
              <motion.div key="an" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-6">
                <div className="mx-auto mb-8 grid size-24 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-teal-500 text-white shadow-2xl shadow-brand-600/40">
                  <Sparkles className="size-10 animate-pulse" />
                </div>
                <ol className="mx-auto max-w-md space-y-3">
                  {ANALYSIS_STEPS.map((s, i) => (
                    <motion.li key={s} initial={{ opacity: 0, x: -10 }} animate={{ opacity: i <= step ? 1 : 0.35, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 text-sm font-medium">
                      {i < step ? <CheckCircle2 className="size-5 text-emerald-500" /> : i === step ? <Loader2 className="size-5 animate-spin text-brand-500" /> : <span className="size-5 rounded-full border-2 border-slate-300 dark:border-slate-600" />}
                      {s}
                    </motion.li>
                  ))}
                </ol>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="sr-only" role="status" aria-live="polite">
            {statusText}
          </p>
          {phase === 'error' && error && (
            <p role="alert" className="mt-4 flex gap-2 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle className="size-4.5 shrink-0" /> {error}
            </p>
          )}
        </div>
      </Card>

      {/* Sağ: ipuçları */}
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <h3 className="mb-3 font-bold text-slate-900 dark:text-white">İyi bir kayıt için</h3>
          <ul className="space-y-3">
            {TIPS.map((t, i) => (
              <li key={t} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{i + 1}</span>
                {t}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="bg-gradient-to-br from-brand-600 to-violet-700 text-white dark:from-brand-700 dark:to-violet-900">
          <h3 className="font-bold">Gizliliğiniz korunur</h3>
          <p className="mt-2 text-sm text-white/85">
            Ses kaydınız hiçbir sunucuya gönderilmez. Analiz, bilgisayarınızdaki tarayıcının içinde çalışan yapay zeka modeliyle yapılır. Ses dosyası saklanmaz; yalnızca
            sayısal ölçümler cihazınıza kaydedilir.
          </p>
        </Card>
      </div>
    </div>
  )
}
