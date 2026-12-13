import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Hand, Info, Keyboard, Play, RotateCcw, Timer, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { tappingScore } from '../../lib/scoring'
import { TAP_DURATION_MS, computeTappingMetrics, tapIntervals, MIN_TAPS } from '../../lib/tapping'
import { Badge, Button, Card, Segmented } from '../ui/ui'
import { cx } from '../../lib/cx'
import { num } from '../../lib/format'

const KEY_SIDE = { f: 'L', j: 'R' }
const RING = 2 * Math.PI * 54
const DEBOUNCE_MS = 35 // aynı hedefte bundan kısa aralıklı vuruşlar donanım sıçraması sayılır
const RHYTHM_WINDOW_MS = 2000

const TIPS = [
  'Tek elinizin işaret parmağını kullanın; diğer elinizi masada sabit tutun.',
  'İki hedefe sırayla (sol, sağ, sol, sağ…) dokunun; aynı hedefe art arda vurmayın.',
  'Hızlı olun ama ritminizi bozmayın: düzenli ve kesintisiz vuruş en iyisidir.',
  'Her denemede aynı cihazı ve aynı yöntemi (fare / dokunmatik / klavye) kullanın.',
]

/** Olayın yüksek çözünürlüklü zaman damgasını (performance.now ile aynı ölçek) güvenle döndürür. */
function eventTime(e) {
  const now = performance.now()
  const ts = e?.timeStamp
  return ts > 0 && Math.abs(now - ts) < 1000 ? ts : now
}

/**
 * Büyük, yuvarlak vuruş hedefi: basılınca küçülür, halka (ripple) yayar; sıradaki hedef vurgulanır.
 * @param {{ side: 'L'|'R', label: string, keyHint: string, active: boolean, next: boolean, pressed: boolean, ripples: number[], onDown: Function, onUp: Function }} props
 */
function Target({ side, label, keyHint, active, next, pressed, ripples, onDown, onUp }) {
  const color = side === 'L' ? 'from-brand-500 to-violet-600' : 'from-teal-500 to-emerald-600'
  return (
    <motion.button
      type="button"
      aria-label={`${label} hedef (${keyHint} tuşu)`}
      disabled={!active}
      onPointerDown={(e) => onDown(side, e)}
      onPointerUp={() => onUp(side)}
      onPointerLeave={() => onUp(side)}
      onPointerCancel={() => onUp(side)}
      onContextMenu={(e) => e.preventDefault()}
      animate={{ scale: pressed ? 0.88 : next ? 1.04 : 1 }}
      transition={{ type: 'spring', stiffness: 700, damping: 22 }}
      style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', WebkitTouchCallout: 'none' }}
      className={cx(
        'relative grid aspect-square w-full max-w-52 cursor-pointer touch-manipulation place-items-center overflow-visible rounded-full bg-gradient-to-br text-white shadow-2xl outline-none select-none disabled:cursor-default',
        color,
        side === 'L' ? 'shadow-brand-600/30' : 'shadow-teal-600/30',
        !active && 'opacity-60 saturate-50',
      )}
    >
      {/* Sıradaki hedef halkası */}
      <AnimatePresence>
        {active && next && (
          <motion.span
            key="next"
            className={cx('pointer-events-none absolute -inset-3 rounded-full border-4', side === 'L' ? 'border-brand-400/70' : 'border-teal-400/70')}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: [0.9, 0.4, 0.9], scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ opacity: { duration: 1.2, repeat: Infinity }, scale: { duration: 0.2 } }}
          />
        )}
      </AnimatePresence>
      {/* Dokunma dalgaları */}
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
        {ripples.map((id) => (
          <motion.span
            key={id}
            className="absolute inset-0 rounded-full bg-white"
            initial={{ scale: 0.2, opacity: 0.55 }}
            animate={{ scale: 1.4, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        ))}
      </span>
      <span className="pointer-events-none relative flex flex-col items-center">
        <span className="text-2xl font-black tracking-tight sm:text-3xl">{label}</span>
        <span className="mt-2 rounded-lg bg-white/20 px-2 py-0.5 font-mono text-xs font-bold">{keyHint}</span>
      </span>
    </motion.button>
  )
}

/**
 * Dijital dönüşümlü parmak vurma testi (bradikinezi taraması).
 * 3-2-1 geri sayımdan sonra 15 sn boyunca iki hedefe sırayla vurulur; süre bitince metrikler hesaplanır.
 * @param {{ onComplete: (tapping: { score: number, metrics: object, intervals: number[], hand: 'sağ'|'sol' }) => void }} props
 */
