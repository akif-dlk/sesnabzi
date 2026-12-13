import { useMemo, useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import dataset from '../../data/dataset.json'
import { COLORS, axisProps, fmt, gridProps, tooltipProps } from '../charts/chartTheme'
import { Segmented } from '../ui/ui'
import { formatDateShort, formatDateTime } from './sessionMeta'
import { KIND_LABELS } from '../../data/tests'
import { MDC } from '../../lib/change'
import { isCurrentVoice } from '../../lib/voiceVersion'

/**
 * Ses skoru ve ses ölçümleri (Fo, Jitter, HNR) yalnızca bugünkü model ve ölçüm yöntemiyle
 * hesaplananlar arasında karşılaştırılabilir (tur 5, bulgu 2: Jitter trendi hiç denetlenmiyordu).
 */
const currentModel = (s) => isCurrentVoice(s.voice)

/**
 * Seçilebilir ölçüt tanımları.
 * - `risk`: 0–100 risk skoru; arka planda Düşük/Orta/Yüksek bantları çizilir.
 * - `ref`: veri setindeki sağlıklı ve Parkinson grup ortalamaları referans çizgisi olarak gösterilir.
 * - `scale`: veri setindeki ham değerin grafikte çarpılacağı katsayı (Jitter oran → %).
 */
const METRICS = {
  combined: { label: 'Birleşik skor', unit: '', digits: 0, risk: true, hint: `Testlerin ağırlıklı birleşimi. Yalnızca aynı türdeki oturumlar karşılaştırılır. Yüksek değer = daha belirgin bulgu. Birleşik skorun tekrar ölçüm gürültüsü ölçülmedi; küçük farkları değişim olarak yorumlamayın.` },
  voice: { label: 'Ses skoru', unit: '', digits: 0, risk: true, hint: `Ses modelinin skoru (0–100). Bir hastalık olasılığı değildir. Güvenilir olmayan ölçümler gösterilmez. Aynı kişinin art arda iki kaydı arasındaki farkların %95'i ${Math.round(MDC)} puanın altındadır; daha büyük farklar da görülebilir.` },
  fo: { label: 'Fo (Hz)', unit: ' Hz', digits: 1, ref: 'Fo_Hz', hint: 'Ortalama temel frekans (perde). Büyük ölçüde cinsiyete bağlıdır; kendi değerinizin zaman içindeki değişimine bakın.' },
  jitter: { label: 'Jitter', unit: '%', digits: 3, ref: 'Jitter', scale: 100, hint: 'Perdenin döngüden döngüye düzensizliği (%). Yüksek değer = daha titrek ses.' },
  hnr: { label: 'HNR', unit: ' dB', digits: 1, ref: 'HNR', hint: 'Harmonik/gürültü oranı. Düşük değer = daha nefesli, pürüzlü ses.' },
}

const OPTIONS = Object.entries(METRICS).map(([value, m]) => ({ value, label: m.label }))

const DAY = 86_400_000

/** Oturumdan seçili ölçütün değerini okur (yoksa null). */
function metricValue(key, s) {
  const f = s.voice?.features
  switch (key) {
    case 'combined':
      // Önceki model sürümüyle hesaplanmış bir ses skoru içeren birleşik skor, yenilerle karşılaştırılamaz
      return s.voice && !currentModel(s) ? null : (s.combined?.score ?? null)
    case 'voice':
      return s.voice && s.voice.reliable !== false && currentModel(s) ? Math.round(s.voice.proba * 100) : null
    case 'fo':
      return f && currentModel(s) ? +f.Fo_Hz.toFixed(2) : null
    case 'jitter':
      return f && currentModel(s) ? +(f.Jitter * 100).toFixed(4) : null
    case 'hnr':
      return f && currentModel(s) ? +f.HNR.toFixed(2) : null
    default:
      return null
  }
}

const BANDS = [
  { y1: 0, y2: 35, fill: COLORS.healthy, label: 'Düşük' },
  { y1: 35, y2: 60, fill: COLORS.amber, label: 'Orta' },
  { y1: 60, y2: 100, fill: COLORS.parkinson, label: 'Yüksek' },
]

/** Zaman içindeki skor ve ses ölçümlerini gösteren trend grafiği. */
export default function TrendChart({ sessions }) {
  const [metric, setMetric] = useState('combined')
  const m = METRICS[metric]

  const { data, xDomain, yDomain, refs, kind, oldModel } = useMemo(() => {
    // Birleşik skor yalnızca aynı test bileşimine sahip oturumlar arasında anlamlıdır: en son skorlu oturumun türü seçilir
    const latest = metric === 'combined' ? [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).find((s) => s.combined) : null
    const kind = latest?.kind ?? null
    const rows = [...sessions]
      .filter((s) => !kind || s.kind === kind)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((s) => ({
        t: new Date(s.createdAt).getTime(),
        value: metricValue(metric, s),
        voice: metricValue('voice', s),
      }))
      .filter((r) => r.value != null || (metric === 'combined' && r.voice != null))

    const ts = rows.map((r) => r.t)
    const min = Math.min(...ts)
    const max = Math.max(...ts)
    const pad = Math.max(DAY, (max - min) * 0.04)
    const xDomain = rows.length ? [min - pad, max + pad] : [0, 1]

    let yDomain = [0, 100]
    let refs = null
    if (m.ref) {
      const st = dataset.stats[m.ref]
      const k = m.scale ?? 1
      refs = { healthy: st.healthy.mean * k, parkinson: st.parkinson.mean * k }
      const vals = [...rows.map((r) => r.value), refs.healthy, refs.parkinson]
      const lo = Math.min(...vals)
      const hi = Math.max(...vals)
      const p = (hi - lo) * 0.15 || Math.abs(hi) * 0.1 || 1
      yDomain = [Math.max(0, lo - p), hi + p]
    }
    const oldModel = metric !== 'none' ? sessions.filter((s) => s.voice && !currentModel(s) && (!kind || s.kind === kind)).length : 0
    return { data: rows, xDomain, yDomain, refs, kind, oldModel }
  }, [sessions, metric, m])

  const valueFmt = (v) => `${fmt(v, m.digits)}${m.unit}`

  return (
    <div>
      <div className="mb-4 overflow-x-auto">
        <Segmented options={OPTIONS} value={metric} onChange={setMetric} label="Grafikte gösterilecek ölçüt" />
      </div>
      <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
        {m.hint}
        {kind && ` Gösterilen tür: ${KIND_LABELS[kind]}.`}
        {oldModel > 0 && ` Modelin ya da ses ölçüm yönteminin önceki bir sürümüyle alınmış ses sonucunu içeren ${oldModel} oturum karşılaştırılamayacağı için gösterilmiyor.`}
      </p>
      {data.length === 0 ? (
        <div className="grid h-72 place-items-center rounded-2xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700">
          Bu ölçüt için henüz kayıt yok. Ses analizi içeren bir test yapın.
        </div>
      ) : (
        <div className="h-80">
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ left: -8, right: 12, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={COLORS.brand} stopOpacity={0.35} />
                  <stop offset="1" stopColor={COLORS.brand} stopOpacity={0} />
                </linearGradient>
              </defs>
              {m.risk &&
                BANDS.map((b) => (
                  <ReferenceArea
                    key={b.label}
                    y1={b.y1}
                    y2={b.y2}
                    fill={b.fill}
                    fillOpacity={0.08}
                    strokeOpacity={0}
                    label={{ value: b.label, position: 'insideTopRight', fontSize: 10, fill: b.fill, fontWeight: 700 }}
                  />
                ))}
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="t" type="number" scale="time" domain={xDomain} tickFormatter={formatDateShort} tickCount={6} {...axisProps} />
              <YAxis domain={yDomain} {...axisProps} width={56} tickFormatter={(v) => fmt(v, m.digits > 1 ? 2 : 0)} allowDataOverflow />
              <Tooltip {...tooltipProps} cursor={{ stroke: COLORS.brand, strokeOpacity: 0.3 }} labelFormatter={(t) => formatDateTime(t)} formatter={(v, name) => [valueFmt(v), name]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {refs && (
                <>
                  <ReferenceLine y={refs.healthy} stroke={COLORS.healthy} strokeDasharray="5 4" label={{ value: 'Sağlıklı ort.', position: 'insideBottomLeft', fontSize: 10, fill: COLORS.healthy }} />
                  <ReferenceLine y={refs.parkinson} stroke={COLORS.parkinson} strokeDasharray="5 4" label={{ value: 'Parkinson ort.', position: 'insideBottomLeft', fontSize: 10, fill: COLORS.parkinson }} />
                </>
              )}
              {metric === 'combined' ? (
                <>
                  <Area name="Birleşik skor" type="monotone" dataKey="value" stroke={COLORS.brand} strokeWidth={2.5} fill="url(#trendFill)" connectNulls dot={{ r: 3.5, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} animationDuration={1100} />
                  <Line name="Ses skoru" type="monotone" dataKey="voice" stroke={COLORS.teal} strokeWidth={2} strokeDasharray="6 3" connectNulls dot={{ r: 3 }} animationDuration={1300} />
                </>
              ) : (
                <Line name={m.label} type="monotone" dataKey="value" stroke={metric === 'voice' ? COLORS.teal : COLORS.violet} strokeWidth={2.5} connectNulls dot={{ r: 3.5, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6 }} animationDuration={1100} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
      {data.length === 1 && <p className="mt-2 text-xs text-slate-500">Eğilim çizgisi için en az iki ölçüm gerekir.</p>}
    </div>
  )
}
