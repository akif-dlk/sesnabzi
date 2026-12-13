import { ArrowRight, Clock, Sparkles, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Page } from '../components/layout/Layout'
import { Badge, Button, Card, PageHeader, Reveal, RiskBadge } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import { TESTS } from '../data/tests'
import { sessionParts } from '../lib/scoring'

/** Tüm testlerin listelendiği merkez sayfa; her test için son skoru gösterir. */
export default function TestsHub() {
  const { sessions } = useAppData()
  const lastScore = (key) => {
    const s = sessions.find((x) => sessionParts(x)[key] != null)
    return s ? { score: sessionParts(s)[key], date: new Date(s.createdAt) } : null
  }

  return (
    <Page>
      <PageHeader eyebrow="Testler" icon={Stethoscope} title="Hangi testi yapmak istersiniz?">
        Tüm testleri tek seferde yapıp birleşik rapor alabilir ya da testleri ayrı ayrı tekrarlayarak belirli bir alanı takip edebilirsiniz.
      </PageHeader>

      <Reveal>
        <Card className="relative mb-10 overflow-hidden bg-gradient-to-br from-brand-600 via-violet-600 to-teal-500 p-8 text-white dark:from-brand-700 dark:via-violet-800 dark:to-teal-700">
          <div className="absolute -right-10 -bottom-16 size-64 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <Badge className="!bg-white/20 !text-white">
                <Sparkles className="size-3" /> Önerilen
              </Badge>
              <h2 className="mt-3 text-2xl font-extrabold">Tam Ön Tarama</h2>
              <p className="mt-2 text-white/85">Dört testi sırayla yapın; ses analizi, ince motor beceri ve belirtiler tek bir yazdırılabilir raporda birleşsin. Yaklaşık 5 dakika sürer.</p>
            </div>
            <Button to="/tarama" size="lg" variant="secondary" iconRight={ArrowRight} className="!text-brand-700">
              Başla
            </Button>
          </div>
        </Card>
      </Reveal>

      <div className="grid gap-6 md:grid-cols-2">
        {TESTS.map((t, i) => {
          const last = lastScore(t.key)
          return (
            <Reveal key={t.key} delay={i * 0.08}>
              <Link to={t.route} className="card group flex h-full flex-col p-6 transition hover:-translate-y-1 hover:shadow-2xl hover:shadow-brand-900/10">
                <div className="flex items-start justify-between gap-4">
                  <span className={cx('grid size-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition group-hover:scale-110', t.gradient)}>
                    <t.icon className="size-7" />
                  </span>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge>
                      <Clock className="size-3" /> {t.minutes < 1 ? '30 sn' : `${t.minutes} dk`}
                    </Badge>
                    {t.model && <Badge color="violet">Yapay zeka modeli</Badge>}
                  </div>
                </div>
                <h3 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">{t.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.desc}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {t.measures.map((m) => (
                    <span key={m} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {m}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                  {last ? (
                    <span className="flex items-center gap-2 text-xs text-slate-500">
                      Son: <RiskBadge score={last.score} /> {last.date.toLocaleDateString('tr-TR')}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">Henüz yapılmadı</span>
                  )}
                  <span className="flex items-center gap-1 text-sm font-semibold text-brand-600 transition group-hover:gap-2 dark:text-brand-300">
                    Başla <ArrowRight className="size-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </Page>
  )
}
