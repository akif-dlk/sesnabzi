import { motion } from 'framer-motion'
import { useId, useMemo } from 'react'
import { downsampleEnvelope } from '../../lib/audio/recorder'

/** Kaydedilmiş sesin zarf (envelope) görünümü — SVG, soldan sağa çizilerek belirir. */
export function StaticWaveform({ samples, className = '', height = 96 }) {
  const id = useId()
  const env = useMemo(() => downsampleEnvelope(samples, 300), [samples])
  const peak = Math.max(0.05, ...env.map(([a, b]) => Math.max(-a, b)))
  const w = env.length
  return (
    <svg viewBox={`0 0 ${w} 100`} preserveAspectRatio="none" className={`w-full rounded-2xl bg-slate-50 dark:bg-slate-950/60 ${className}`} style={{ height }} aria-label="Ses dalga formu">
      <defs>
        {/* Dikey çizgilerin genişliği 0 olduğundan gradyan kullanıcı koordinatlarında tanımlanır */}
        <linearGradient id={`wf${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="0.5" stopColor="#a855f7" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
        <clipPath id={`cp${id}`}>
          <motion.rect x="0" y="0" height="100" initial={{ width: 0 }} animate={{ width: w }} transition={{ duration: 1.1, ease: 'easeOut' }} />
        </clipPath>
      </defs>
      <g clipPath={`url(#cp${id})`}>
        {env.map(([mn, mx], i) => (
          <line key={i} x1={i} x2={i} y1={50 - (mx / peak) * 46} y2={50 - (mn / peak) * 46} stroke={`url(#wf${id})`} strokeWidth="0.9" />
        ))}
      </g>
    </svg>
  )
}

/** Ana sayfa için sonsuz döngüde hareket eden dekoratif ses dalgası. */
export function AnimatedWave({ bars = 48, className = '' }) {
  return (
    <div className={`flex h-24 items-center justify-center gap-[3px] ${className}`} aria-hidden>
      {Array.from({ length: bars }, (_, i) => {
        const base = 0.25 + 0.75 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.13))
        return (
          <motion.span
            key={i}
            className="w-1.5 rounded-full bg-gradient-to-t from-brand-500 via-violet-500 to-teal-400"
            animate={{ height: [`${base * 30}%`, `${base * 100}%`, `${base * 45}%`, `${base * 85}%`, `${base * 30}%`] }}
            transition={{ duration: 2.2 + (i % 5) * 0.25, repeat: Infinity, ease: 'easeInOut', delay: i * 0.035 }}
          />
        )
      })}
    </div>
  )
}
