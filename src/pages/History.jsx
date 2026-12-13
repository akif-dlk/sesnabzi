import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  CalendarDays,
  CalendarClock,
  ChartLine,
  Database,
  Eye,
  FileJson,
  FileSpreadsheet,
  FlaskConical,
  Gauge,
  History as HistoryIcon,
  ListChecks,
  Mic,
  Minus,
  Pencil,
  Printer,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { COLORS, axisProps, gridProps, tooltipProps } from '../components/charts/chartTheme'
import ActivityHeatmap from '../components/history/ActivityHeatmap'
import TrendChart from '../components/history/TrendChart'
import { buildDemoSessions } from '../components/history/demoData'
import { predictor } from '../lib/predictor'
import { KIND_META, PART_SHORT, dayKey, formatDateLong, formatDateTime, kindMeta, mean, relativeTime } from '../components/history/sessionMeta'
import { Page } from '../components/layout/Layout'
import { Badge, Button, Card, CardTitle, Disclaimer, EmptyState, Modal, PageHeader, RiskBadge, Segmented, StatCard } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { LEVELS, PART_LABELS, WEIGHTS, levelOf, sessionParts } from '../lib/scoring'
import { buildBackup, downloadFile, sessionsToCsv } from '../lib/storage'
import { changeKind, comparablePair } from '../lib/change'
import { MODEL } from '../lib/predictor'
import { isCurrentVoice } from '../lib/voiceVersion'

/** Risk seviyesi anahtarını grafik rengine eşler (SVG `fill` özelliği CSS değişkeni kabul etmeyebilir). */
const LEVEL_FILL = { low: COLORS.healthy, mid: COLORS.amber, high: COLORS.parkinson }
/** Risk seviyesini StatCard renk temasına eşler. */
const LEVEL_STAT = { low: 'teal', mid: 'amber', high: 'rose' }

const KIND_OPTIONS = [{ value: 'all', label: 'Tümü' }, ...Object.entries(KIND_META).map(([value, m]) => ({ value, label: m.label }))]

const SORTS = {
  new: { label: 'Yeni → Eski', fn: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) },
  old: { label: 'Eski → Yeni', fn: (a, b) => new Date(a.createdAt) - new Date(b.createdAt) },
  score: { label: 'Skor (yüksek → düşük)', fn: (a, b) => (b.combined?.score ?? -1) - (a.combined?.score ?? -1) },
}

const PAGE_SIZE = 12

/**
 * Yüklemede beliren bölüm sarmalayıcısı. Görünüm alanına girince değil bağlanınca canlandırılır;
 * böylece kaydırılmamış bölümler de yazdırma çıktısında görünür kalır.
 */
function Section({ delay = 0, className, children }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  )
}

const capitalize = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1)

/* ------------------------------------------------------------------ KPI kartları */

