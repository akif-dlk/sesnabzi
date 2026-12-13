import { ChartScatter, ChartNoAxesColumn, Loader2, Table2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { FEATURE_INFO } from '../../data/content'
import dataset from '../../data/dataset.json'
import { COLORS, axisProps, fmt, gridProps, tooltipProps } from '../charts/chartTheme'
import { Badge, Card, CardTitle, Reveal, Segmented } from '../ui/ui'
import { cx } from '../../lib/cx'
import { BASIC, SHORT_LABEL, quantile } from './modelUtils'

const FEATURE_OPTIONS = BASIC.map((k) => ({ value: k, label: SHORT_LABEL[k] }))
const MODE_OPTIONS = [
  { value: 'count', label: 'Sayı' },
  { value: 'share', label: 'Sınıf içi %' },
]
const HNR_I = BASIC.indexOf('HNR')
const JIT_I = BASIC.indexOf('Jitter')

/** Seçilen temel özelliğin sağlıklı ve Parkinson gruplarındaki dağılımı (üst üste çubuk histogram). */
function Histogram({ feature, mode }) {
  const info = FEATURE_INFO[feature]
  const { healthy: nH, parkinson: nP } = dataset.classCounts
  const data = dataset.histograms[feature].map((b) =>
    mode === 'share' ? { x: b.x, healthy: (b.healthy / nH) * 100, parkinson: (b.parkinson / nP) * 100 } : b,
  )
  const unit = mode === 'share' ? '%' : ''
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -12, right: 8, top: 8 }} barCategoryGap="8%">
          <CartesianGrid {...gridProps} vertical={false} />
          {/* İki ayrı x ekseni, çubukların yan yana değil üst üste çizilmesini sağlar */}
          <XAxis xAxisId="p" dataKey="x" {...axisProps} interval={3} tickFormatter={(v) => fmt(v, Math.min(info.digits, 4))} />
          <XAxis xAxisId="h" dataKey="x" hide />
          <YAxis {...axisProps} tickFormatter={(v) => `${fmt(v, 0)}${unit}`} />
          <Tooltip
            {...tooltipProps}
            labelFormatter={(v) => `${info.label} ≈ ${fmt(v, info.digits)} ${info.unit}`}
            formatter={(v, n) => [mode === 'share' ? `%${fmt(v, 1)}` : `${v} kayıt`, n]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar xAxisId="p" dataKey="parkinson" name="Parkinson" fill={COLORS.parkinson} fillOpacity={0.55} radius={[4, 4, 0, 0]} animationDuration={700} />
          <Bar xAxisId="h" dataKey="healthy" name="Sağlıklı" fill={COLORS.healthy} fillOpacity={0.7} radius={[4, 4, 0, 0]} animationDuration={700} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Sınıflara göre ortalama ± standart sapma tablosu; seçili özellik vurgulanır. */
function MeansTable({ selected, onSelect }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-800">
            <th className="py-2 pr-3 font-semibold">Özellik</th>
            <th className="py-2 pr-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">Sağlıklı ort.</th>
            <th className="py-2 pr-3 text-right font-semibold text-rose-600 dark:text-rose-400">Parkinson ort.</th>
            <th className="py-2 text-right font-semibold">Fark</th>
          </tr>
        </thead>
        <tbody>
          {BASIC.map((k) => {
            const s = dataset.stats[k]
            const info = FEATURE_INFO[k]
            const diff = (s.parkinson.mean - s.healthy.mean) / s.healthy.mean
            return (
              <tr
                key={k}
                onClick={() => onSelect(k)}
                className={cx(
                  'cursor-pointer border-b border-slate-100 transition last:border-0 dark:border-slate-800/70',
                  selected === k ? 'bg-brand-50/80 dark:bg-brand-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40',
                )}
              >
                <td className="py-2 pr-3">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{info.label}</p>
                  <p className="text-[11px] text-slate-500">{info.unit}</p>
                </td>
                <td className="py-2 pr-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                  {fmt(s.healthy.mean, info.digits)}
                  <span className="block text-[10px] text-slate-500">± {fmt(s.healthy.std, info.digits)}</span>
                </td>
                <td className="py-2 pr-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                  {fmt(s.parkinson.mean, info.digits)}
                  <span className="block text-[10px] text-slate-500">± {fmt(s.parkinson.std, info.digits)}</span>
                </td>
                <td className="py-2 text-right">
                  <Badge color={diff > 0 ? 'rose' : 'teal'}>
                    {diff > 0 ? '+' : '−'}%{fmt(Math.abs(diff) * 100, 0)}
                  </Badge>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** HNR – Jitter saçılım grafiği (her nokta bir ses kaydı). Jitter ekseni 98. yüzdelikte kırpılır. */
function HnrJitterScatter({ rows }) {
  const { healthy, parkinson, cut, hidden } = useMemo(() => {
    if (!rows) return { healthy: [], parkinson: [], cut: 0, hidden: 0 }
    const jit = rows.basic.map((r) => r[JIT_I]).sort((a, b) => a - b)
    const p98 = quantile(jit, 0.98)
    const h = []
    const p = []
    let out = 0
    rows.basic.forEach((r, i) => {
      if (r[JIT_I] > p98) {
        out++
        return
      }
      ;(rows.status[i] === 1 ? p : h).push({ x: r[HNR_I], y: r[JIT_I] })
    })
    return { healthy: h, parkinson: p, cut: p98, hidden: out }
  }, [rows])

  if (!rows) {
    return (
      <div className="grid h-80 place-items-center text-sm text-slate-500" role="status">
        <span className="flex items-center gap-2">
          <Loader2 className="size-5 animate-spin text-brand-500" aria-hidden /> Kayıtlar yükleniyor…
        </span>
      </div>
    )
  }
  return (
    <>
      <div className="h-80">
        <ResponsiveContainer>
          <ScatterChart margin={{ left: 0, right: 12, top: 8, bottom: 8 }}>
            <CartesianGrid {...gridProps} />
            <XAxis type="number" dataKey="x" name="HNR" unit=" dB" domain={['dataMin - 1', 'dataMax + 1']} {...axisProps} tickFormatter={(v) => fmt(v, 0)} />
            <YAxis type="number" dataKey="y" name="Jitter" domain={[0, cut]} {...axisProps} width={56} tickFormatter={(v) => fmt(v, 4)} />
            <ZAxis range={[22, 22]} />
            <Tooltip
              {...tooltipProps}
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(v, n) => (n === 'HNR' ? [`${fmt(v, 2)} dB`, 'HNR'] : [fmt(v, 5), 'Jitter'])}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Scatter name="Sağlıklı" data={healthy} fill={COLORS.healthy} fillOpacity={0.6} animationDuration={900} />
            <Scatter name="Parkinson" data={parkinson} fill={COLORS.parkinson} fillOpacity={0.45} animationDuration={900} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Parkinson kayıtları (kırmızı) daha düşük HNR ve daha yüksek Jitter bölgesinde yoğunlaşır, ancak iki bulut büyük ölçüde iç içedir: tek bir ölçüm yeterli değildir,
        model 19 özelliği birlikte kullanır. Okunabilirlik için Jitter değeri {fmt(cut, 4)} üzerindeki {hidden} aykırı kayıt (üst %2) gösterilmiyor.
      </p>
    </>
  )
}

/** "Veriyi keşfet" bölümü: histogram, sınıf ortalamaları tablosu ve saçılım grafiği. */
export default function DataExplorer({ rows }) {
  const [feature, setFeature] = useState('HNR')
  const [mode, setMode] = useState('count')
  const info = FEATURE_INFO[feature]
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Reveal className="min-w-0 lg:col-span-3">
        <Card className="h-full">
          <CardTitle icon={ChartNoAxesColumn} sub={info.desc}>
            {info.label} dağılımı
          </CardTitle>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="max-w-full overflow-x-auto">
              <Segmented options={FEATURE_OPTIONS} value={feature} onChange={setFeature} label="İncelenecek özellik" />
            </div>
            <Segmented options={MODE_OPTIONS} value={mode} onChange={setMode} label="Grafik türü" />
          </div>
          <Histogram feature={feature} mode={mode} />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {mode === 'share'
              ? 'Her sınıf kendi içinde %100 olacak şekilde ölçeklendi; böylece az sayıdaki sağlıklı kaydın dağılım şekli de karşılaştırılabilir.'
              : 'Ham kayıt sayıları. Parkinson kayıtları yaklaşık 3 kat fazla olduğu için çubukları daha yüksektir; şekli karşılaştırmak için "Sınıf içi %" seçin.'}
          </p>
        </Card>
      </Reveal>
      <Reveal className="min-w-0 lg:col-span-2" delay={0.08}>
        <Card className="h-full">
          <CardTitle icon={Table2} sub="Satıra tıklayarak histogramı değiştirin">
            Sınıflara göre ortalamalar
          </CardTitle>
          <MeansTable selected={feature} onSelect={setFeature} />
        </Card>
      </Reveal>
      <Reveal className="lg:col-span-5">
        <Card>
          <CardTitle icon={ChartScatter} sub={`${dataset.rows} kaydın her biri bir nokta · x: HNR (dB), y: Jitter (oran)`}>
            HNR – Jitter ilişkisi
          </CardTitle>
          <HnrJitterScatter rows={rows} />
        </Card>
      </Reveal>
    </div>
  )
}
