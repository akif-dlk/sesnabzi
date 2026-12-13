import { motion } from 'framer-motion'
import { Activity, Gauge, Info, PenLine, Spline } from 'lucide-react'
import { useId, useMemo } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { THRESHOLDS, ramp } from '../../lib/scoring'
import { spiralTemplatePoints } from '../../lib/spiral'
import { COLORS, axisProps, fmt, gridProps, tooltipProps } from '../charts/chartTheme'
import { Badge, Card, CardTitle, RiskBadge } from '../ui/ui'
import { cx } from '../../lib/cx'
import { INPUT_LABEL } from '../../data/tests'

const STATUS = {
  good: { label: 'Normal', badge: 'emerald', dot: 'bg-emerald-500', bar: 'from-emerald-400 to-emerald-500' },
  borderline: { label: 'Sınırda', badge: 'amber', dot: 'bg-amber-500', bar: 'from-amber-400 to-amber-500' },
  high: { label: 'Yüksek', badge: 'rose', dot: 'bg-rose-500', bar: 'from-rose-400 to-rose-500' },
}

/** Eşik aralığındaki konuma (0–1) göre durum: alt eşiğe yakın = normal, üst eşiğe yakın = yüksek. */
const statusOf = (pos) => (pos < 0.2 ? 'good' : pos < 0.6 ? 'borderline' : 'high')

/** Sonuç ekranında gösterilen metriklerin tanımı ve yorumu. */
function buildTiles(m) {
  const t = THRESHOLDS.spiral
  const tiles = [
    {
      key: 'deviation',
      label: 'Sapma',
      value: `%${fmt(m.deviation, 1)}`,
      pos: ramp(m.deviation, ...t.deviation),
      ref: `Eşik %${t.deviation[0]}–%${t.deviation[1]}`,
      desc: 'Çizginin, çiziminize en iyi uyan düzgün Arşimet spiralinden ortalama uzaklığı (en büyük yarıçapın yüzdesi).',
    },
    {
      key: 'tremor',
      label: 'Titreme indeksi',
      value: fmt(m.tremor, 2),
      pos: ramp(m.tremor, ...t.tremor),
      ref: `Eşik ${fmt(t.tremor[0], 1)}–${fmt(t.tremor[1], 1)}`,
      desc: 'Çizgideki kısa, hızlı dalgalanmalar; istirahat/eylem titremesinin izini arar.',
    },
    {
      key: 'speedCv',
      label: 'Hız değişkenliği',
      value: fmt(m.speedCv, 2),
      pos: ramp(m.speedCv, ...t.speedCv),
      ref: `Eşik ${fmt(t.speedCv[0], 2)}–${fmt(t.speedCv[1], 2)}`,
      desc: 'Çizim hızının ne kadar düzensiz olduğu (değişkenlik katsayısı); akıcı çizimde düşüktür.',
    },
    {
      key: 'duration',
      label: 'Süre',
      value: `${fmt(m.duration, 1)} sn`,
      pos: m.duration < 3 || m.duration > 60 ? 0.4 : 0,
      ref: 'Önerilen 5–40 sn',
      desc: 'Çok hızlı çizim titremeyi gizleyebilir, çok yavaş çizim yavaşlığa (bradikinezi) işaret edebilir.',
    },
    {
      key: 'lifts',
      label: 'Kalem kaldırma',
      value: String(m.lifts),
      pos: m.lifts === 0 ? 0 : m.lifts <= 2 ? 0.4 : 0.8,
      ref: 'İdeal: 0',
      desc: 'Çizim sırasında kalemin/parmağın ekrandan kaç kez kaldırıldığı.',
    },
  ]
  return tiles.map((x) => ({ ...x, status: statusOf(x.pos) }))
}

function MetricTile({ tile, i }) {
  const s = STATUS[tile.status]
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + i * 0.07 }}
      className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <span className={cx('size-2.5 rounded-full', s.dot)} aria-hidden />
          {tile.label}
        </p>
        <Badge color={s.badge}>{s.label}</Badge>
      </div>
      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">{tile.value}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <motion.div
          className={cx('h-full rounded-full bg-gradient-to-r', s.bar)}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(4, tile.pos * 100)}%` }}
          transition={{ delay: 0.3 + i * 0.07, duration: 0.7 }}
        />
      </div>
      <p className="mt-1 text-[11px] font-medium text-slate-500">{tile.ref}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{tile.desc}</p>
    </motion.div>
  )
}

const toD = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)}`).join(' ')

/** Çizimi kalem kaldırma noktalarından parçalara ayırır. */
function splitStrokes(path, breaks = []) {
  const cuts = [0, ...breaks.filter((b) => b > 0 && b < path.length), path.length]
  const out = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const seg = path.slice(cuts[i], cuts[i + 1])
    if (seg.length > 1) out.push(seg)
  }
  return out
}