/** Üst bölümdeki dört özet kartı: toplam test, son skor (eğilimle), ortalama ses skoru, son test tarihi. */
function KpiCards({ sessions }) {
  const scored = sessions.filter((s) => s.combined)
  const last = scored[0]
  // Farklı türdeki oturumların birleşik skorları aynı testleri içermez: yalnızca aynı türle karşılaştırılır
  const prev = last ? scored.find((s) => s !== last && s.kind === last.kind) : null
  // Ses skorları farklı model sürümlerindense ya da test bileşimi farklıysa ortak kısım karşılaştırılır
  const pair = last && prev ? comparablePair(last, prev, MODEL.version) : null
  const delta = pair && pair.combinedNow != null && pair.combinedPrev != null ? pair.combinedNow - pair.combinedPrev : null
  const voiceVals = sessions
    .filter((s) => isCurrentVoice(s.voice))
    .map((s) => sessionParts(s).voice)
    .filter((v) => v != null)
  const avgVoice = mean(voiceVals)
  const fullCount = sessions.filter((s) => s.kind === 'full').length

  let trendHint = 'Karşılaştırma için aynı türde ikinci ölçüm gerekli'
  if (delta != null) {
    const kind = changeKind('combined', delta)
    const [Icon, cls, text] =
      kind === 'up'
        ? [TrendingUp, 'text-rose-600 dark:text-rose-400', `+${delta} puan (önceki ${pair.combinedPrev})`]
        : kind === 'down'
          ? [TrendingDown, 'text-emerald-600 dark:text-emerald-400', `${delta} puan (önceki ${pair.combinedPrev})`]
          : kind === 'noise'
            ? [Minus, 'text-slate-500', `${delta > 0 ? '+' : ''}${delta} puan · ölçüm gürültüsü içinde`]
            : [Minus, 'text-slate-500', `${delta > 0 ? '+' : ''}${delta} puan (önceki ${pair.combinedPrev}) · tekrar ölçüm gürültüsü bilinmiyor`]
    trendHint = (
      <span className={cx('inline-flex items-center gap-1 font-semibold', cls)}>
        <Icon className="size-3.5" aria-hidden />
        {text}
      </span>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={ListChecks} label="Toplam test" value={sessions.length} hint={`${fullCount} tam tarama · ${sessions.length - fullCount} tekil test`} />
      <StatCard
        icon={Gauge}
        label="Son birleşik skor"
        value={last ? last.combined.score : '—'}
        color={last ? LEVEL_STAT[levelOf(last.combined.score).key] : 'brand'}
        hint={last ? trendHint : 'Henüz skorlu oturum yok'}
      />
      <StatCard
        icon={Mic}
        label="Ortalama ses skoru"
        value={avgVoice ?? '—'}
        decimals={1}
        color="teal"
        hint={voiceVals.length ? `Şu anki modelle yapılmış ${voiceVals.length} ses ölçümünün ortalaması (0–100)` : 'Şu anki modelle ses analizi yapılmadı'}
      />
      <StatCard icon={CalendarClock} label="Son test" value={capitalize(relativeTime(sessions[0].createdAt))} color="amber" hint={formatDateLong(sessions[0].createdAt)} />
    </div>
  )
}

/* ------------------------------------------------------------------ Alt skor dağılımı */

/** Test türlerine göre ortalama ve son alt skorları gösteren yatay çubuk grafik. */
function BreakdownChart({ sessions }) {
  const rows = useMemo(
    () =>
      Object.keys(PART_LABELS).map((key) => {
        const vals = sessions.map((s) => sessionParts(s)[key]).filter((v) => v != null)
        const avg = mean(vals)
        return { key, name: PART_SHORT[key], full: PART_LABELS[key], avg: avg == null ? null : Math.round(avg), last: vals[0] ?? null, n: vals.length }
      }),
    [sessions],
  )
  const present = rows.filter((r) => r.n > 0)

  return (
    <>
      {present.length ? (
        <div className="h-60">
          <ResponsiveContainer>
            <BarChart data={present} layout="vertical" margin={{ left: 0, right: 28, top: 4, bottom: 0 }} barGap={3}>
              <CartesianGrid {...gridProps} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} {...axisProps} ticks={[0, 35, 60, 100]} />
              <YAxis type="category" dataKey="name" {...axisProps} width={64} />
              <ReferenceLine x={35} stroke={COLORS.amber} strokeDasharray="4 4" strokeOpacity={0.6} />
              <ReferenceLine x={60} stroke={COLORS.parkinson} strokeDasharray="4 4" strokeOpacity={0.6} />
              <Tooltip
                {...tooltipProps}
                labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ''}
                formatter={(v, name, item) => [`${v} / 100${name === 'Ortalama' ? ` (${item.payload.n} ölçüm)` : ''}`, name]}
              />
              <Bar name="Ortalama" dataKey="avg" radius={[0, 6, 6, 0]} barSize={14} animationDuration={1000}>
                {present.map((r) => (
                  <Cell key={r.key} fill={LEVEL_FILL[levelOf(r.avg).key]} />
                ))}
                <LabelList dataKey="avg" position="right" fontSize={11} fontWeight={700} className="fill-slate-600 dark:fill-slate-300" />
              </Bar>
              <Bar name="Son ölçüm" dataKey="last" radius={[0, 4, 4, 0]} barSize={5} fill={COLORS.brand} fillOpacity={0.55} animationDuration={1200} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm text-slate-500">Henüz alt skor yok.</p>
      )}
      <p className="mt-1 mb-4 text-[11px] text-slate-500 dark:text-slate-400">Kalın çubuk: ortalama (renk = risk seviyesi) · ince mor çubuk: son ölçüm</p>
      <div className="grid grid-cols-2 gap-2">
        {rows.map((r) => (
          <div key={r.key} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{r.full}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {r.n ? `${r.n} ölçüm` : 'Ölçüm yok'} · ağırlık %{Math.round(WEIGHTS[r.key] * 100)}
            </p>
          </div>
        ))}
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ Oturum listesi */

/** Alt skor çipi: kısa ad ve risk rengine göre renklendirilmiş değer. */
function PartChip({ k, v }) {
  const l = levelOf(v)
  const dot = { low: 'bg-emerald-500', mid: 'bg-amber-500', high: 'bg-rose-500' }[l.key]
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300" title={`${PART_LABELS[k]}: ${v}/100 (${l.label})`}>
      <span className={cx('size-1.5 rounded-full', dot)} aria-hidden />
      {PART_SHORT[k]} {v}
    </span>
  )
}

