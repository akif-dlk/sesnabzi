import { motion } from 'framer-motion'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarDays, FileSearch, History as HistoryIcon, Minus, Printer, RotateCcw, Save, Stethoscope } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Page } from '../components/layout/Layout'
import SpiralResult from '../components/tests/SpiralResult'
import SurveyResult from '../components/tests/SurveyResult'
import TappingResult from '../components/tests/TappingResult'
import VoiceResult from '../components/tests/VoiceResult'
import { Badge, Button, Card, CardTitle, Disclaimer, EmptyState, PageHeader, Progress, RiskGauge } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { KIND_LABELS, TEST_BY_KEY } from '../data/tests'
import { PART_LABELS, PART_SOURCE, adviceFor, combineScores, levelOf, sessionParts } from '../lib/scoring'
import { MDC, changeKind, comparablePair } from '../lib/change'
import { MODEL } from '../lib/predictor'
import metrics from '../data/metrics.json'

const SECTION = {
  voice: VoiceResult,
  spiral: SpiralResult,
  tapping: TappingResult,
  survey: SurveyResult,
}

const DELTA_TITLE = {
  up: 'Önceki aynı türdeki teste göre ölçüm gürültüsünden büyük bir artış',
  down: 'Önceki aynı türdeki teste göre ölçüm gürültüsünden büyük bir azalış',
  noise: `Ölçüm gürültüsü içinde: aynı kişinin art arda iki kaydı arasındaki farkların %95'i ${Math.round(MDC)} puanın altındadır`,
  unknown: 'Bu sezgisel testin tekrar ölçüm gürültüsü bilinmiyor; küçük farkları değişim olarak yorumlamayın',
}

/** Önceki teste göre fark. Yalnızca ölçüm gürültüsünü aşan değişim renkli ok alır (bkz. lib/change.js). */
function Delta({ part, now, prev }) {
  if (prev == null || now == null) return null
  const d = now - prev
  const kind = changeKind(part, d)
  const Icon = kind === 'up' ? ArrowUpRight : kind === 'down' ? ArrowDownRight : Minus
  const color = kind === 'up' ? 'text-rose-600' : kind === 'down' ? 'text-emerald-600' : 'text-slate-500'
  return (
    <span className={cx('inline-flex items-center gap-0.5 text-xs font-semibold', color)} title={DELTA_TITLE[kind]}>
      <Icon className="size-3.5" />
      {d > 0 ? '+' : ''}
      {d}
    </span>
  )
}

const RT = metrics.retest

/**
 * Tek ölçümün kararsızlığı (tur 4, bulgu 3): aynı oturumdaki 3 klinik kaydın kişilerin ~%31'inde
 * farklı bantlara düştüğü kullanıcıya söylenir.
 */
function SingleMeasureNote() {
  return (
    <p className="mt-4 max-w-sm rounded-xl bg-slate-50 px-3 py-2 text-center text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
      <strong className="text-slate-700 dark:text-slate-300">Tek ölçüm kararlı değildir.</strong> Klinik veri setinde aynı oturumda alınan üç kayıt,{' '}
      {RT.speakers} kişiden {RT.speakersCrossingBand} kişide (%{Math.round((100 * RT.speakersCrossingBand) / RT.speakers)}) farklı bantlara düştü. Sonuç bir bant
      sınırına yakınsa testi aynı gün iki kez daha tekrarlayın.
    </p>
  )
}

