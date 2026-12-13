import { FlaskConical, HeartPulse, Loader2, Shuffle, Users } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { FEATURE_INFO } from '../../data/content'
import dataset from '../../data/dataset.json'
import { predictor } from '../../lib/predictor'
import { fmt } from '../charts/chartTheme'
import { Badge, Button, Card, CardTitle, RiskGauge } from '../ui/ui'
import { BASIC, createMfccCompleter } from './modelUtils'

/** Kaydırıcısı olan özellikler: modelin kullandığı temel ölçümler (ses şiddeti modelde yok). */
const SLIDERS = BASIC.filter((k) => predictor.features.includes(k))

/** Kaydırıcı adımları: her özelliğin ölçeğine uygun hassasiyet. */
const STEP = { Fo_Hz: 0.5, Jitter: 0.00002, Shimmer: 0.0005, HNR: 0.1, NHR: 0.0005, meanIntensity: 0.1 }

/** Değeri adımın katına yuvarlar (kayan nokta gürültüsünü temizleyerek). */
const snap = (v, step) => +(Math.round(v / step) * step).toFixed(6)

/** Kaydırıcı aralıkları: veri setinin %5–%95 aralığı her iki yönde %12 genişletilir (min/max ile sınırlı). */
const RANGE = Object.fromEntries(
  BASIC.map((k) => {
    const s = dataset.stats[k].all
    const pad = (s.p95 - s.p05) * 0.12
    const step = STEP[k]
    return [k, { min: snap(Math.max(s.min, s.p05 - pad), step), max: snap(Math.min(s.max, s.p95 + pad), step), step }]
  }),
)

const meanOf = (group) => Object.fromEntries(BASIC.map((k) => [k, snap(dataset.stats[k][group].mean, STEP[k])]))
const HEALTHY = meanOf('healthy')
const PARKINSON = meanOf('parkinson')

/** Satırlar yüklenene kadar kullanılan yedek MFCC: veri seti ortalamaları. */
const FALLBACK_MFCC = Array.from({ length: 13 }, (_, i) => dataset.stats[`MFCC_${i}`].all.mean)

/** Bir özelliğin kaydırıcısı; altında sağlıklı (yeşil) ve Parkinson (kırmızı) ortalamaları işaretlenir. */
function FeatureSlider({ k, value, onChange }) {
  const info = FEATURE_INFO[k]
  const r = RANGE[k]
  const min = Math.min(r.min, value)
  const max = Math.max(r.max, value)
  const pos = (v) => `${((v - min) / (max - min)) * 100}%`
  const id = `whatif-${k}`
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {info.label}
        </label>
        <span className="font-mono text-sm font-bold text-brand-700 tabular-nums dark:text-brand-300">
          {fmt(value, info.digits)} <span className="text-[11px] font-medium text-slate-500">{info.unit}</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={r.step}
        value={value}
        onChange={(e) => onChange(k, Number(e.target.value))}
        className="mt-1.5 w-full cursor-pointer accent-brand-600"
      />
      <div className="relative h-3" aria-hidden>
        <span className="absolute top-0 h-2.5 w-0.5 -translate-x-1/2 rounded bg-emerald-500" style={{ left: pos(HEALTHY[k]) }} />
        <span className="absolute top-0 h-2.5 w-0.5 -translate-x-1/2 rounded bg-rose-500" style={{ left: pos(PARKINSON[k]) }} />
      </div>
      <div className="flex justify-between text-[10px] text-slate-500">
        <span>{fmt(min, info.digits)}</span>
        <span>{fmt(max, info.digits)}</span>
      </div>
    </div>
  )
}

/**
 * "Ne olur?" laboratuvarı: modelin kullandığı temel akustik özelliği kaydırıcılarla değiştirip
 * modelin Parkinson olasılığının canlı olarak nasıl değiştiğini gösterir.
 * MFCC değerleri, Python'daki `tahmin_et` gibi en yakın 5 kaydın ortalamasıyla tamamlanır.
 */