function SessionRow({ s, onEdit, onDelete }) {
  const meta = kindMeta(s.kind)
  const KindIcon = meta.icon
  const parts = Object.entries(sessionParts(s)).filter(([, v]) => v != null)
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/60 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/40"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          <KindIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-slate-900 dark:text-white">{formatDateTime(s.createdAt)}</p>
            <Badge color={meta.color}>{meta.label}</Badge>
            {s.combined && <RiskBadge score={s.combined.score} />}
            {s.demo && (
              <Badge color="violet">
                <FlaskConical className="size-3" aria-hidden /> Örnek
              </Badge>
            )}
          </div>
          {parts.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {parts.map(([k, v]) => (
                <PartChip key={k} k={k} v={v} />
              ))}
            </div>
          )}
          {s.note && (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-500 italic dark:text-slate-400">
              <StickyNote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span className="break-words">{s.note}</span>
            </p>
          )}
        </div>
      </div>
      <div className="no-print flex shrink-0 items-center gap-1 self-end sm:self-center">
        <Button to={`/sonuc/${s.id}`} variant="secondary" size="sm" icon={Eye}>
          Aç
        </Button>
        <button onClick={() => onEdit(s)} className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800" aria-label="Notu düzenle" title="Notu düzenle">
          <Pencil className="size-4.5" />
        </button>
        <button onClick={() => onDelete(s)} className="rounded-xl p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" aria-label="Kaydı sil" title="Kaydı sil">
          <Trash2 className="size-4.5" />
        </button>
      </div>
    </motion.li>
  )
}