export default function TappingTest({ onComplete }) {
  const [hand, setHand] = useState('sağ')
  const [phase, setPhase] = useState('idle') // idle | countdown | running | done
  const [count, setCount] = useState(3)
  const [elapsed, setElapsed] = useState(0)
  const [tapCount, setTapCount] = useState(0)
  const [errorCount, setErrorCount] = useState(0)
  const [rhythm, setRhythm] = useState(0)
  const [next, setNext] = useState('L')
  const [pressed, setPressed] = useState({ L: false, R: false })
  const [ripples, setRipples] = useState({ L: [], R: [] })

  const tapsRef = useRef([])
  const inputsRef = useRef({}) // girdi yöntemi başına vuruş sayısı
  const [notice, setNotice] = useState(null)
  const startRef = useRef(0)
  const lastRef = useRef({ L: -Infinity, R: -Infinity })
  const rafRef = useRef(0)
  const timersRef = useRef([])
  const phaseRef = useRef('idle')
  const handRef = useRef(hand)
  const onCompleteRef = useRef(onComplete)
  const rippleId = useRef(0)

  useEffect(() => {
    handRef.current = hand
    onCompleteRef.current = onComplete
  })

  const go = useCallback((p) => {
    phaseRef.current = p
    setPhase(p)
  }, [])

  const clearTimers = () => {
    cancelAnimationFrame(rafRef.current)
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }

  // Bileşen kaldırılırken tüm zamanlayıcıları temizle
  useEffect(() => {
    const timers = timersRef
    const raf = rafRef
    return () => {
      cancelAnimationFrame(raf.current)
      timers.current.forEach(clearTimeout)
      timers.current = []
      phaseRef.current = 'idle'
    }
  }, [])

  /** Süre dolduğunda metrikleri hesaplar ve sonucu üst bileşene iletir. */
  const finish = useCallback(() => {
    if (phaseRef.current !== 'running') return
    cancelAnimationFrame(rafRef.current)
    go('done')
    setElapsed(TAP_DURATION_MS)
    setPressed({ L: false, R: false })
    const taps = tapsRef.current.filter((p) => p.t <= TAP_DURATION_MS)
    if (taps.length < MIN_TAPS) {
      // Yetersiz veri: skor üretmek yerine kullanıcıyı tekrar denemeye yönlendir
      go('idle')
      setElapsed(0)
      setNotice(`Yalnızca ${taps.length} vuruş kaydedildi; değerlendirme için en az ${MIN_TAPS} vuruş gerekli. Lütfen tekrar deneyin.`)
      return
    }
    const metrics = computeTappingMetrics(taps, TAP_DURATION_MS)
    // En çok kullanılan girdi yöntemi kaydedilir: fare, dokunmatik ve klavye farklı hızlar verir
    const input = Object.entries(inputsRef.current).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    const score = tappingScore(metrics, input)
    const intervals = tapIntervals(taps)
      .map((v) => Math.round(v))
      .slice(0, 300)
    const id = setTimeout(() => onCompleteRef.current?.({ score, metrics, intervals, hand: handRef.current, input }), 900)
    timersRef.current.push(id)
  }, [go])

  /** HUD döngüsünü başlatır: kalan süre ve anlık ritim her karede güncellenir. */
  const runLoop = useCallback(() => {
    const frame = () => {
      const el = performance.now() - startRef.current
      if (el >= TAP_DURATION_MS) {
        finish()
        return
      }
      setElapsed(el)
      const taps = tapsRef.current
      let recent = 0
      for (let i = taps.length - 1; i >= 0 && taps[i].t > el - RHYTHM_WINDOW_MS; i--) recent++
      const win = Math.min(RHYTHM_WINDOW_MS, Math.max(el, 500)) / 1000
      setRhythm(recent / win)
      rafRef.current = requestAnimationFrame(frame)
    }
    rafRef.current = requestAnimationFrame(frame)
  }, [finish])

  /** Tek bir vuruşu kaydeder (fare, dokunmatik veya klavye). */
  const registerTap = useCallback((side, time, input) => {
    if (phaseRef.current !== 'running') return
    const t = time - startRef.current
    if (t < 0 || t > TAP_DURATION_MS) return
    if (time - lastRef.current[side] < DEBOUNCE_MS) return
    lastRef.current[side] = time
    const taps = tapsRef.current
    const prev = taps[taps.length - 1]
    taps.push({ t, side })
    inputsRef.current[input] = (inputsRef.current[input] ?? 0) + 1
    setTapCount(taps.length)
    if (prev && prev.side === side) setErrorCount((c) => c + 1)
    setNext(side === 'L' ? 'R' : 'L')
    const id = ++rippleId.current
    setRipples((r) => ({ ...r, [side]: [...r[side], id].slice(-4) }))
  }, [])

  const onDown = useCallback(
    (side, e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      e.preventDefault() // metin seçimini ve odak kaymasını engelle
      setPressed((p) => ({ ...p, [side]: true }))
      registerTap(side, eventTime(e), e.pointerType || 'mouse')
    },
    [registerTap],
  )
  const onUp = useCallback((side) => setPressed((p) => (p[side] ? { ...p, [side]: false } : p)), [])

  // Klavye: F = sol hedef, J = sağ hedef (tuş tekrarı yok sayılır)
  useEffect(() => {
    if (phase !== 'running') return
    const down = (e) => {
      const side = KEY_SIDE[e.key?.toLowerCase()]
      if (!side || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      if (e.repeat) return
      setPressed((p) => ({ ...p, [side]: true }))
      registerTap(side, eventTime(e), 'keyboard')
    }
    const up = (e) => {
      const side = KEY_SIDE[e.key?.toLowerCase()]
      if (side) onUp(side)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [phase, registerTap, onUp])

  const start = () => {
    setNotice(null)
    clearTimers()
    tapsRef.current = []
    inputsRef.current = {}
    lastRef.current = { L: -Infinity, R: -Infinity }
    setTapCount(0)
    setErrorCount(0)
    setRhythm(0)
    setElapsed(0)
    setNext('L')
    setRipples({ L: [], R: [] })
    setPressed({ L: false, R: false })
    setCount(3)
    go('countdown')
    for (let n = 2; n >= 1; n--) timersRef.current.push(setTimeout(() => setCount(n), (3 - n) * 800))
    timersRef.current.push(
      setTimeout(() => {
        startRef.current = performance.now()
        go('running')
        runLoop()
      }, 3 * 800),
    )
  }

  const cancel = () => {
    clearTimers()
    go('idle')
    setElapsed(0)
    setPressed({ L: false, R: false })
  }

  const running = phase === 'running'
  const remaining = Math.max(0, (TAP_DURATION_MS - elapsed) / 1000)
  const progress = Math.min(1, elapsed / TAP_DURATION_MS)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Sol: test alanı */}
      <Card className="relative overflow-hidden select-none lg:col-span-3">
        <div className="grid-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="relative">
          <AnimatePresence mode="wait">
            {/* ---------- Başlangıç ---------- */}
            {phase === 'idle' && (
              <motion.div key="idle" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-4 text-center">
                <Segmented
                  label="Vuruş yapılan el"
                  value={hand}
                  onChange={setHand}
                  options={[
                    { value: 'sağ', label: 'Sağ el' },
                    { value: 'sol', label: 'Sol el' },
                  ]}
                />
                <div className="mt-8 flex items-center gap-6 sm:gap-10" aria-hidden>
                  {['L', 'R'].map((s, i) => (
                    <motion.span
                      key={s}
                      className={cx('grid size-20 place-items-center rounded-full bg-gradient-to-br text-white shadow-xl sm:size-24', s === 'L' ? 'from-brand-500 to-violet-600' : 'from-teal-500 to-emerald-600')}
                      animate={{ scale: [1, 0.86, 1] }}
                      transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 0.5, delay: i * 0.5 }}
                    >
                      <Hand className="size-8" />
                    </motion.span>
                  ))}
                </div>
                {notice && (
                  <p role="alert" className="mt-6 max-w-md rounded-2xl bg-amber-50 p-3 text-sm font-medium text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                    {notice}
                  </p>
                )}
                <p className="mt-6 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Tek elinizin işaret parmağıyla iki hedefe sırayla, olabildiğince hızlı ve düzenli dokunun. Klavyede <kbd className="rounded bg-slate-100 px-1.5 font-mono font-bold dark:bg-slate-800">F</kbd> ve{' '}
                  <kbd className="rounded bg-slate-100 px-1.5 font-mono font-bold dark:bg-slate-800">J</kbd> tuşlarını da kullanabilirsiniz: tek elin işaret parmağıyla iki tuş arasında gidip gelin, iki elle basmayın. Klavyede vuruş sayısı skora katılmaz (yalnızca ritim, yorulma ve hatalar).
                </p>
                <Button size="lg" icon={Play} className="mt-6" onClick={start}>
                  Teste başla ({TAP_DURATION_MS / 1000} sn)
                </Button>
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
                <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">
                  {hand === 'sağ' ? 'Sağ' : 'Sol'} elinizin işaret parmağını hazırlayın…
                </p>
              </motion.div>
            )}

            {/* ---------- Test / bitiş ---------- */}
            {(phase === 'running' || phase === 'done') && (
              <motion.div key="run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
                {/* HUD */}
                <div className="grid w-full grid-cols-3 items-center gap-3">
                  <div className="rounded-2xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-500">Vuruş</p>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.p
                        key={tapCount}
                        initial={{ y: -8, opacity: 0, scale: 1.2 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        exit={{ y: 8, opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="font-mono text-2xl font-black text-slate-900 tabular-nums dark:text-white"
                      >
                        {tapCount}
                      </motion.p>
                    </AnimatePresence>
                    {errorCount > 0 && <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">{errorCount} sıra hatası</p>}
                  </div>

                  <div className="relative mx-auto grid size-28 place-items-center">
                    <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
                      <circle cx="60" cy="60" r="54" fill="none" strokeWidth="8" className="stroke-slate-200 dark:stroke-slate-800" />
                      <circle cx="60" cy="60" r="54" fill="none" strokeWidth="8" stroke="url(#tapg)" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * progress} />
                      <defs>
                        <linearGradient id="tapg">
                          <stop offset="0" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#14b8a6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    {phase === 'done' ? (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}>
                        <CheckCircle2 className="size-10 text-emerald-500" />
                      </motion.span>
                    ) : (
                      <div className="text-center">
                        <p className="text-2xl font-black text-slate-900 tabular-nums dark:text-white">{num(remaining)}</p>
                        <p className="text-[11px] font-semibold text-slate-500">saniye</p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-500">Ritim</p>
                    <p className="font-mono text-2xl font-black text-brand-600 tabular-nums dark:text-brand-300">{num(rhythm)}</p>
                    <p className="text-[11px] text-slate-500">vuruş/sn</p>
                  </div>
                </div>

                {/* Hedefler */}
                <div className="mt-8 grid w-full grid-cols-2 place-items-center gap-6 px-2 sm:gap-12">
                  <Target side="L" label="Sol" keyHint="F" active={running} next={next === 'L'} pressed={pressed.L} ripples={ripples.L} onDown={onDown} onUp={onUp} />
                  <Target side="R" label="Sağ" keyHint="J" active={running} next={next === 'R'} pressed={pressed.R} ripples={ripples.R} onDown={onDown} onUp={onUp} />
                </div>

                <div className="mt-8 h-9">
                  {phase === 'done' ? (
                    <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Süre doldu! Sonuçlar hesaplanıyor…
                    </motion.p>
                  ) : (
                    <Button variant="ghost" size="sm" icon={RotateCcw} onClick={cancel}>
                      İptal et ve baştan başla
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Card>

      {/* Sağ: ipuçları ve not */}
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <h3 className="mb-3 font-bold text-slate-900 dark:text-white">Nasıl yapılır?</h3>
          <ul className="space-y-3">
            {TIPS.map((t, i) => (
              <li key={t} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{i + 1}</span>
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge color="brand">
              <Timer className="size-3.5" /> {TAP_DURATION_MS / 1000} saniye
            </Badge>
            <Badge color="teal">
              <Keyboard className="size-3.5" /> F / J tuşları
            </Badge>
            <Badge color="violet">
              <Zap className="size-3.5" /> Hız · ritim · yorulma
            </Badge>
          </div>
        </Card>
        <div className="flex gap-3 rounded-2xl bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <Info className="mt-0.5 size-4.5 shrink-0" />
          <p>
            Bu test, nöroloji muayenesindeki parmak vurma testinin <strong>sezgisel dijital bir uyarlamasıdır</strong> ve klinik olarak doğrulanmamıştır. Fare, dokunmatik ekran ve
            klavye farklı vuruş sayıları verir; sonuçları karşılaştırabilmek için her seferinde <strong>aynı cihazı ve aynı eli</strong> kullanın.
          </p>
        </div>
      </div>
    </div>
  )
}
