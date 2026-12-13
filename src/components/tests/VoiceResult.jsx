import { motion } from 'framer-motion'
import { Activity, AlertTriangle, AudioLines, Info, Radar as RadarIcon, Waves } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import dataset from '../../data/dataset.json'
import { FEATURE_INFO, MFCC_INFO } from '../../data/content'
import { COLORS, axisProps, fmt, gridProps, tooltipProps } from '../charts/chartTheme'
import { Badge, Card, CardTitle } from '../ui/ui'
import { cx } from '../../lib/cx'
import { num } from '../../lib/format'
import { MODEL } from '../../lib/predictor'
import { ZONE_LABEL, featureZone } from '../../lib/featureZone'
import { isCurrentVoice } from '../../lib/voiceVersion'
import { F0_MAX, F0_MIN } from '../../lib/audio/features'
import { SNR_MIN_DB, SNR_WARN_DB } from '../../lib/audio/quality'

/**
 * Gösterilen temel ölçümler: modelin kullandıkları + bilgi amaçlı Fo (cinsiyete bağlı olduğu için modelde yok).
 * Ses şiddeti mikrofon uzaklığına bağlı olduğu için gösterilmez.
 */
/**
 * Ölçümün geçerliliğini sınırlayan durumlar: perde (tur 5, bulgu 7) ve ortam gürültüsü (bulgu 6).
 * Skoru engellemez, kullanıcıya söyler.
 */
function PitchNotes({ fo, octaveJumpRatio = 0, noiseUnknown = false, snrDb = null }) {
  const notes = []
  if (noiseUnknown)
    notes.push('Bu kayıtta sessiz bölüm olmadığı için ortam gürültüsü ölçülemedi. Gürültü skoru yükseltir; kayıt gürültülü bir ortamda alındıysa sonucu temkinle okuyun.')
  if (snrDb != null && snrDb >= SNR_MIN_DB && snrDb < SNR_WARN_DB)
    notes.push(`Ortamda gürültü vardı (sinyal/gürültü ${Math.round(snrDb)} dB). Bu düzeyde gürültü skoru yaklaşık 6–14 puan yükseltebilir.`)
  if (fo > 300)
    notes.push(
      `Perdeniz yüksek (${Math.round(fo)} Hz). 16 kHz örneklemede bir döngü ${Math.round(16000 / fo)} örnekten kısa olduğu için Jitter olduğundan yüksek ölçülebilir; veri setinde bu perdede az kayıt var.`,
    )
  if (fo < 75) notes.push(`Perdeniz ölçüm aralığının alt kenarında (${Math.round(fo)} Hz; ölçülebilen aralık ${F0_MIN}–${F0_MAX} Hz).`)
  if (octaveJumpRatio > 0.1)
    notes.push(
      `Perde izinde oktav sıçramaları var (çerçevelerin %${Math.round(octaveJumpRatio * 100)}'i). Ses çatallı (diplofoni) ya da kararsız olabilir; bu durumda Jitter ve Shimmer güvenilir ölçülemez.`,
    )
  if (!notes.length) return null
  return (
    <div className="flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-100">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <ul className="space-y-1">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  )
}

const BASIC = ['Fo_Hz', ...['Jitter', 'Shimmer', 'HNR', 'NHR'].filter((k) => MODEL.features.includes(k))]

const featureName = (k) => (k.startsWith('MFCC_') ? `MFCC ${k.slice(5)}` : FEATURE_INFO[k]?.label ?? k)

/** Özelliği tüm veri setinin 5.–95. yüzdelik aralığına göre 0–100 konuma taşır. */
function position(key, value) {
  const s = dataset.stats[key].all
  return Math.max(0, Math.min(100, ((value - s.p05) / (s.p95 - s.p05)) * 100))
}

