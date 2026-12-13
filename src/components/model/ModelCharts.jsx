import { motion } from 'framer-motion'
import { BarChart3, Gauge, Grid2x2Check, Layers, PieChart as PieIcon, TrendingUp } from 'lucide-react'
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

/**
 * Permütasyon önemi: bir özellik karıştırıldığında test AUC'sindeki ortalama düşüş (ilk 10).
 * Ortalaması iki standart sapmasından küçük olanlar gürültüden ayırt edilemez ve gri gösterilir.
 */
function ImportanceChart() {
  const data = M.importance.slice(0, 10).map((d) => ({
    ...d,
    clear: d.mean - 2 * d.std > 0,
    label: featureLabel(d.feature, true),
    full: featureLabel(d.feature),
  }))
  const clearCount = M.importance.filter((d) => d.mean - 2 * d.std > 0).length
  return (
    <Card className="h-full">
      <CardTitle icon={BarChart3} sub="Özellik karıştırıldığında test AUC'sindeki ortalama düşüş (30 tekrar) · gri: gürültüden ayırt edilemez">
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
            <XAxis type="number" {...axisProps} tickFormatter={(v) => fmt(v, 2)} />
            <YAxis type="category" dataKey="label" {...axisProps} width={128} />
            <Tooltip
              {...tooltipProps}
              labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ''}
              formatter={(v, _n, p) => [`${fmt(v, 3)} ± ${fmt(p.payload.std, 3)}`, 'AUC kaybı']}
            />
            <Bar dataKey="mean" radius={[0, 6, 6, 0]} barSize={16} animationDuration={1300}>
              {data.map((d) => (
                <Cell key={d.feature} fill={d.clear ? 'url(#impFill)' : '#cbd5e1'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {M.importance.length} özellikten yalnızca {clearCount} tanesinin etkisi gürültüden belirgin biçimde ayrışıyor; bunların başında MFCC katsayıları (tını / artikülasyon) geliyor.
        MFCC'ler mikrofonun frekans yanıtından etkilenebildiği için farklı cihazlarda sonuç değişebilir.
      </p>
    </Card>
  )
}

/** 5 katlı kişi bazlı çapraz doğrulama: her kattaki dengeli doğruluk; %50 yazı tura düzeyidir. */
function CvChart() {
  const scores = M.cvBalancedScores ?? M.cvScores
  const mean = M.cvBalancedAccuracy ?? M.cvMean
  const data = scores.map((v, i) => ({ fold: `${i + 1}. kat`, v }))
  return (
    <Card className="h-full">
      <CardTitle icon={Layers} sub={`Dengeli doğruluk ${pct(mean)} ± ${pct(M.cvBalancedAccuracyStd ?? M.cvStd)} · kişi bazlı, iç içe`}>
        5 katlı çapraz doğrulama
      </CardTitle>
      <div className="h-64">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ left: -12, right: 8, top: 16 }}>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="fold" {...axisProps} />
            <YAxis domain={[0.4, 0.9]} ticks={[0.4, 0.5, 0.6, 0.7, 0.8, 0.9]} {...axisProps} tickFormatter={(v) => `%${fmt(v * 100, 0)}`} />
            <ReferenceLine y={0.5} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: 'yazı tura', position: 'insideBottomRight', fill: '#64748b', fontSize: 11 }} />
            <ReferenceLine y={mean} stroke={COLORS.amber} strokeDasharray="6 4" label={{ value: `ort. ${pct(mean)}`, position: 'insideTopRight', fill: COLORS.amber, fontSize: 11 }} />
            <Tooltip {...tooltipProps} formatter={(v) => [pct(v, 2), 'Dengeli doğruluk']} />
            <Bar dataKey="v" radius={[8, 8, 0, 0]} barSize={36} animationDuration={1200}>
              {data.map((d) => (
                <Cell key={d.fold} fill={d.v >= mean ? COLORS.teal : COLORS.brand} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Kişiler 5 gruba bölünür; model her seferinde 4 grupta eğitilip hiç görmediği kişilerde sınanır. Dengeli doğruluk iki sınıfın doğru tanınma oranlarının ortalamasıdır;
        sınıflar dengesiz olduğu için ham doğruluktan daha anlamlıdır (herkese "Parkinson" diyen bir model ham doğrulukta {pct(M.majorityBaseline ?? 0.746)} alır, dengeli doğrulukta %50).
      </p>
    </Card>
  )
}

/** Gerçek nüfustaki Parkinson yaygınlığı varsayımları (tarama yapılan yetişkinler için kabaca aralık). */
const PREVALENCES = [0.01, 0.05, 0.2]
const BAND_META = [
  { key: 'low', label: 'Düşük (< 35)', color: 'text-emerald-700 dark:text-emerald-300' },
  { key: 'mid', label: 'Orta (35–59)', color: 'text-amber-700 dark:text-amber-300' },
  { key: 'high', label: 'Yüksek (≥ 60)', color: 'text-rose-700 dark:text-rose-300' },
]

/**
 * Arayüzdeki skor bantlarının test kümesindeki dağılımı ve "bu bandı gören birinin gerçekte hasta olma
 * olasılığı"nın yaygınlığa göre değişimi (olabilirlik oranı ile Bayes: odds' = LR · odds).
 */
export function BandTable() {
  const bands = M.bands
  if (!bands) return null
  // Olabilirlik oranından sonsal olasılık: yaygınlık önsel olasılık olarak alınır
  const post = (lr, prev) => {
    if (lr == null) return null
    const odds = (lr * prev) / (1 - prev)
    return odds / (1 + odds)
  }
  const healthySpk = BAND_META.reduce((s, b) => Math.max(s, bands[b.key].healthySpeakers ?? 0), 0)
  const rt = M.retest
  return (
    <Card>
      <CardTitle
        icon={Gauge}
        sub={`İç içe kişi bazlı çapraz doğrulamanın kat dışı tahminleri: ${dataset.rows} kaydın / ${M.speakers} kişinin her biri, kendi sesini hiç görmemiş bir modelle puanlandı`}
      >
        Skor bantları gerçekte ne anlama geliyor?
      </CardTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">Skor bantlarına göre kayıtların dağılımı, olabilirlik oranı ve yaygınlığa göre hastalık olasılığı</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
              <th scope="col" className="py-2 pr-3 font-semibold">Bant</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Sağlıklı kayıt (kişi)</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Parkinson kayıt</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Olabilirlik oranı (%95 GA)</th>
              {PREVALENCES.map((p) => (
                <th key={p} scope="col" className="py-2 pr-3 text-right font-semibold">
                  Yaygınlık {pct(p, 0)} ise hasta olma olasılığı
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BAND_META.map((b) => {
              const d = bands[b.key]
              return (
                <tr key={b.key} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <th scope="row" className={cx('py-2 pr-3 text-left font-semibold', b.color)}>{b.label}</th>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">
                    {d.healthy} ({d.healthySpeakers})
                  </td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">{d.parkinson}</td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">
                    {fmt(d.lr, 2)} <span className="text-slate-500">({fmt(d.lrLow, 2)}–{d.lrHigh == null ? '∞' : fmt(d.lrHigh, 2)})</span>
                  </td>
                  {PREVALENCES.map((p) => (
                    <td key={p} className="py-2 pr-3 text-right font-mono tabular-nums">
                      {pct(post(d.lr, p), 1)}{' '}
                      <span className="text-slate-500">
                        ({fmt(post(d.lrLow, p) * 100, 1)}–{d.lrHigh == null ? '100' : fmt(post(d.lrHigh, p) * 100, 1)})
                      </span>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        <p>
          &quot;Düşük&quot; banttaki {bands.low.healthy + bands.low.parkinson} kayıttan {bands.low.parkinson} tanesi Parkinson grubundandı: düşük sonuç hastalığı dışlamaz. Parkinson
          yaygınlığı 60–69 yaşta yaklaşık %0,4, 70–79 yaşta yaklaşık %1,1&apos;dir (Pringsheim ve ark., 2014); daha genç yetişkinlerde çok daha düşüktür. Yaygınlık %1 iken &quot;Yüksek&quot; sonuç alan 100 kişiden yalnızca yaklaşık{' '}
          {fmt(post(bands.high.lr, 0.01) * 100, 0)} kişi gerçekten hastadır.
        </p>
        <p>
          Parantez içindeki aralıklar, kişiler yeniden örneklenerek (bootstrap, 2000 tekrar) hesaplanan %95 güven aralığıdır. Veri setinde yalnızca {M.healthySpeakers} sağlıklı kişi var (bantlarda en çok {healthySpk} kişi), bu yüzden aralıklar geniştir. Hesap, modelin yeni cihazlarda da bu veri setindeki kadar iyi çalıştığını
          varsayar (iyimser bir varsayım).
        </p>
        {rt && (
          <p>
            <strong className="text-slate-600 dark:text-slate-300">Tekrar ölçüm:</strong> Aynı kişinin aynı oturumdaki 3 kaydının skorları ortalama {fmt(rt.sd, 1)} puan
            (standart sapma) oynuyor; {rt.speakers} kişiden {rt.speakersCrossingBand} kişide üç kayıt farklı bantlara düşüyor. İki ölçüm arasındaki farkın gerçek bir
            değişim sayılması için en az {fmt(rt.mdc95, 0)} puan olması gerekir; uygulama daha küçük farkları &quot;ölçüm gürültüsü içinde&quot; diye gösterir. Bu bir üst
            sınır değildir: aynı kişinin kayıtları arasında {fmt(rt.maxRange, 0)} puana kadar fark görüldü. Üç kaydın ortalaması alınınca kişi düzeyinde AUC{' '}
            {fmt(rt.speakerMeanAuc, 2)} (tek kayıtta {fmt(rt.recordAuc, 2)}): tekrar, ayırt ediciliği pek artırmaz ama sonucu kararlı hâle getirir.
          </p>
        )}
      </div>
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
      <Reveal className="min-w-0 lg:col-span-3">
        <BandTable />
      </Reveal>
    </div>
  )
}
