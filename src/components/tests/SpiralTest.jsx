import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Eraser, Hand, Info, PenLine, Timer, Wand2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SPIRAL_TEMPLATE, analyzeSpiral, spiralTemplatePoints, spiralTurns } from '../../lib/spiral'
import { Badge, Button, Card, Progress, Segmented } from '../ui/ui'
import { cx } from '../../lib/cx'
import { num } from '../../lib/format'

const MIN_POINTS = 60
const MIN_TURNS = 1.5

const STEPS = [
  'Çizim yaptığınız elinizi seçin. Kolunuzu masaya dayamayın, bileğinizi serbest bırakın.',
  'Ortadaki mor noktadan başlayın ve kesikli spiralin üzerinden dışarı doğru ilerleyin.',
  'Acele etmeden, kendi doğal hızınızda ve mümkünse kalemi/parmağı kaldırmadan çizin.',
  'Spiralin sonuna geldiğinizde "Bitir ve Değerlendir" düğmesine basın.',
]

const EMPTY_STATS = { points: 0, duration: 0, turns: 0, lifts: 0 }

const isDark = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

/** Kullanıcı çizgisinin renk geçişi (bileşenin durumuna bağlı değil). */
const strokeStyle = (ctx, size) => {
  const c = size / 2
  const g = ctx.createRadialGradient(c, c, 0, c, c, size * SPIRAL_TEMPLATE.maxRadius)
  g.addColorStop(0, '#6366f1')
  g.addColorStop(0.55, '#a855f7')
  g.addColorStop(1, '#14b8a6')
  return g
}

/**
 * Spiral çizim testi: kullanıcı ekrandaki Arşimet spiralini merkezden dışarı doğru izler.
 * Fare, dokunmatik ekran ve kalem (Pointer Events) desteklenir. Çizim bitince metrikler hesaplanır.
 * @param {{ onComplete: (spiral: object) => void }} props
 */