/** Filtrelenebilir, aranabilir ve sıralanabilir oturum listesi. */
function SessionList({ sessions, onEdit, onDelete }) {
  const [kind, setKind] = useState('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('new')
  const [limit, setLimit] = useState(PAGE_SIZE)

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return sessions
      .filter((s) => kind === 'all' || s.kind === kind)
      .filter((s) => !q || (s.note ?? '').toLocaleLowerCase('tr-TR').includes(q))
      .sort(SORTS[sort].fn)
  }, [sessions, kind, query, sort])

  const visible = filtered.slice(0, limit)

  return (
    <div>
      <div className="no-print mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="overflow-x-auto">
          <Segmented
            label="Oturum türü filtresi"
            options={KIND_OPTIONS}
            value={kind}
            onChange={(v) => {
              setKind(v)
              setLimit(PAGE_SIZE)
            }}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative block sm:w-60">
            <span className="sr-only">Notlarda ara</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
            <input type="search" className="input pl-9" placeholder="Notlarda ara…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="block sm:w-52">
            <span className="sr-only">Sıralama</span>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, o]) => (
                <option key={k} value={k}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <p className="mb-3 text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
        {filtered.length} kayıt {filtered.length !== sessions.length && `(toplam ${sessions.length})`}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
          Filtrelere uyan kayıt bulunamadı.
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {visible.map((s) => (
              <SessionRow key={s.id} s={s} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {filtered.length > limit && (
        <div className="no-print mt-5 text-center">
          <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
            Daha fazla göster ({filtered.length - limit})
          </Button>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ Sayfa */

/**
 * Geçmişim: kişisel takip panosu.
 * Özet kartları, zaman içi trend, etkinlik takvimi, test türü dağılımı ve
 * düzenlenebilir oturum listesinden oluşur. Tüm veriler LocalStorage'dan okunur.
 */
export default function History() {
  const { sessions, addSession, updateSession, deleteSession } = useAppData()
  const toast = useToast()
  const [editing, setEditing] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [deleting, setDeleting] = useState(null)

  const sorted = useMemo(() => [...sessions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [sessions])
  const demoCount = useMemo(() => sessions.filter((s) => s.demo).length, [sessions])

  const loadDemo = () => {
    const demo = buildDemoSessions(new Date(), predictor)
    demo.forEach((d) => addSession(d))
    toast(`${demo.length} örnek oturum yüklendi.`, 'success')
  }

  const removeDemo = () => {
    sessions.filter((s) => s.demo).forEach((s) => deleteSession(s.id))
    toast('Örnek veriler silindi.', 'info')
  }

  const openEdit = (s) => {
    setEditing(s)
    setNoteDraft(s.note ?? '')
  }

  const saveNote = () => {
    updateSession(editing.id, { note: noteDraft.trim() })
    setEditing(null)
    toast('Not kaydedildi.', 'success')
  }

  const confirmDelete = () => {
    deleteSession(deleting.id)
    setDeleting(null)
    toast('Kayıt silindi.', 'success')
  }

  const exportCsv = () => {
    downloadFile('sesnabzi-gecmis.csv', sessionsToCsv(sorted), 'text/csv')
    toast('CSV dosyası indirildi.', 'success')
  }

  const exportJson = () => {
    downloadFile(`sesnabzi-yedek-${dayKey(new Date())}.json`, JSON.stringify(buildBackup(), null, 2), 'application/json')
    toast('JSON yedeği indirildi.', 'success')
  }

  const header = (
    <PageHeader
      eyebrow="Kişisel takip"
      icon={HistoryIcon}
      title="Geçmişim"
      actions={
        sessions.length > 0 && (
          <>
            <Button variant="secondary" size="sm" icon={FileSpreadsheet} onClick={exportCsv}>
              CSV indir
            </Button>
            <Button variant="secondary" size="sm" icon={FileJson} onClick={exportJson}>
              JSON yedek
            </Button>
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
              Yazdır
            </Button>
          </>
        )
      }
    >
      Tüm test sonuçlarınız bu cihazda saklanır. Ölçümlerinizin zaman içindeki değişimini izleyin; tek bir sonuç yerine eğilime bakmak daha anlamlıdır.
    </PageHeader>
  )

  if (sessions.length === 0) {
    return (
      <Page>
        {header}
        <EmptyState
          icon={HistoryIcon}
          title="Henüz kayıtlı test yok"
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button to="/tarama" icon={Activity}>
                Taramaya başla
              </Button>
              <Button variant="secondary" icon={Sparkles} onClick={loadDemo}>
                Örnek veri yükle
              </Button>
            </div>
          }
        >
          İlk taramanızı tamamladığınızda sonuçlarınız, trend grafikleri ve etkinlik takviminiz burada görünecek. Panoyu incelemek için örnek veri de yükleyebilirsiniz.
        </EmptyState>
        <Disclaimer compact className="mt-8" />
      </Page>
    )
  }

  return (
    <Page wide>
      {header}

      <AnimatePresence>
        {demoCount > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="no-print mb-6 overflow-hidden"
          >
            <div className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900 sm:flex-row sm:items-center sm:justify-between dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200">
              <p className="flex items-start gap-2.5">
                <FlaskConical className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                <span>
                  Panoda <strong>{demoCount} örnek kayıt</strong> gösteriliyor. Bunlar gerçek ölçüm değildir; gerçek sonuçlarınızla karışmaması için incelemeden sonra silin.
                </span>
              </p>
              <Button variant="secondary" size="sm" icon={Trash2} onClick={removeDemo} className="shrink-0">
                Örnek verileri sil
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <KpiCards sessions={sorted} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Section className="lg:col-span-2" delay={0.05}>
          <Card className="h-full">
            <CardTitle icon={ChartLine} sub="Arka plan bantları: Düşük (<35), Orta (35–60), Yüksek (≥60)">
              Zaman içindeki değişim
            </CardTitle>
            <TrendChart sessions={sorted} />
          </Card>
        </Section>
        <Section delay={0.1}>
          <Card className="h-full">
            <CardTitle icon={BarChart3} sub="Test türlerine göre ortalama alt skorlar (0–100)">
              Test dağılımı
            </CardTitle>
            <BreakdownChart sessions={sorted} />
          </Card>
        </Section>
      </div>

      <Section className="mt-6" delay={0.15}>
        <Card>
          <CardTitle icon={CalendarDays} sub="Test yaptığınız günler. Düzenli takip için ayda en az bir ölçüm önerilir.">
            Etkinlik takvimi
          </CardTitle>
          <ActivityHeatmap sessions={sorted} />
        </Card>
      </Section>

      <Section className="mt-6" delay={0.2}>
        <Card>
          <CardTitle
            icon={Database}
            sub="Kayıtları açın, not ekleyin veya silin"
            action={
              <Button to="/tarama" size="sm" icon={Activity} className="no-print">
                Yeni test
              </Button>
            }
          >
            Tüm kayıtlar
          </CardTitle>
          <SessionList sessions={sorted} onEdit={openEdit} onDelete={setDeleting} />
        </Card>
      </Section>

      <div className="mt-6 flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400" aria-hidden>
        {LEVELS.map((l) => (
          <span key={l.key} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: l.color }} />
            {l.label} risk
          </span>
        ))}
      </div>

      <Disclaimer compact className="mt-4" />

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Notu düzenle"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Vazgeç
            </Button>
            <Button onClick={saveNote}>Kaydet</Button>
          </>
        }
      >
        {editing && (
          <>
            <p className="mb-3">
              {kindMeta(editing.kind).label} · {formatDateTime(editing.createdAt)}
            </p>
            <label htmlFor="note-edit" className="label">
              Not
            </label>
            <textarea
              id="note-edit"
              className="input min-h-28 resize-y"
              maxLength={300}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Örn. sabah, ilaçtan önce; soğuk algınlığı vardı…"
              data-autofocus
            />
            <p className="mt-1 text-right text-xs text-slate-500">{noteDraft.length}/300</p>
          </>
        )}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Kaydı sil"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Vazgeç
            </Button>
            <Button variant="danger" icon={Trash2} onClick={confirmDelete}>
              Sil
            </Button>
          </>
        }
      >
        {deleting && (
          <p>
            <strong>{formatDateTime(deleting.createdAt)}</strong> tarihli <strong>{kindMeta(deleting.kind).label}</strong> kaydı kalıcı olarak silinecek. Bu işlem geri alınamaz.
          </p>
        )}
      </Modal>
    </Page>
  )
}