function FeatureRow({ k, value, i }) {
  const info = FEATURE_INFO[k]
  const st = dataset.stats[k]
  const zone = featureZone(st, value)
  const pos = position(k, value)
  const ph = position(k, st.healthy.mean)
  const pp = position(k, st.parkinson.mean)
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }} className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-slate-900 dark:text-white">{info.label}</p>
          <p className="mt-0.5 text-xs text-slate-500">{info.desc}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-bold text-slate-900 dark:text-white">
            {fmt(value, info.digits)} <span className="text-xs font-medium text-slate-500">{info.unit}</span>
          </p>
          {k === 'Fo_Hz' ? (
            // Temel frekans büyük ölçüde cinsiyete bağlıdır; veri setindeki grup farkı cinsiyet oranından da gelir
            <Badge color="slate" title="Kadın sesleri erkeklerden belirgin biçimde daha yüksektir; bu yüzden model bu ölçümü kullanmaz">
              Cinsiyete bağlı · modelde yok
            </Badge>
          ) : (
            <Badge color={{ healthy: 'emerald', between: 'slate', parkinson: 'amber' }[zone]} title="Veri setindeki grup ortalamalarına göre konum; tek başına bir anlam taşımaz">
              {ZONE_LABEL[zone]}
            </Badge>
          )}
        </div>
      </div>
      {/* Referans çubuğu: veri setinin %5–%95 aralığı */}
      <div className="relative mt-5 mb-2 h-2 rounded-full bg-gradient-to-r from-slate-200 via-slate-200 to-slate-200 dark:from-slate-800 dark:to-slate-800">
        <span className="absolute -top-1 h-4 w-0.5 rounded bg-emerald-500" style={{ left: `${ph}%` }} title="Sağlıklı ortalaması" />
        <span className="absolute -top-1 h-4 w-0.5 rounded bg-rose-500" style={{ left: `${pp}%` }} title="Parkinson ortalaması" />
        <motion.span
          className="absolute -top-1.5 size-5 -translate-x-1/2 rounded-full border-4 border-white bg-brand-600 shadow-lg dark:border-slate-900"
          initial={{ left: '50%', scale: 0 }}
          animate={{ left: `${pos}%`, scale: 1 }}
          transition={{ delay: 0.3 + i * 0.07, type: 'spring', stiffness: 120 }}
          title="Sizin değeriniz"
        />
      </div>
      <div className="flex justify-between text-[11px] text-slate-500">
        <span>
          <span className="text-emerald-600">▍</span>Sağlıklı ort. {fmt(st.healthy.mean, info.digits)}
        </span>
        <span>
          <span className="text-rose-600">▍</span>Parkinson ort. {fmt(st.parkinson.mean, info.digits)}
        </span>
      </div>
    </motion.div>
  )
}

