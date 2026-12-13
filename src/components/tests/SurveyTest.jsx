import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { SURVEY_OPTIONS, SURVEY_QUESTIONS } from '../../data/content'
import { surveyScore } from '../../lib/scoring'
import { Badge, Button, Card, Progress } from '../ui/ui'
import { cx } from '../../lib/cx'

/**
 * Belirti anketi: soruları tek tek, animasyonlu kartlarla sorar.
 * Cevap verince otomatik olarak sonraki soruya geçer; klavyeden 1/2/3 tuşlarıyla da yanıtlanabilir.
 */
export default function SurveyTest({ onComplete }) {
  const [answers, setAnswers] = useState({})
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const q = SURVEY_QUESTIONS[index]
  const total = SURVEY_QUESTIONS.length
  const answered = Object.keys(answers).length
  const done = answered === total

  const go = (to) => {
    setDir(to > index ? 1 : -1)
    setIndex(Math.max(0, Math.min(total - 1, to)))
  }

  const answer = (value) => {
    setAnswers((a) => ({ ...a, [q.id]: value }))
    if (index < total - 1) setTimeout(() => go(index + 1), 220)
  }

  const finish = () => onComplete({ score: surveyScore(answers, SURVEY_QUESTIONS), answers })

  return (
    <Card
      className="mx-auto max-w-3xl"
      onKeyDown={(e) => {
        const n = Number(e.key)
        if (n >= 1 && n <= 3) answer(n - 1)
        if (e.key === 'ArrowRight' && answers[q.id] != null) go(index + 1)
        if (e.key === 'ArrowLeft') go(index - 1)
      }}
      tabIndex={-1}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
          <ClipboardList className="size-4.5 text-brand-500" />
          Soru {index + 1} / {total}
        </div>
        <Badge color="brand">{q.group}</Badge>
      </div>
      <Progress value={(answered / total) * 100} />

      <div className="relative mt-8 min-h-56 overflow-hidden">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={q.id}
            custom={dir}
            initial={{ opacity: 0, x: dir * 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -50 }}
            transition={{ duration: 0.25 }}
          >
            <h2 className="text-xl leading-snug font-bold text-slate-900 sm:text-2xl dark:text-white">{q.text}</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {SURVEY_OPTIONS.map((o, i) => {
                const active = answers[q.id] === o.value
                return (
                  <button
                    key={o.value}
                    onClick={() => answer(o.value)}
                    className={cx(
                      'group flex items-center justify-between rounded-2xl border-2 px-4 py-4 text-left font-semibold transition',
                      active
                        ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200'
                        : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800',
                    )}
                    aria-pressed={active}
                  >
                    <span>
                      <span className="mr-2 text-xs text-slate-500">{i + 1}</span>
                      {o.label}
                    </span>
                    {active && <Check className="size-5 text-brand-600" />}
                  </button>
                )
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Soru noktaları: hızlı gezinme */}
      <div className="mt-6 flex flex-wrap justify-center gap-1.5" aria-label="Sorular">
        {SURVEY_QUESTIONS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => go(i)}
            aria-label={`Soru ${i + 1}`}
            className={cx('size-2.5 rounded-full transition', i === index ? 'w-6 bg-brand-500' : answers[s.id] != null ? 'bg-brand-300' : 'bg-slate-300 dark:bg-slate-700')}
          />
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => go(index - 1)} disabled={index === 0}>
          Geri
        </Button>
        {done ? (
          <Button variant="success" icon={Check} onClick={finish}>
            Anketi tamamla
          </Button>
        ) : (
          <Button variant="secondary" iconRight={ArrowRight} onClick={() => go(index + 1)} disabled={answers[q.id] == null || index === total - 1}>
            İleri
          </Button>
        )}
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        Sorular Parkinson'un yaygın erken belirtilerine dayanılarak bu proje için hazırlanmıştır; standart bir klinik ölçek değildir.
      </p>
    </Card>
  )
}
