import { AnimatePresence, animate, motion, useInView, useMotionValue, useTransform } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../../lib/cx'
import { levelOf } from '../../lib/scoring'


/* ---------------------------------------------------------------- Button */
const BTN_VARIANTS = {
  primary:
    'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow-lg shadow-brand-600/25 hover:shadow-brand-600/40 hover:brightness-110',
  secondary:
    'bg-white text-slate-800 border border-slate-200 hover:border-brand-300 hover:bg-brand-50 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800',
  ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-lg shadow-rose-600/20',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20',
}
const BTN_SIZES = { sm: 'px-3 py-1.5 text-sm gap-1.5', md: 'px-5 py-2.5 text-sm gap-2', lg: 'px-7 py-3.5 text-base gap-2.5' }

export function Button({ as, to, href, variant = 'primary', size = 'md', className, icon: Icon, iconRight: IconRight, children, ...rest }) {
  const cls = cx(
    'inline-flex items-center justify-center rounded-2xl font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
    BTN_VARIANTS[variant],
    BTN_SIZES[size],
    className,
  )
  const inner = (
    <>
      {Icon && <Icon className="size-4.5 shrink-0" aria-hidden />}
      {children}
      {IconRight && <IconRight className="size-4.5 shrink-0" aria-hidden />}
    </>
  )
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>
  if (href) return <a href={href} className={cls} {...rest}>{inner}</a>
  const Comp = as ?? 'button'
  return <Comp type={Comp === 'button' ? 'button' : undefined} className={cls} {...rest}>{inner}</Comp>
}