/** Ses testi sonucunun ayrıntılı görsel raporu. */
export default function VoiceResult({ voice }) {
  const f = voice.features

  // Radar: her özellik için z-skoru (veri seti ortalamasına göre), Parkinson yönünde pozitif olacak şekilde.
  // Fo radarda yok (tur 5, bulgu 4): cinsiyete bağlı perde, erkek sesini "Parkinson yönünde" gösteriyordu.
  const radar = BASIC.filter((k) => k !== 'Fo_Hz').map((k) => {
    const s = dataset.stats[k]
    const dir = FEATURE_INFO[k].pdDirection === 'up' ? 1 : -1
    const z = (v) => Math.max(-3, Math.min(3, (dir * (v - s.all.mean)) / s.all.std))
    return { feature: FEATURE_INFO[k].label.split(' (')[0], Siz: +z(f[k]).toFixed(2), Sağlıklı: +z(s.healthy.mean).toFixed(2), Parkinson: +z(s.parkinson.mean).toFixed(2) }
  })

  const mfcc = f.MFCC.map((v, i) => ({
    name: `C${i}`,
    Siz: +v.toFixed(3),
    Sağlıklı: dataset.stats[`MFCC_${i}`].healthy.mean,
    Parkinson: dataset.stats[`MFCC_${i}`].parkinson.mean,
  })).slice(1) // MFCC_0 genel enerjidir, ölçeği farklı olduğu için grafikte gösterilmez

  const contour = (voice.contour ?? []).map((c) => ({ t: c.t, f0: c.f0, seviye: +(c.rms * 100).toFixed(2) }))
  const f0s = contour.map((c) => c.f0)
  const f0min = Math.floor(Math.min(...f0s) - 10)
  const f0max = Math.ceil(Math.max(...f0s) + 10)

  return (
    <div className="space-y-6">
      {!isCurrentVoice(voice) && (
        <p className="rounded-2xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          {voice.modelVersion !== MODEL.version
            ? 'Bu ses skoru modelin önceki bir sürümüyle hesaplandı. Model o tarihten sonra yeniden eğitildiği için skor, yeni ölçümlerle doğrudan karşılaştırılamaz.'
            : 'Bu ses sonucu ölçüm yönteminin önceki bir sürümüyle alındı (Jitter ve Shimmer o zaman döngü döngü ölçülmüyordu, değerler sistematik olarak düşük çıkıyordu). Skor, yeni ölçümlerle doğrudan karşılaştırılamaz ve geçmiş grafiğinde gösterilmez.'}
        </p>
      )}
      <PitchNotes fo={f.Fo_Hz} octaveJumpRatio={voice.octaveJumpRatio} noiseUnknown={voice.source === 'file' && voice.quality != null && voice.quality.snrDb == null} snrDb={voice.quality?.snrDb ?? null} />
      {voice.reliable === false && (
        <div role="alert" className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">Bu ölçüm güvenilir değil, skora katılmadı</p>
            <p className="mt-1 leading-relaxed">
              {voice.unreliableReason === 'noise' ? (
                <>
                  Ortam gürültüsü çok yüksekti{voice.quality?.snrDb != null && ` (sinyal/gürültü ${Math.round(voice.quality.snrDb)} dB)`}. Gürültü, sesi olduğundan daha
                  pürüzlü gösterir ve skoru yükseltir.
                </>
              ) : voice.unreliableReason === 'clipping' ? (
                <>
                  Ses çok yüksekti ve kırpıldı (örneklerin %{fmt((voice.quality?.clippedRatio ?? 0) * 100, 1)}&apos;i en üst seviyede). Kırpılmış seste dalga tepeleri
                  düzleşir; Shimmer olduğundan çok düşük, Jitter yüksek ölçülür. Mikrofondan biraz uzaklaşın ya da daha yumuşak söyleyin.
                </>
              ) : voice.unreliableReason === 'short' ? (
                <>Kayıtta yeterince uzun kesintisiz ses yoktu. Jitter ve Shimmer güvenilir ölçülemez; en az 3 saniye kesintisiz &quot;Aaaa&quot; gerekir.</>
              ) : (
                <>
                  {(voice.outOfRange ?? []).map((o) => featureName(o.feature)).join(', ') || 'Bazı özellikler'} değeri modelin eğitildiği kayıtların aralığının çok
                  dışında. Böyle bir girdide model gerçek bir tahmin yapamaz, varsayılan bir değer döndürür.
                </>
              )}{' '}
              Sessiz bir ortamda, mikrofona 15–20 cm uzaklıkta, sabit ve rahat bir &quot;Aaaa&quot; ile tekrar deneyin.
            </p>
          </div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={RadarIcon} sub="Modele giren ölçümler. Dışa doğru büyüme = Parkinson ile ilişkili yön (z-skoru)">
            Ses profiliniz
          </CardTitle>
          <div className="h-80">
            <ResponsiveContainer>
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid className="stroke-slate-200 dark:stroke-slate-700" />
                <PolarAngleAxis dataKey="feature" tick={{ fontSize: 11, fill: 'currentColor' }} className="text-slate-600 dark:text-slate-300" />
                <Radar name="Sağlıklı ort." dataKey="Sağlıklı" stroke={COLORS.healthy} fill={COLORS.healthy} fillOpacity={0.12} />
                <Radar name="Parkinson ort." dataKey="Parkinson" stroke={COLORS.parkinson} fill={COLORS.parkinson} fillOpacity={0.12} />
                <Radar name="Siz" dataKey="Siz" stroke={COLORS.brand} fill={COLORS.brand} fillOpacity={0.35} strokeWidth={2.5} animationDuration={1200} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip {...tooltipProps} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle icon={Activity} sub="Kayıt boyunca temel frekansın (perde) değişimi. Düz çizgi = kararlı ses">
            Perde (Fo) eğrisi
          </CardTitle>
          {contour.length > 2 ? (
            <div className="h-80">
              <ResponsiveContainer>
                <AreaChart data={contour} margin={{ left: -10, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="f0g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={COLORS.brand} stopOpacity={0.4} />
                      <stop offset="1" stopColor={COLORS.brand} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="t" {...axisProps} minTickGap={28} tickFormatter={(v) => `${num(v)} sn`} />
                  <YAxis domain={[f0min, f0max]} {...axisProps} unit=" Hz" width={64} />
                  <Tooltip {...tooltipProps} formatter={(v, n) => (n === 'f0' ? [`${fmt(v, 1)} Hz`, 'Perde'] : v)} labelFormatter={(v) => `${fmt(v, 2)} sn`} />
                  <Area type="monotone" dataKey="f0" stroke={COLORS.brand} strokeWidth={2.2} fill="url(#f0g)" animationDuration={1400} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Perde eğrisi için yeterli veri yok.</p>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle icon={Waves} sub="Sizin değeriniz (mavi nokta), veri setindeki sağlıklı (yeşil) ve Parkinson (kırmızı) grup ortalamalarıyla karşılaştırılır">
          {BASIC.length} temel akustik ölçüm
        </CardTitle>
        <div className="grid gap-4 md:grid-cols-2">
          {BASIC.map((k, i) => (
            <FeatureRow key={k} k={k} value={f[k]} i={i} />
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle icon={AudioLines} sub={MFCC_INFO}>
          Tını profili (MFCC 1–12)
        </CardTitle>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={mfcc} margin={{ left: -16 }}>
              <CartesianGrid {...gridProps} vertical={false} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis {...axisProps} />
              <Tooltip {...tooltipProps} formatter={(v) => fmt(v, 3)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Sağlıklı" fill={COLORS.healthy} radius={[4, 4, 0, 0]} fillOpacity={0.55} />
              <Bar dataKey="Parkinson" fill={COLORS.parkinson} radius={[4, 4, 0, 0]} fillOpacity={0.55} />
              <Bar dataKey="Siz" fill={COLORS.brand} radius={[4, 4, 0, 0]} animationDuration={1200} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className={cx('flex gap-3 rounded-2xl p-4 text-sm', 'bg-slate-100 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300')}>
        <Info className="mt-0.5 size-4.5 shrink-0" />
        <p>
          Kaynak: <strong>{voice.sourceLabel}</strong> · {num(voice.duration)} sn · {voice.voicedFrames} sesli çerçeve · Model karar değeri {fmt(voice.decision, 3)}. Model,
          mikrofon uzaklığından etkilenmeyen {MODEL.features.length} özellik kullanır (ses şiddeti ve MFCC 0 kullanılmaz). Ölçümler klinik ortamda toplanmış bir veri setiyle
          karşılaştırılır; tarayıcıdaki ölçüm yöntemi veri setindekinin bir yaklaşımıdır ve cihazdan cihaza farklılık gösterebilir.
        </p>
      </div>
    </div>
  )
}
