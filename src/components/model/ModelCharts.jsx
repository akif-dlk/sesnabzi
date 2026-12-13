import { motion } from 'framer-motion'
import { BarChart3, Grid2x2Check, Layers, PieChart as PieIcon, TrendingUp } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import dataset from '../../data/dataset.json'
import { MODEL } from '../../lib/predictor'
import { COLORS, axisProps, fmt, gridProps, tooltipProps } from '../charts/chartTheme'
import { Card, CardTitle, Reveal } from '../ui/ui'
import { cx } from '../../lib/cx'
import { featureLabel } from './modelUtils'

const M = MODEL.metrics
const pct = (v, d = 1) => `%${fmt(v * 100, d)}`

/** Sınıf dağılımı: veri setindeki sağlıklı / Parkinson kayıt oranı (halka grafik). */
function ClassDonut() {
  const { healthy, parkinson } = dataset.classCounts
  const data = [
    { name: 'Sağlıklı', value: healthy, color: COLORS.healthy },
    { name: 'Parkinson', value: parkinson, color: COLORS.parkinson },
  ]
  return (
    <Card className="h-full">
      <CardTitle icon={PieIcon} sub={`${dataset.rows} ses kaydı · iki sınıf`}>
        Sınıf dağılımı
      </CardTitle>
      <div className="relative h-56">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3} stroke="none" startAngle={90} endAngle={-270} animationDuration={1200}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip {...tooltipProps} formatter={(v, n) => [`${v} kayıt (${pct(v / dataset.rows)})`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{dataset.rows}</p>
            <p className="text-xs font-medium text-slate-500">kayıt</p>
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {data.map((d) => (
          <div key={d.name} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <span className="size-2.5 rounded-full" style={{ background: d.color }} />
              {d.name}
            </p>
            <p className="font-bold text-slate-900 dark:text-white">
              {d.value} <span className="text-xs font-medium text-slate-500">({pct(d.value / dataset.rows)})</span>
            </p>
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Karmaşıklık matrisi: test setinde doğru / yanlış sınıflanan kayıtlar, renk yoğunluğu satır oranına göre. */
function ConfusionMatrix() {
  const [[tn, fp], [fn, tp]] = M.confusionMatrix
  const rows = [
    { label: 'Sağlıklı', cells: [{ v: tn, ok: true, name: 'Doğru negatif' }, { v: fp, ok: false, name: 'Yanlış alarm' }] },
    { label: 'Parkinson', cells: [{ v: fn, ok: false, name: 'Kaçırılan' }, { v: tp, ok: true, name: 'Doğru pozitif' }] },
  ]
  return (
    <Card className="h-full">
      <CardTitle icon={Grid2x2Check} sub={`Ayrılmış test seti · ${M.testSize} kayıt`}>
        Karmaşıklık matrisi
      </CardTitle>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-sm">
        <span />
        <p className="text-center text-xs font-semibold text-slate-500">Tahmin: Sağlıklı</p>
        <p className="text-center text-xs font-semibold text-slate-500">Tahmin: Parkinson</p>
        {rows.flatMap((r, ri) => {
          const total = r.cells[0].v + r.cells[1].v
          return [
            <p key={`l${ri}`} className="flex flex-col justify-center pr-1 text-xs leading-tight font-semibold text-slate-500">
              <span>Gerçek:</span>
              <span>{r.label}</span>
            </p>,
            ...r.cells.map((c, ci) => {
              const share = c.v / total
              const rgb = c.ok ? '16 185 129' : '244 63 94'
              return (
                <motion.div
                  key={`${ri}${ci}`}
                  className={cx('flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border text-center', c.ok ? 'border-emerald-500/30' : 'border-rose-500/30')}
                  style={{ background: `rgb(${rgb} / ${0.08 + share * 0.5})` }}
                  initial={{ opacity: 0, scale: 0.85 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + (ri * 2 + ci) * 0.1, type: 'spring', stiffness: 160, damping: 18 }}
                >
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{c.v}</p>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{pct(share)}</p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{c.name}</p>
                </motion.div>
              )
            }),
          ]
        })}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Yüzdeler satır içi orandır. Kesinlik (Parkinson) {pct(M.precisionParkinson)} · F1 Parkinson {fmt(M.f1Parkinson, 3)} · F1 sağlıklı {fmt(M.f1Healthy, 3)}
      </p>
    </Card>
  )
}

/** ROC eğrisi: farklı eşiklerde duyarlılık / yanlış alarm dengesi; köşegen = rastgele tahmin. */
function RocCurve() {
  return (
    <Card className="h-full">
      <CardTitle icon={TrendingUp} sub={`Eğri altındaki alan (AUC) = ${fmt(M.auc, 3)}`}>
        ROC eğrisi
      </CardTitle>
      <div className="h-64">
        <ResponsiveContainer>
          <AreaChart data={M.roc} margin={{ left: -12, right: 8, top: 8, bottom: 4 }}>
            <defs>
              <linearGradient id="rocFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={COLORS.brand} stopOpacity={0.45} />
                <stop offset="1" stopColor={COLORS.brand} stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="fpr" type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} {...axisProps} tickFormatter={(v) => fmt(v, 2)} />
            <YAxis type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} {...axisProps} tickFormatter={(v) => fmt(v, 2)} />
            <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#94a3b8" strokeDasharray="5 5" ifOverflow="extendDomain" />
            <Tooltip {...tooltipProps} labelFormatter={(v) => `Yanlış alarm oranı: ${fmt(v, 3)}`} formatter={(v) => [fmt(v, 3), 'Duyarlılık']} />
            <Area type="linear" dataKey="tpr" stroke={COLORS.brand} strokeWidth={2.5} fill="url(#rocFill)" animationDuration={1500} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-500">
        <span>↑ Duyarlılık (TPR)</span>
        <span>Yanlış alarm oranı (FPR) →</span>
      </div>
    </Card>
  )
}

/** Permütasyon önemi: bir özellik karıştırıldığında test doğruluğundaki ortalama düşüş (ilk 10). */
function ImportanceChart() {
  const data = M.importance.slice(0, 10).map((d) => ({ ...d, label: featureLabel(d.feature, true), full: featureLabel(d.feature) }))
  return (
    <Card className="h-full">
      <CardTitle icon={BarChart3} sub="Özellik karıştırıldığında test doğruluğundaki ortalama düşüş (15 tekrar)">
        En etkili 10 özellik
      </CardTitle>
      <div className="h-80">
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 4, right: 16, top: 4, bottom: 4 }}>
            <defs>
              <linearGradient id="impFill" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={COLORS.brand} />
                <stop offset="1" stopColor={COLORS.violet} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} horizontal={false} />
            <XAxis type="number" {...axisProps} tickFormatter={(v) => `%${fmt(v * 100, 1)}`} />
            <YAxis type="category" dataKey="label" {...axisProps} width={128} />
            <Tooltip
              {...tooltipProps}
              labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ''}
              formatter={(v, _n, p) => [`%${fmt(v * 100, 2)} ± ${fmt(p.payload.std * 100, 2)}`, 'Doğruluk kaybı']}
            />
            <Bar dataKey="mean" fill="url(#impFill)" radius={[0, 6, 6, 0]} barSize={16} animationDuration={1300} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Ses şiddeti ve orta MFCC katsayıları (tını / artikülasyon) modelin en çok dayandığı bilgiler. Bu nedenle mikrofon farkları sonucu belirgin biçimde etkileyebilir.
      </p>
    </Card>
  )
}