/** Bir test oturumunun ayrıntılı sonuç raporu (yazdırılabilir). */
export default function Result() {
  const { id } = useParams()
  const { sessions, profile, updateSession } = useAppData()
  const toast = useToast()
  const session = sessions.find((s) => s.id === id)
  const [note, setNote] = useState(session?.note ?? '')
  // Başka bir sonuca geçildiğinde (aynı bileşen, farklı id) not taslağı o oturumun notuyla yenilenir
  const [noteFor, setNoteFor] = useState(id)
  if (noteFor !== id) {
    setNoteFor(id)
    setNote(session?.note ?? '')
  }

  // Aynı türden bir önceki oturum (ilerleme karşılaştırması için)
  const previous = useMemo(() => {
    if (!session) return null
    return sessions.filter((s) => s.kind === session.kind && s.createdAt < session.createdAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  }, [sessions, session])

  if (!session) {
    return (
      <Page>
        <EmptyState icon={FileSearch} title="Sonuç bulunamadı" action={<Button to="/gecmis">Geçmişe git</Button>}>
          Bu sonuç silinmiş olabilir ya da başka bir tarayıcıda kaydedilmiş. Veriler yalnızca kaydedildikleri tarayıcıda saklanır.
        </EmptyState>
      </Page>
    )
  }

  const parts = sessionParts(session)
  // Karşılaştırma yalnızca aynı model sürümüyle hesaplanan ses skorları ve iki oturumda da olan testler arasında
  const prevParts = previous ? comparablePair(session, previous, MODEL.version).prev : {}
  // Birleşik skor kayıttan okunmaz, her açılışta alt skorlardan yeniden hesaplanır (eski/bozuk kayıtlara karşı)
  const combined = combineScores(parts)
  const level = combined ? levelOf(combined.score) : null
  const date = new Date(session.createdAt)
  const doneParts = Object.keys(SECTION).filter((k) => session[k])
  const age = profile.birthYear ? date.getFullYear() - Number(profile.birthYear) : null

  return (
    <Page>
      <PageHeader
        eyebrow={KIND_LABELS[session.kind]}
        icon={Stethoscope}
        title={session.kind === 'full' ? 'Ön Tarama Raporunuz' : `${KIND_LABELS[session.kind]} Sonucunuz`}
        actions={
          <>
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Yazdır / PDF
            </Button>
            <Button variant="secondary" icon={RotateCcw} to={session.kind === 'full' ? '/tarama' : TEST_BY_KEY[session.kind].route}>
              Tekrarla
            </Button>
          </>
        }
      >
        <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" />
            {date.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}
          </span>
          {profile.name && <span>{profile.name}</span>}
          {age && <span>{age} yaş</span>}
          {session.demo && <Badge color="amber">Örnek veri</Badge>}
        </span>
      </PageHeader>

      {/* Özet */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="flex flex-col items-center justify-center lg:col-span-2">
          {combined ? (
            <RiskGauge
              score={combined.score}
              label={combined.contributions.length > 1 ? 'Birleşik skor' : PART_LABELS[combined.contributions[0].key]}
              sub={`Testlerin %${combined.coverage} ağırlığı tamamlandı`}
            />
          ) : null}
          {combined && parts.voice != null && <SingleMeasureNote />}
          {!combined && (
            <div className="py-10 text-center">
              <AlertTriangle className="mx-auto size-10 text-amber-500" aria-hidden />
              <p className="mt-3 text-lg font-bold text-slate-900 dark:text-white">Skor hesaplanamadı</p>
              <p className="mt-1 max-w-xs text-sm text-slate-600 dark:text-slate-400">Ölçüm güvenilir değil. Ayrıntılar aşağıda; testi tekrarlayabilirsiniz.</p>
            </div>
          )}
        </Card>
        <Card className="lg:col-span-3">
          <CardTitle sub="Ses skoru veriyle eğitilmiş modelden, diğerleri doğrulanmamış sezgisel kurallardan gelir">Test bazında sonuçlar</CardTitle>
          <div className="space-y-4">
            {Object.keys(SECTION).map((k, i) => {
              const v = parts[k]
              const meta = TEST_BY_KEY[k]
              const contrib = combined?.contributions.find((c) => c.key === k)
              const unreliable = v == null && session[k] != null
              return (
                <motion.div key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 * i }}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                      <meta.icon className="size-4 text-brand-500" />
                      {meta.title}
                      <Badge color={PART_SOURCE[k] === 'model' ? 'brand' : 'slate'}>{PART_SOURCE[k] === 'model' ? 'Model' : 'Sezgisel'}</Badge>
                      {contrib && <span className="text-xs font-normal text-slate-500">ağırlık %{Math.round(contrib.weight * 100)}</span>}
                    </span>
                    {unreliable ? (
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Güvenilir değil · skora katılmadı</span>
                    ) : v == null ? (
                      <Link to={meta.route} className="text-xs font-semibold text-brand-600 hover:underline">
                        Yapılmadı · şimdi yap
                      </Link>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Delta part={k} now={v} prev={prevParts[k]} />
                        <span className="font-mono font-bold" style={{ color: levelOf(v).color }}>
                          {v}
                        </span>
                      </span>
                    )}
                  </div>
                  <Progress
                    value={v ?? 0}
                    color={v == null ? 'from-slate-300 to-slate-300' : v >= 60 ? 'from-rose-500 to-pink-500' : v >= 35 ? 'from-amber-400 to-orange-500' : 'from-emerald-400 to-teal-500'}
                  />
                </motion.div>
              )
            })}
          </div>
          {level && (
          <div
            className={cx(
              'mt-6 rounded-2xl p-4 text-sm leading-relaxed',
              level.key === 'high'
                ? 'bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200'
                : level.key === 'mid'
                  ? 'bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200'
                  : 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200',
            )}
          >
            <strong>Değerlendirme: </strong>
            {adviceFor(level.key, { hasVoice: parts.voice != null })}
          </div>
          )}
          {combined && combined.contributions.length > 1 && (
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Birleşik skor, test skorlarının ağırlıklı ortalamasıdır. Ağırlıklar ve Düşük/Orta/Yüksek eşikleri (35 ve 60) bu proje için seçilmiş tasarım kararlarıdır; klinik bir
              kaynaktan gelmez. Bantların ne anlama geldiği (olabilirlik oranları, Model sayfası) yalnızca ses skoru için verilerle sınandı; birleşik skor için sınanmadı.
            </p>
          )}
        </Card>
      </div>

      {/* Ayrıntılar */}
      {doneParts.map((k) => {
        const Section = SECTION[k]
        const meta = TEST_BY_KEY[k]
        return (
          <section key={k} className="mt-12">
            <h2 className="mb-5 flex items-center gap-3 text-2xl font-extrabold text-slate-900 dark:text-white">
              <span className={cx('grid size-10 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg', meta.gradient)}>
                <meta.icon className="size-5" />
              </span>
              {meta.title}
              {parts[k] != null ? <Badge color={levelOf(parts[k]).tw}>{parts[k]} / 100</Badge> : <Badge color="amber">Güvenilir değil</Badge>}
            </h2>
            <Section {...{ [k]: session[k] }} />
          </section>
        )
      })}

      {/* Not */}
      <Card className="no-print mt-12">
        <CardTitle sub="Örneğin: o gün yorgundum, soğuk algınlığım vardı, ilaç saatinden önce yaptım…">Bu teste not ekleyin</CardTitle>
        <textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Notunuz (isteğe bağlı)" />
        <div className="mt-3 flex flex-wrap justify-between gap-3">
          <Button
            icon={Save}
            onClick={() => {
              updateSession(session.id, { note: note.trim() })
              toast('Not kaydedildi.')
            }}
          >
            Notu kaydet
          </Button>
          <Button variant="secondary" icon={HistoryIcon} to="/gecmis">
            Tüm geçmişim
          </Button>
        </div>
      </Card>
      {session.note && <p className="mt-6 hidden text-sm print:block">Not: {session.note}</p>}

      <Disclaimer className="mt-10" />
    </Page>
  )
}