/* ---------------------------------------------------------------- Card */
export function Card({ className, children, hover, ...rest }) {
  return (
    <div className={cx('card p-6', hover && 'transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardTitle({ icon: Icon, children, action, sub }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
            <Icon className="size-4.5" aria-hidden />
          </span>
        )}
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white">{children}</h3>
          {sub && <p className="text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/* ---------------------------------------------------------------- Badge */
const BADGE = {
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  brand: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  rose: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  teal: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
}
export function Badge({ color = 'slate', className, children, ...rest }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', BADGE[color], className)} {...rest}>
      {children}
    </span>
  )
}

export function RiskBadge({ score }) {
  const l = levelOf(score)
  return <Badge color={l.tw}>{l.label} · {score}</Badge>
}

/* ---------------------------------------------------------------- PageHeader */
export function PageHeader({ eyebrow, title, children, icon: Icon, actions }) {
  return (
    <header className="relative mb-10">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
        {eyebrow && (
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold tracking-wide text-brand-700 uppercase dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            {Icon && <Icon className="size-3.5" aria-hidden />}
            {eyebrow}
          </p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">{title}</h1>
            {children && <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">{children}</p>}
          </div>
          {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
        </div>
      </motion.div>
    </header>
  )
}

/* ---------------------------------------------------------------- AnimatedNumber */
export function AnimatedNumber({ value, decimals = 0, duration = 1.2, suffix = '', prefix = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => `${prefix}${v.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`)
  useEffect(() => {
    if (!inView) return
    const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] })
    return () => c.stop()
  }, [inView, value, duration, mv])
  return <motion.span ref={ref}>{text}</motion.span>
}

/* ---------------------------------------------------------------- StatCard */
export function StatCard({ icon: Icon, label, value, decimals, suffix, hint, color = 'brand' }) {
  const colors = {
    brand: 'from-brand-500 to-violet-500',
    teal: 'from-teal-500 to-emerald-500',
    amber: 'from-amber-500 to-orange-500',
    rose: 'from-rose-500 to-pink-500',
  }
  return (
    <Card className="relative overflow-hidden p-5">
      <div className={cx('absolute -top-8 -right-8 size-24 rounded-full bg-gradient-to-br opacity-15 blur-xl', colors[color])} />
      <div className="flex items-center gap-3">
        {Icon && (
          <span className={cx('grid size-10 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg', colors[color])}>
            <Icon className="size-5" aria-hidden />
          </span>
        )}
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {typeof value === 'number' ? <AnimatedNumber value={value} decimals={decimals} suffix={suffix} /> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </Card>
  )
}

/* ---------------------------------------------------------------- RiskGauge */
/** Yarım daire biçiminde, animasyonlu risk göstergesi (0–100). */
export function RiskGauge({ score, size = 260, label = 'Risk skoru', sub }) {
  const id = useId()
  const r = 100
  const circ = Math.PI * r
  const level = levelOf(score)
  const angle = -90 + (score / 100) * 180
  return (
    <div className="relative mx-auto" style={{ width: size }} role="img" aria-label={`${label}: 100 üzerinden ${score}, ${level.label} seviye`}>
      <svg viewBox="-120 -115 240 135" className="w-full overflow-visible">
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`} fill="none" strokeWidth="18" strokeLinecap="round" className="stroke-slate-200 dark:stroke-slate-800" />
        <motion.path
          d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`}
          fill="none"
          stroke={`url(#g${id})`}
          strokeWidth="18"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - score / 100) }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        />
        {[0, 35, 60, 100].map((t) => {
          const a = Math.PI * (1 - t / 100)
          return (
            <text key={t} x={Math.cos(a) * 124} y={-Math.sin(a) * 124 + 4} textAnchor="middle" className="fill-slate-400 text-[9px] font-semibold">
              {t}
            </text>
          )
        })}
        {/* Framer Motion SVG öğelerini sınır kutusunun ortasından döndürür; görünmez alt yarı
            sayesinde kutunun ortası (0,0) olur ve ibre göbek etrafında döner */}
        <motion.g initial={{ rotate: -90 }} animate={{ rotate: angle }} transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}>
          <line x1="0" y1="0" x2="0" y2="78" stroke="transparent" strokeWidth="4" />
          <line x1="0" y1="0" x2="0" y2="-78" strokeWidth="4" strokeLinecap="round" className="stroke-slate-800 dark:stroke-white" />
        </motion.g>
        <circle r="9" className="fill-slate-800 dark:fill-white" />
      </svg>
      <div className="-mt-2 text-center">
        <p className="text-5xl font-extrabold tracking-tight" style={{ color: level.color }}>
          <AnimatedNumber value={score} duration={1.6} />
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
          {label} · <span style={{ color: level.color }}>{level.label}</span>
        </p>
        {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Progress */
export function Progress({ value, className, color = 'from-brand-500 to-violet-500' }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={cx('h-full rounded-full bg-gradient-to-r', color)} initial={{ width: 0 }} animate={{ width: `${Math.min(100, value)}%` }} transition={{ duration: 0.6 }} />
    </div>
  )
}

/* ---------------------------------------------------------------- Modal */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Erişilebilir iletişim kutusu: açılınca odağı içeri alır, Tab ile odak kutunun dışına çıkmaz,
 * Escape ile kapanır ve kapanınca odak, kutuyu açan öğeye geri döner.
 */
export function Modal({ open, onClose, title, children, footer }) {
  const boxRef = useRef(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    // Animasyon başladıktan sonra ilk odaklanabilir öğeye geç
    const t = setTimeout(() => {
      const first = boxRef.current?.querySelector('[data-autofocus]') ?? boxRef.current?.querySelector(FOCUSABLE)
      first?.focus()
    }, 30)
    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !boxRef.current) return
      const items = [...boxRef.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.div
            ref={boxRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="card relative w-full max-w-lg bg-white p-6 dark:bg-slate-900"
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 8 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white">
                {title}
              </h2>
              <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Kapat">
                <X className="size-5" />
              </button>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300">{children}</div>
            {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------------------------------------------------------------- Disclaimer */
export function Disclaimer({ compact, className }) {
  return (
    <div className={cx('flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200', className)}>
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className={cx('leading-relaxed', compact ? 'text-xs' : 'text-sm')}>
        <strong>Tıbbi tanı yerine geçmez.</strong> SesNabzı eğitim amaçlı bir ön tarama ve takip aracıdır. Sonuçlar mikrofon, ortam
        ve cihazdan etkilenebilir. Belirtileriniz varsa mutlaka bir nöroloji uzmanına başvurun.
      </p>
    </div>
  )
}

/* ---------------------------------------------------------------- EmptyState */
export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 grid size-16 animate-float place-items-center rounded-3xl bg-gradient-to-br from-brand-500 to-teal-500 text-white shadow-xl shadow-brand-600/25">
          <Icon className="size-8" aria-hidden />
        </span>
      )}
      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

/* ---------------------------------------------------------------- Segmented */
/**
 * Tek seçimli düğme grubu (ARIA radiogroup). Sekme paneli yönetmediği için "tablist" değil,
 * "radiogroup" rolü kullanılır. Ok tuşlarıyla seçim değişir; yalnızca seçili düğme sekme sırasındadır.
 */
/**
 * Tek seçimli düğme grubu (ARIA radiogroup, ok tuşlarıyla gezinme).
 * @param {{ options: { value: any, label: string }[], value: any, onChange: (v: any) => void, label: string, className?: string }} props
 *   `label` zorunludur: ekran okuyucu grubun neyi seçtiğini bu adla duyurur.
 */
export function Segmented({ options, value, onChange, className, label }) {
  if (import.meta.env?.DEV && !label) console.warn('Segmented: erişilebilir ad için `label` gerekli')
  const refs = useRef([])
  const current = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (e.key === 'Home' || e.key === 'End' || step) {
      e.preventDefault()
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : (current + step + options.length) % options.length
      onChange(options[next].value)
      refs.current[next]?.focus()
    }
  }
  return (
    <div
      className={cx('inline-flex max-w-full overflow-x-auto rounded-2xl bg-slate-100 p-1 dark:bg-slate-800', className)}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => (refs.current[i] = el)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={i === current ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={cx(
            'relative shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition',
            value === o.value ? 'text-slate-900 dark:text-white' : 'text-slate-600 hover:text-slate-800 dark:text-slate-400',
          )}
        >
          {value === o.value && <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 rounded-xl bg-white shadow dark:bg-slate-700" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- Reveal */
/** Görünüm alanına girince yumuşakça beliren sarmalayıcı. */
export function Reveal({ children, delay = 0, className, y = 24 }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  )
}

