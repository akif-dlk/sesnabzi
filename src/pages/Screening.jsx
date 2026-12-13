import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, CheckCircle2, ShieldCheck, SkipForward, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Page } from '../components/layout/Layout'
import SpiralTest from '../components/tests/SpiralTest'
import SurveyTest from '../components/tests/SurveyTest'
import TappingTest from '../components/tests/TappingTest'
import VoiceTest from '../components/tests/VoiceTest'
import { Button, Card, Disclaimer, PageHeader } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { TESTS } from '../data/tests'
import { useSaveSession } from '../hooks/useSaveSession'

const CURRENT_YEAR = new Date().getFullYear()
const COMPONENTS = { voice: VoiceTest, spiral: SpiralTest, tapping: TappingTest, survey: SurveyTest }
const STEPS = [{ key: 'consent', title: 'Başlangıç', short: 'Onay' }, ...TESTS.map((t) => ({ key: t.key, title: t.title, short: t.short, icon: t.icon }))]

function Stepper({ current, results }) {
  return (
    <ol className="no-print mb-10 flex items-center gap-2 overflow-x-auto pb-2" aria-label="Tarama adımları">
      {STEPS.map((s, i) => {
        const done = i < current
        const active = i === current
        const skipped = done && i > 0 && !results[s.key]
        return (
          <li key={s.key} className="flex min-w-fit flex-1 items-center gap-2">
            <span
              className={cx(
                'grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-all',
                active && 'scale-110 bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-lg shadow-brand-600/30',
                done && !skipped && 'bg-emerald-500 text-white',
                skipped && 'bg-slate-300 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
                !done && !active && 'bg-slate-200 text-slate-500 dark:bg-slate-800',
              )}
              aria-current={active ? 'step' : undefined}
            >
              {done && !skipped ? <Check className="size-4.5" /> : skipped ? <SkipForward className="size-4" /> : i + 1}
            </span>
            <span className={cx('text-sm font-semibold whitespace-nowrap', active ? 'text-slate-900 dark:text-white' : 'text-slate-500')}>{s.short}</span>
            {i < STEPS.length - 1 && (
              <span className="mx-1 h-0.5 min-w-6 flex-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-800">
                <motion.span className="block h-full bg-emerald-500" initial={false} animate={{ width: done ? '100%' : '0%' }} />
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Consent({ onStart }) {
  const { profile, setProfile } = useAppData()
  const [agree, setAgree] = useState(false)
  const [birthYear, setBirthYear] = useState(profile.birthYear)
  const [sex, setSex] = useState(profile.sex)
  const validYear = !birthYear || (Number(birthYear) >= 1900 && Number(birthYear) <= CURRENT_YEAR)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Tam ön tarama yaklaşık 5 dakika sürer</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Dört kısa testten oluşur. İstemediğiniz bir testi atlayabilirsiniz; birleşik skor tamamlanan testlere göre hesaplanır.
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {TESTS.map((t, i) => (
            <motion.li key={t.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }} className="flex gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white', t.gradient)}>
                <t.icon className="size-5" />
              </span>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{t.title}</p>
                <p className="text-xs text-slate-500">~{t.minutes < 1 ? '30 sn' : `${t.minutes} dk`}{t.model ? ' · yapay zeka modeli' : ''}</p>
              </div>
            </motion.li>
          ))}
        </ul>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="by">
              Doğum yılı <span className="font-normal text-slate-400">(isteğe bağlı)</span>
            </label>
            <input id="by" type="number" inputMode="numeric" className="input" placeholder="Örn. 1958" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
            {!validYear && <p className="mt-1 text-xs text-rose-600">1900 ile {CURRENT_YEAR} arasında bir yıl girin.</p>}
          </div>
          <div>
            <label className="label" htmlFor="sex">
              Cinsiyet <span className="font-normal text-slate-400">(isteğe bağlı)</span>
            </label>
            <select id="sex" className="input" value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="">Belirtmek istemiyorum</option>
              <option value="kadın">Kadın</option>
              <option value="erkek">Erkek</option>
            </select>
          </div>
        </div>
      </Card>
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <ShieldCheck className="size-8 text-emerald-500" />
          <h3 className="mt-3 font-bold text-slate-900 dark:text-white">Onay</h3>
          <label className="mt-3 flex cursor-pointer gap-3 text-sm text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4.5 accent-brand-600" />
            <span>
              Bu uygulamanın <strong>tıbbi tanı koymadığını</strong>, sonuçların yalnızca bilgilendirme amaçlı olduğunu ve verilerimin yalnızca bu tarayıcıda saklandığını anladım.
            </span>
          </label>
          <Button
            size="lg"
            className="mt-6 w-full"
            iconRight={ArrowRight}
            disabled={!agree || !validYear}
            onClick={() => {
              setProfile((p) => ({ ...p, birthYear, sex }))
              onStart()
            }}
          >
            Taramaya başla
          </Button>
        </Card>
        <Disclaimer compact />
      </div>
    </div>
  )
}

/** Dört testi sırayla yürüten çok adımlı ön tarama sihirbazı. */
export default function Screening() {
  const [step, setStep] = useState(0)
  const [results, setResults] = useState({})
  const [saving, setSaving] = useState(false)
  const save = useSaveSession()
  const navigate = useNavigate()
  const toast = useToast()
  const current = STEPS[step]

  const next = (key, data) => {
    const updated = data ? { ...results, [key]: data } : results
    setResults(updated)
    if (step < STEPS.length - 1) {
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    // Son adım: kaydet ve rapora git
    if (!Object.keys(updated).length) {
      toast('Hiç test tamamlanmadığı için kayıt oluşturulmadı.', 'info')
      navigate('/testler')
      return
    }
    setSaving(true)
    const id = save({ kind: 'full', ...updated })
    setTimeout(() => {
      toast('Ön tarama raporunuz hazır!')
      navigate(`/sonuc/${id}`)
    }, 1400)
  }

  const Component = COMPONENTS[current.key]

  return (
    <Page>
      <PageHeader eyebrow="Tam Ön Tarama" icon={Sparkles} title={step === 0 ? 'Kapsamlı Parkinson Ön Taraması' : current.title}>
        {step === 0
          ? 'Ses, ince motor beceri ve belirti değerlendirmesini tek bir raporda birleştirin.'
          : `Adım ${step} / ${STEPS.length - 1}. Hazır olduğunuzda başlayın; bu testi atlamak isterseniz alttaki bağlantıyı kullanın.`}
      </PageHeader>
      <Stepper current={step} results={results} />

      {saving ? (
        <Card className="flex flex-col items-center py-16 text-center">
          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }} className="rounded-full bg-gradient-to-br from-brand-500 to-teal-500 p-4 text-white">
            <Sparkles className="size-10" />
          </motion.div>
          <p className="mt-6 text-lg font-bold">Sonuçlar birleştiriliyor…</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            <CheckCircle2 className="size-4 text-emerald-500" /> {Object.keys(results).length} test tamamlandı
          </p>
        </Card>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={current.key} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
            {step === 0 ? <Consent onStart={() => next()} /> : <Component onComplete={(d) => next(current.key, d)} />}
            {step > 0 && (
              <div className="mt-6 text-center">
                <button onClick={() => next(current.key, null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-600">
                  <SkipForward className="size-4" /> Bu testi atla
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </Page>
  )
}