export default function SpiralTest({ onComplete }) {
  const [hand, setHand] = useState('sağ')
  const inputRef = useRef('mouse') // fare / dokunmatik / kalem: sonuçlar yalnızca aynı girdiyle karşılaştırılabilir
  const [stats, setStats] = useState(EMPTY_STATS)
  const [drawing, setDrawing] = useState(false)
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const pointsRef = useRef([]) // { x, y, t, s } normalize koordinatlar
  const strokeRef = useRef(-1) // geçerli çizgi (stroke) numarası
  const activeRef = useRef(false)
  const sizeRef = useRef(0) // tuvalin CSS piksel boyutu
  const lastStatRef = useRef(0)

  /* ---------------- Tuval çizimi */

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    const size = sizeRef.current
    if (!canvas || !size) return
    const dpr = window.devicePixelRatio || 1
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size, size)
    const dark = isDark()

    // Şablon spiral: geniş soluk bant + kesikli kılavuz çizgi
    const tpl = spiralTemplatePoints({ steps: 540 })
    const tracePath = () => {
      ctx.beginPath()
      tpl.forEach(([x, y], i) => (i ? ctx.lineTo(x * size, y * size) : ctx.moveTo(x * size, y * size)))
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    tracePath()
    ctx.setLineDash([])
    ctx.lineWidth = Math.max(10, size * 0.03)
    ctx.strokeStyle = dark ? 'rgba(129,140,248,0.10)' : 'rgba(99,102,241,0.08)'
    ctx.stroke()
    tracePath()
    ctx.setLineDash([6, 7])
    ctx.lineWidth = 1.5
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.45)' : 'rgba(100,116,139,0.45)'
    ctx.stroke()
    ctx.setLineDash([])

    // Başlangıç noktası
    const c = size / 2
    ctx.beginPath()
    ctx.arc(c, c, 11, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(99,102,241,0.18)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(c, c, 5, 0, Math.PI * 2)
    ctx.fillStyle = '#6366f1'
    ctx.fill()

    // Kullanıcının çizgileri
    const pts = pointsRef.current
    ctx.strokeStyle = strokeStyle(ctx, size)
    ctx.lineWidth = 3.5
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const prev = pts[i - 1]
      if (!prev || prev.s !== p.s) {
        if (i) ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(p.x * size, p.y * size)
        ctx.lineTo(p.x * size + 0.01, p.y * size)
      } else ctx.lineTo(p.x * size, p.y * size)
    }
    if (pts.length) ctx.stroke()
  }, [])

  // Kare tuvali kapsayıcının genişliğine uydur (devicePixelRatio ile keskin çizim)
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const fit = () => {
      const size = Math.round(wrap.clientWidth)
      if (!size) return
      const dpr = window.devicePixelRatio || 1
      sizeRef.current = size
      canvas.width = Math.round(size * dpr)
      canvas.height = Math.round(size * dpr)
      canvas.style.width = `${size}px`
      canvas.style.height = `${size}px`
      redraw()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(wrap)
    // Tema (açık/koyu) değişince yeniden çiz
    const mo = new MutationObserver(redraw)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [redraw])

  /* ---------------- İstatistikler */
  const updateStats = useCallback((force) => {
    const now = performance.now()
    if (!force && now - lastStatRef.current < 100) return
    lastStatRef.current = now
    const pts = pointsRef.current
    setStats({
      points: pts.length,
      duration: pts.length > 1 ? (pts[pts.length - 1].t - pts[0].t) / 1000 : 0,
      turns: spiralTurns(pts),
      lifts: Math.max(0, strokeRef.current),
    })
  }, [])

  /* ---------------- Pointer olayları */
  const toPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      t: e.timeStamp > 0 ? e.timeStamp : performance.now(),
      s: strokeRef.current,
    }
  }

  const drawSegment = (a, b) => {
    const canvas = canvasRef.current
    const size = sizeRef.current
    const ctx = canvas.getContext('2d')
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.5
    ctx.strokeStyle = strokeStyle(ctx, size)
    ctx.beginPath()
    ctx.moveTo(a.x * size, a.y * size)
    ctx.lineTo(b.x * size + (a === b ? 0.01 : 0), b.y * size)
    ctx.stroke()
  }

  const onPointerDown = (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    activeRef.current = true
    inputRef.current = e.pointerType || 'mouse'
    setDrawing(true)
    strokeRef.current += 1
    const p = toPoint(e)
    pointsRef.current.push(p)
    drawSegment(p, p)
    updateStats(true)
  }

  const onPointerMove = (e) => {
    if (!activeRef.current || !e.isPrimary) return
    e.preventDefault()
    const pts = pointsRef.current
    const prev = pts[pts.length - 1]
    const p = toPoint(e)
    // Yarım pikselden kısa hareketleri atla (yinelenen olaylar)
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) * sizeRef.current < 0.5) return
    pts.push(p)
    drawSegment(prev ?? p, p)
    updateStats(false)
  }

  const onPointerUp = (e) => {
    if (!activeRef.current || !e.isPrimary) return
    activeRef.current = false
    setDrawing(false)
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    updateStats(true)
  }

  const clear = () => {
    pointsRef.current = []
    strokeRef.current = -1
    activeRef.current = false
    setDrawing(false)
    setStats(EMPTY_STATS)
    redraw()
  }

  const ready = stats.points >= MIN_POINTS && stats.turns >= MIN_TURNS

  const finish = () => {
    if (!ready) return
    const result = analyzeSpiral(pointsRef.current)
    onComplete({ ...result, hand, input: inputRef.current })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Sol: çizim alanı */}
      <Card className="relative overflow-hidden lg:col-span-3">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Çizim yapılan el"
            value={hand}
            onChange={setHand}
            options={[
              { value: 'sağ', label: 'Sağ el' },
              { value: 'sol', label: 'Sol el' },
            ]}
          />
          <AnimatePresence mode="wait">
            {ready ? (
              <motion.span key="ok" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <Badge color="emerald">
                  <CheckCircle2 className="size-3.5" /> Değerlendirmeye hazır
                </Badge>
              </motion.span>
            ) : (
              <motion.span key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Badge color={drawing ? 'brand' : 'slate'}>
                  <PenLine className="size-3.5" /> {drawing ? 'Çiziliyor…' : stats.points ? 'Devam edin' : 'Merkezden başlayın'}
                </Badge>
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div ref={wrapRef} className="relative mx-auto w-full max-w-[560px]">
          <div className="grid-dots pointer-events-none absolute inset-0 rounded-3xl opacity-40" aria-hidden />
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className={cx(
              'relative block aspect-square w-full cursor-crosshair touch-none rounded-3xl border border-slate-200 bg-white/70 select-none dark:border-slate-800 dark:bg-slate-950/50',
              drawing && 'ring-4 ring-brand-500/15',
            )}
            role="img"
            aria-label="Spiral çizim alanı. Ortadaki noktadan başlayarak kesikli spirali dışarı doğru izleyin."
            aria-describedby="spiral-isaretci-notu"
          />
          <p id="spiral-isaretci-notu" className="sr-only">
            Bu test fare, dokunmatik ekran ya da kalem gerektirir; klavyeyle yapılamaz. Yapamıyorsanız atlayabilirsiniz: birleşik skor eksik testin ağırlığını diğer
            testlere dağıtır.
          </p>
          {!stats.points && (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-500"
            >
              Mor noktadan başlayıp spirali dışarı doğru izleyin
            </motion.p>
          )}
        </div>

        {/* Canlı istatistikler */}
        <div className="mx-auto mt-5 grid max-w-[560px] grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-500">
              <Timer className="size-3.5" /> Süre
            </p>
            <p className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">{num(stats.duration)} sn</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-xs font-semibold text-slate-500">Nokta sayısı</p>
            <p className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">{stats.points}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-xs font-semibold text-slate-500">Kalem kaldırma</p>
            <p className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">{stats.lifts}</p>
          </div>
        </div>

        <div className="mx-auto mt-4 max-w-[560px]">
          <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-500">
            <span>Kapsanan tur</span>
            <span className="tabular-nums">
              {num(stats.turns)} / {SPIRAL_TEMPLATE.turns}
            </span>
          </div>
          <Progress value={(stats.turns / SPIRAL_TEMPLATE.turns) * 100} color={ready ? 'from-emerald-500 to-teal-500' : 'from-brand-500 to-violet-500'} />
        </div>

        <div className="mx-auto mt-6 flex max-w-[560px] flex-wrap gap-3">
          <Button icon={Wand2} size="lg" onClick={finish} disabled={!ready}>
            Bitir ve Değerlendir
          </Button>
          <Button variant="secondary" icon={Eraser} size="lg" onClick={clear} disabled={!stats.points}>
            Temizle
          </Button>
        </div>
        {!ready && stats.points > 0 && !drawing && (
          <p className="mx-auto mt-3 max-w-[560px] text-xs text-slate-500 dark:text-slate-400">
            Değerlendirme için en az {MIN_TURNS.toLocaleString('tr-TR')} tur ve {MIN_POINTS} nokta gerekir.
          </p>
        )}
      </Card>

      {/* Sağ: yönergeler */}
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Hand className="size-4.5 text-brand-500" /> Nasıl çizilir?
          </h3>
          <ul className="space-y-3">
            {STEPS.map((t, i) => (
              <li key={t} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{i + 1}</span>
                {t}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="bg-gradient-to-br from-brand-600 to-violet-700 text-white dark:from-brand-700 dark:to-violet-900">
          <h3 className="font-bold">Neyi ölçüyoruz?</h3>
          <p className="mt-2 text-sm text-white/85">
            Nörologların kullandığı klasik spiral testinin dijital bir uyarlamasıdır. Çiziminizin, ona en iyi uyan düzgün spiralden <strong>sapması</strong>, çizgideki ince{' '}
            <strong>titreme</strong> ve çizim <strong>hızınızın düzensizliği</strong> hesaplanır.
          </p>
        </Card>
        <div className="flex gap-3 rounded-2xl bg-slate-100 p-4 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Bu test basitleştirilmiş, sezgisel (heuristic) bir dijital sürümdür ve <strong>klinik olarak doğrulanmamıştır</strong>. Sonuçlar fare, dokunmatik ekran veya
            kalem kullanımına ve ekran boyutuna göre değişebilir.
          </p>
        </div>
      </div>
    </div>
  )
}
