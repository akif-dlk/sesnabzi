import { motion } from 'framer-motion'
import { Activity, AlertTriangle, Gauge, Hand, Info, Timer, TrendingDown, Waves } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { THRESHOLDS, ramp } from '../../lib/scoring'
import { TAP_DURATION_MS, rateByWindow } from '../../lib/tapping'
import { COLORS, axisProps, fmt, gridProps, tooltipProps } from '../charts/chartTheme'
import { Badge, Card, CardTitle, RiskBadge } from '../ui/ui'
import { cx } from '../../lib/cx'
import { INPUT_LABEL } from '../../data/tests'

const T = THRESHOLDS.tapping

/** Ortalama aralık için eşik: vuruş sayısı eşiklerinden türetilir (15 sn / vuruş sayısı). */
const INTERVAL_TH = [Math.round(TAP_DURATION_MS / T.taps[0]), Math.round(TAP_DURATION_MS / T.taps[1])]

/** ramp değerine (0 = iyi, 1 = belirgin) göre durum etiketi. */
function statusOf(r) {
  if (r < 0.34) return { key: 'good', label: 'Normal', color: 'emerald', bar: 'bg-emerald-500' }
  if (r < 0.67) return { key: 'mid', label: 'Sınırda', color: 'amber', bar: 'bg-amber-500' }
  return { key: 'high', label: 'Belirgin', color: 'rose', bar: 'bg-rose-500' }
}

/** Ölçüm kutucuğu: değer, durum rozeti, eşik çubuğu ve kısa açıklama. */
function MetricTile({ icon: Icon, label, value, unit, r, desc, range, i }) {
  const st = statusOf(r)
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 + i * 0.07 }}
      className="flex flex-col rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <Icon className="size-3.5" aria-hidden /> {label}
        </p>
        <Badge color={st.color}>{st.label}</Badge>
      </div>
      <p className="mt-2 font-mono text-2xl font-black text-slate-900 dark:text-white">
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-slate-500">{unit}</span>}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden>
        <motion.div className={cx('h-full rounded-full', st.bar)} initial={{ width: 0 }} animate={{ width: `${Math.max(6, r * 100)}%` }} transition={{ delay: 0.3 + i * 0.07, duration: 0.7 }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-500">{range}</p>
      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{desc}</p>
    </motion.div>
  )
}

/**
 * Parmak vurma testi sonucunun ayrıntılı görsel raporu.
 * @param {{ tapping: { score: number, metrics: object, intervals: number[], hand?: 'sağ'|'sol' } }} props
 */