/** Spiral çizim testi sonucunun görsel raporu. */
export default function SpiralResult({ spiral }) {
  const id = useId()
  const m = spiral.metrics
  const tiles = buildTiles(m)
  const template = useMemo(() => toD(spiralTemplatePoints({ steps: 360 })), [])
  // Her çizgi parçası, toplam nokta sayısındaki payına göre sırayla oynatılır (toplam ~2,4 sn)
  const strokes = useMemo(() => {
    const segs = splitStrokes(spiral.path ?? [], spiral.breaks)
    const total = segs.reduce((s, x) => s + x.length, 0) || 1
    const replay = 2.4
    let acc = 0
    return segs.map((seg) => {
      const delay = 0.2 + (acc / total) * replay
      acc += seg.length
      return { d: toD(seg), delay, duration: Math.max(0.15, (seg.length / total) * replay) }
    })
  }, [spiral.path, spiral.breaks])

  const residuals = spiral.residuals ?? []

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle
            icon={PenLine}
            sub="Kesikli çizgi ekrandaki şablon spiral, renkli çizgi sizin çiziminiz"
            action={
              <Badge color="brand">
                {spiral.hand === 'sol' ? 'Sol el' : 'Sağ el'}
                {spiral.input ? ` · ${INPUT_LABEL[spiral.input] ?? spiral.input}` : ''}
              </Badge>
            }
          >
            Çiziminizin tekrarı
          </CardTitle>
          <div className="relative mx-auto aspect-square w-full max-w-[440px] rounded-3xl border border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="grid-dots pointer-events-none absolute inset-0 rounded-3xl opacity-40" aria-hidden />
            <svg viewBox="0 0 100 100" className="relative size-full" role="img" aria-label="Spiral çiziminizin şablon spiral üzerinde yeniden oynatılması">
              <defs>
                <radialGradient id={`sg${id}`} cx="50" cy="50" r="42" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor={COLORS.brand} />
                  <stop offset="0.55" stopColor={COLORS.violet} />
                  <stop offset="1" stopColor={COLORS.teal} />
                </radialGradient>
              </defs>
              <path d={template} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-brand-500/10" />
              <path d={template} fill="none" strokeWidth="0.35" strokeDasharray="1.2 1.4" className="stroke-slate-400/70 dark:stroke-slate-500/70" />
              <circle cx="50" cy="50" r="1.4" className="fill-brand-500" />
              {strokes.map(({ d, delay, duration }, i) => (
                <motion.path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={`url(#sg${id})`}
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ pathLength: { delay, duration, ease: 'linear' }, opacity: { delay, duration: 0.05 } }}
                />
              ))}
            </svg>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <RiskBadge score={spiral.score} />
            <span>·</span>
            <span>{fmt(m.turns, 1)} tur</span>
            <span>·</span>
            <span>{m.points} nokta</span>
          </div>
        </Card>

        <Card>
          <CardTitle icon={Gauge} sub="Renkler, değerin skorlamada kullanılan eşik aralığındaki konumunu gösterir">
            Çizim ölçümleri
          </CardTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {tiles.map((t, i) => (
              <MetricTile key={t.key} tile={t} i={i} />
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle icon={Spline} sub="Kesikli çizgi, çiziminize uydurulan düzgün spiral (yarıçap açıyla doğrusal artar). Dalgalanmalar sapma ve titremeyi gösterir">
          Yarıçap – açı ilişkisi
        </CardTitle>
        {residuals.length > 2 ? (
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={residuals} margin={{ left: -6, right: 12, top: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="theta" type="number" domain={[0, 'dataMax']} {...axisProps} tickFormatter={(v) => `${fmt(v, 1)} tur`} />
                <YAxis {...axisProps} width={52} tickFormatter={(v) => `%${fmt(v, 0)}`} />
                <Tooltip
                  {...tooltipProps}
                  cursor={{ stroke: COLORS.brand, strokeOpacity: 0.3 }}
                  labelFormatter={(v) => `Açı: ${fmt(v, 2)} tur`}
                  formatter={(v, n) => [`%${fmt(v, 1)}`, n]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="r" name="Sizin yarıçapınız" stroke={COLORS.brand} strokeWidth={2} dot={false} animationDuration={1400} />
                <Line type="linear" dataKey="fit" name="Uydurulan spiral" stroke={COLORS.amber} strokeWidth={2} strokeDasharray="6 5" dot={false} animationDuration={1400} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Grafik için yeterli veri yok.</p>
        )}
      </Card>

      <div className="flex gap-3 rounded-2xl bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
        <Activity className="mt-0.5 size-4.5 shrink-0" aria-hidden />
        <p>
          Spiral skoru: <strong>{spiral.score}/100</strong> (sapma %40, titreme %40, hız değişkenliği %20 ağırlıkla). Ölçümler en küçük kareler ile uydurulan{' '}
          <em>r = a + b·θ</em> spiraline göre hesaplanır.
        </p>
      </div>
      <div className="flex gap-3 rounded-2xl border border-slate-200 p-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          Bu basitleştirilmiş, sezgisel (heuristic) bir dijital sürümdür ve klinik olarak doğrulanmamıştır. Fare ile çizim, dokunmatik ekran veya kaleme göre daha düzensiz
          görünebilir; sonuçları aynı cihazla yapılan testler arasında karşılaştırmak daha anlamlıdır.
        </p>
      </div>
    </div>
  )
}