export default function WhatIfLab({ rows }) {
  const [values, setValues] = useState(HEALTHY)
  const [source, setSource] = useState({ kind: 'healthy' })

  // Kaydırıcı sürüklenirken arayüz akıcı kalsın diye tahmin ertelenmiş değerlerle yapılır
  const deferred = useDeferredValue(values)
  const complete = useMemo(() => (rows ? createMfccCompleter(rows, SLIDERS) : null), [rows])

  const result = useMemo(() => {
    const exclude = source.kind === 'row' ? source.index : -1
    const knn = complete ? complete(deferred, 5, exclude) : { mfcc: FALLBACK_MFCC, neighbors: [] }
    // Model, özellikleri adlarıyla seçer (model.json features); vektör sırası model.json'dan gelir
    const x = predictor.vectorize({ ...deferred, MFCC: knn.mfcc })
    const proba = predictor.riskProba(x)
    const decision = predictor.decisionFunction(x)
    const pdNeighbors = knn.neighbors.filter((i) => rows?.status[i] === 1).length
    return { proba, decision, neighbors: knn.neighbors.length, pdNeighbors }
  }, [deferred, complete, rows, source])

  const score = Math.round(result.proba * 100)

  const setOne = (k, v) => {
    setValues((prev) => ({ ...prev, [k]: v }))
    setSource((s) => (s.kind === 'custom' ? s : { kind: 'custom' }))
  }

  const randomRow = () => {
    if (!rows) return
    const i = Math.floor(Math.random() * rows.basic.length)
    setValues(Object.fromEntries(BASIC.map((k, j) => [k, rows.basic[i][j]])))
    setSource({ kind: 'row', index: i, status: rows.status[i] })
  }

  return (
    <Card className="overflow-hidden">
      <CardTitle icon={FlaskConical} sub="Kaydırıcıları oynatın; her akustik ölçümün modelin kararını hangi yöne ittiğini anında görün">
        Ne olur? Laboratuvarı
      </CardTitle>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Button size="sm" variant={source.kind === 'healthy' ? 'success' : 'secondary'} icon={HeartPulse} onClick={() => { setValues(HEALTHY); setSource({ kind: 'healthy' }) }}>
          Sağlıklı ortalaması
        </Button>
        <Button size="sm" variant={source.kind === 'parkinson' ? 'danger' : 'secondary'} icon={Users} onClick={() => { setValues(PARKINSON); setSource({ kind: 'parkinson' }) }}>
          Parkinson ortalaması
        </Button>
        <Button size="sm" variant={source.kind === 'row' ? 'primary' : 'secondary'} icon={rows ? Shuffle : Loader2} onClick={randomRow} disabled={!rows}>
          Rastgele kayıt
        </Button>
        {source.kind === 'row' && (
          <>
          <Badge color={source.status === 1 ? 'rose' : 'emerald'}>
            Kayıt #{source.index + 1} · gerçek etiket: {source.status === 1 ? 'Parkinson' : 'Sağlıklı'}
          </Badge>
          <Badge color="slate" title="Veri setinin ~%80'i modelin eğitiminde kullanıldı; bu kayıtlarda model olduğundan isabetli görünebilir">
            Büyük olasılıkla eğitim verisinden
          </Badge>
          </>
        )}
        {source.kind === 'custom' && <Badge color="brand">Özel değerler</Badge>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {SLIDERS.map((k) => (
            <FeatureSlider key={k} k={k} value={values[k]} onChange={setOne} />
          ))}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 sm:col-span-2">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-0.5 rounded bg-emerald-500" /> Sağlıklı ortalaması
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-0.5 rounded bg-rose-500" /> Parkinson ortalaması
            </span>
            <span>Aralık: veri setinin %5–%95 dilimi (biraz genişletilmiş)</span>
          </p>
        </div>

        <div className="flex flex-col items-center justify-center rounded-3xl bg-slate-50 p-5 dark:bg-slate-800/40">
          <RiskGauge score={score} size={240} label="Model olasılığı" sub={`Karar değeri f(x) = ${fmt(result.decision, 3)}`} />
          <p className="mt-4 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {result.neighbors > 0 ? (
              <>
                MFCC değerleri en yakın {result.neighbors} gerçek kayıttan tamamlandı ({result.pdNeighbors} Parkinson, {result.neighbors - result.pdNeighbors} sağlıklı).
              </>
            ) : (
              'Kayıtlar yüklenene kadar MFCC için veri seti ortalaması kullanılıyor.'
            )}
          </p>
        </div>
      </div>

      <p className="mt-6 rounded-2xl bg-brand-50/70 p-4 text-xs leading-relaxed text-brand-900 dark:bg-brand-500/10 dark:text-brand-200">
        Bu bir tanı değil, modelin iç işleyişini gösteren bir deneydir: örneğin HNR'yi düşürüp Jitter'ı artırdığınızda olasılığın yükselmesi, modelin "daha hırıltılı ve
        düzensiz ses" örüntüsünü Parkinson ile ilişkilendirdiğini gösterir. Gerçek ses testinde 13 MFCC değeri doğrudan kaydınızdan hesaplanır.
      </p>
    </Card>
  )
}