export default function TappingResult({ tapping }) {
  const m = tapping?.metrics ?? {}
  const intervals = tapping?.intervals ?? []
  const durationMs = (m.duration ?? TAP_DURATION_MS / 1000) * 1000

  const tiles = [
    {
      icon: Hand,
      label: 'Toplam vuruş',
      value: m.taps ?? 0,
      unit: `${fmt(m.rate ?? 0, 1)} vuruş/sn`,
      r: ramp(m.taps ?? 0, ...T.taps),
      range: `İyi ≥ ${T.taps[0]} · Belirgin ≤ ${T.taps[1]}`,
      desc: 'Doğru sırayla yapılan vuruş sayısı. Hareketlerde yavaşlık (bradikinezi) sayıyı düşürür.',
    },
    {
      icon: Timer,
      label: 'Ortalama aralık',
      value: fmt(m.meanInterval ?? 0, 0),
      unit: 'ms',
      r: ramp(m.meanInterval ?? 0, ...INTERVAL_TH),
      range: `İyi ≤ ${INTERVAL_TH[0]} ms · Belirgin ≥ ${INTERVAL_TH[1]} ms`,
      desc: 'İki vuruş arasındaki ortalama süre. Kısa aralık = hızlı ve akıcı hareket.',
    },
    {
      icon: Waves,
      label: 'Ritim düzensizliği (CV)',
      value: `%${fmt((m.cv ?? 0) * 100, 1)}`,
      r: ramp(m.cv ?? 0, ...T.cv),
      range: `İyi ≤ %${Math.round(T.cv[0] * 100)} · Belirgin ≥ %${Math.round(T.cv[1] * 100)}`,
      desc: 'Aralıkların ortalamaya göre ne kadar dalgalandığı. Düşük değer = düzenli ritim.',
    },
    {
      icon: TrendingDown,
      label: 'Yavaşlama oranı',
      value: `%${fmt((m.decrement ?? 1) * 100, 0)}`,
      r: ramp(m.decrement ?? 1, ...T.decrement),
      range: `İyi ≥ %${Math.round(T.decrement[0] * 100)} · Belirgin ≤ %${Math.round(T.decrement[1] * 100)}`,
      desc: 'İkinci yarıdaki hızın ilk yarıya oranı. %100 altı, test ilerledikçe yavaşlama/yorulma demektir.',
    },
    {
      icon: AlertTriangle,
      label: 'Sıra hatası',
      value: m.errors ?? 0,
      unit: 'kez',
      r: ramp(m.errors ?? 0, ...T.errors),
      range: `İyi ≤ ${T.errors[0]} · Belirgin ≥ ${T.errors[1]}`,
      desc: 'Aynı hedefe art arda vurma sayısı. Koordinasyon ve dikkat güçlüğünü yansıtabilir.',
    },
  ]

  const mean = intervals.length ? intervals.reduce((s, v) => s + v, 0) / intervals.length : 0
  const series = intervals.map((v, i) => ({ i: i + 1, ms: v }))
  const yMax = intervals.length ? Math.ceil((Math.max(...intervals) * 1.1) / 50) * 50 : 500

  const windows = rateByWindow(intervals, 3000, durationMs).map((w) => ({ ...w, name: `${fmt(w.from, 0)}–${fmt(w.to, 0)} sn` }))
  const firstRate = windows[0]?.rate || 0

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle
          icon={Gauge}
          sub={`${tapping?.hand === 'sol' ? 'Sol' : 'Sağ'} el${tapping?.input ? ` · ${INPUT_LABEL[tapping.input] ?? tapping.input}` : ''} · ${fmt(m.duration ?? TAP_DURATION_MS / 1000, 0)} sn · ${fmt(m.rate ?? 0, 1)} vuruş/sn`}
          action={typeof tapping?.score === 'number' ? <RiskBadge score={tapping.score} /> : null}
        >
          Parmak vurma ölçümleri
        </CardTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {tiles.map((t, i) => (
            <MetricTile key={t.label} {...t} i={i} />
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle icon={Activity} sub="Her nokta bir önceki vuruştan geçen süre. Yatay ve dar bir bant = düzenli ritim; sivri tepeler = duraksama">
            Vuruş aralıkları (ms)
          </CardTitle>
          {series.length > 1 ? (
            <div className="h-72">
              <ResponsiveContainer>
                <LineChart data={series} margin={{ left: -8, right: 12, top: 8 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="i" {...axisProps} />
                  <YAxis domain={[0, yMax]} {...axisProps} width={48} />
                  <Tooltip {...tooltipProps} cursor={{ stroke: COLORS.brand, strokeOpacity: 0.3 }} formatter={(v) => [`${fmt(v, 0)} ms`, 'Aralık']} labelFormatter={(v) => `${v}. aralık`} />
                  <ReferenceLine
                    y={mean}
                    stroke={COLORS.amber}
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    label={{ value: `Ort. ${fmt(mean, 0)} ms`, position: 'insideTopRight', fill: COLORS.amber, fontSize: 11, fontWeight: 600 }}
                  />
                  <Line type="monotone" dataKey="ms" stroke={COLORS.brand} strokeWidth={2} dot={series.length <= 80 ? { r: 2.5, fill: COLORS.brand } : false} activeDot={{ r: 5 }} animationDuration={1200} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Grafik için yeterli vuruş yok.</p>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle icon={TrendingDown} sub="3 saniyelik dilimlerde vuruş hızı. Sütunların sağa doğru kısalması yavaşlamayı gösterir">
            Zamana göre hız
          </CardTitle>
          {intervals.length > 1 ? (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={windows} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid {...gridProps} vertical={false} />
                  <XAxis dataKey="name" {...axisProps} interval={0} tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <YAxis {...axisProps} />
                  <Tooltip {...tooltipProps} formatter={(v) => [`${fmt(v, 2)} vuruş/sn`, 'Hız']} />
                  {firstRate > 0 && <ReferenceLine y={firstRate} stroke={COLORS.teal} strokeDasharray="4 4" />}
                  <Bar dataKey="rate" radius={[6, 6, 0, 0]} animationDuration={1200}>
                    {windows.map((w) => {
                      const drop = firstRate > 0 ? w.rate / firstRate : 1
                      return <Cell key={w.name} fill={drop >= T.decrement[0] ? COLORS.teal : drop > T.decrement[1] ? COLORS.amber : COLORS.parkinson} />
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Grafik için yeterli vuruş yok.</p>
          )}
        </Card>
      </div>

      <div className="flex gap-3 rounded-2xl bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
        <Info className="mt-0.5 size-4.5 shrink-0" />
        <p>
          Eşikler literatürdeki genel bulgulara dayanan <strong>sezgisel</strong> değerlerdir ve klinik olarak doğrulanmamıştır. Fare, dokunmatik ekran ve klavye farklı sonuçlar verir;
          ilerlemenizi izlerken her zaman aynı cihazı ve aynı eli kullanın. Yorgunluk, soğuk eller veya dikkat dağınıklığı da sonucu etkileyebilir.
        </p>
      </div>
    </div>
  )
}