/** 5-katlı çapraz doğrulama: her katmandaki doğruluk ve ortalama çizgisi. */
function CvChart() {
  const data = M.cvScores.map((v, i) => ({ fold: `${i + 1}. katman`, v }))
  return (
    <Card className="h-full">
      <CardTitle icon={Layers} sub={`Ortalama ${pct(M.cvMean)} ± ${pct(M.cvStd)} · kişi bazlı, iç içe (ayar seçimi her katta yeniden)`}>
        5-katlı çapraz doğrulama
      </CardTitle>
      <div className="h-64">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ left: -12, right: 8, top: 16 }}>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="fold" {...axisProps} />
            <YAxis domain={[0.7, 0.95]} ticks={[0.7, 0.75, 0.8, 0.85, 0.9, 0.95]} {...axisProps} tickFormatter={(v) => `%${fmt(v * 100, 0)}`} />
            <ReferenceLine y={M.cvMean} stroke={COLORS.amber} strokeDasharray="6 4" label={{ value: `ort. ${pct(M.cvMean)}`, position: 'insideTopRight', fill: COLORS.amber, fontSize: 11 }} />
            <Tooltip {...tooltipProps} formatter={(v) => [pct(v, 2), 'Doğruluk']} />
            <Bar dataKey="v" radius={[8, 8, 0, 0]} barSize={36} animationDuration={1200}>
              {data.map((d) => (
                <Cell key={d.fold} fill={d.v >= M.cvMean ? COLORS.teal : COLORS.brand} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Veri 5 parçaya bölünür; model her seferinde 4 parçada eğitilip kalan parçada sınanır. Katmanlar arası düşük fark, sonucun şansa bağlı olmadığını gösterir.
      </p>
    </Card>
  )
}

/** Model başarı grafiklerinin ızgarası. */
export default function ModelCharts() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Reveal>
        <ClassDonut />
      </Reveal>
      <Reveal delay={0.08}>
        <ConfusionMatrix />
      </Reveal>
      <Reveal delay={0.16}>
        <RocCurve />
      </Reveal>
      <Reveal className="min-w-0 lg:col-span-2">
        <ImportanceChart />
      </Reveal>
      <Reveal delay={0.08}>
        <CvChart />
      </Reveal>
    </div>
  )
}
