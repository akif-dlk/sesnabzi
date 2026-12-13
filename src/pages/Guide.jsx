import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronDown, ExternalLink, HeartPulse, Phone } from 'lucide-react'
import { useState } from 'react'
import { Page } from '../components/layout/Layout'
import { Button, Card, Disclaimer, PageHeader, Reveal } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { FAQ, FEATURE_INFO, GUIDE_SECTIONS, MFCC_INFO } from '../data/content'

const SOURCES = [
  { label: 'Sakar, C. O. vd. (2019). A comparative analysis of speech signal processing algorithms for Parkinson\'s disease classification. Applied Soft Computing, 74, 255–263.', href: 'https://archive.ics.uci.edu/dataset/470/parkinson+s+disease+classification' },
  { label: 'Little, M. A. vd. (2009). Suitability of dysphonia measurements for telemonitoring of Parkinson\'s disease. IEEE Trans. Biomedical Engineering.', href: 'https://doi.org/10.1109/TBME.2008.2005954' },
  { label: 'Dünya Sağlık Örgütü — Parkinson disease bilgi notu', href: 'https://www.who.int/news-room/fact-sheets/detail/parkinson-disease' },
]

function Accordion({ items }) {
  const [open, setOpen] = useState(0)
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={it.q} className="card overflow-hidden p-0">
          <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-slate-900 dark:text-white" aria-expanded={open === i}>
            {it.q}
            <ChevronDown className={cx('size-5 shrink-0 text-slate-400 transition-transform', open === i && 'rotate-180')} />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{it.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}

/** Parkinson rehberi, ses ölçütleri sözlüğü ve sık sorulan sorular. */
export default function Guide() {
  return (
    <Page>
      <PageHeader eyebrow="Rehber" icon={BookOpen} title="Parkinson ve ses: bilmeniz gerekenler">
        Testlerin neyi ölçtüğünü, sonuçların nasıl yorumlanacağını ve ne zaman doktora başvurmanız gerektiğini sade bir dille anlatıyoruz.
      </PageHeader>

      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav className="no-print hidden lg:block" aria-label="Sayfa içi">
          <ul className="sticky top-24 space-y-1 text-sm">
            {[...GUIDE_SECTIONS.map((s) => [s.id, s.title]), ['sozluk', 'Ölçüm sözlüğü'], ['sss', 'Sık sorulan sorular'], ['kaynaklar', 'Kaynaklar']].map(([id, t]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-lg px-3 py-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white">
                  {t}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-12">
          {GUIDE_SECTIONS.map((s, i) => (
            <Reveal key={s.id}>
              <section id={s.id} className="scroll-mt-24">
                <h2 className="flex items-center gap-3 text-2xl font-extrabold text-slate-900 dark:text-white">
                  <span className="grid size-9 place-items-center rounded-xl bg-brand-100 text-sm font-black text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{i + 1}</span>
                  {s.title}
                </h2>
                <p className="mt-4 leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</p>
              </section>
            </Reveal>
          ))}

          <section id="sozluk" className="scroll-mt-24">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Ölçüm sözlüğü</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {Object.entries(FEATURE_INFO).map(([k, f], i) => (
                <Reveal key={k} delay={(i % 2) * 0.08}>
                  <Card className="h-full p-5">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {f.label} <span className="text-xs font-medium text-slate-400">({f.unit})</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
                    <p className={cx('mt-3 text-xs font-semibold', f.pdDirection === 'up' ? 'text-rose-600' : 'text-amber-600')}>
                      Parkinson'da genellikle {f.pdDirection === 'up' ? 'artar ↑' : 'azalır ↓'}
                    </p>
                  </Card>
                </Reveal>
              ))}
              <Card className="p-5 sm:col-span-2">
                <p className="font-bold text-slate-900 dark:text-white">MFCC 0–12</p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{MFCC_INFO}</p>
              </Card>
            </div>
          </section>

          <section id="sss" className="scroll-mt-24">
            <h2 className="mb-5 text-2xl font-extrabold text-slate-900 dark:text-white">Sık sorulan sorular</h2>
            <Accordion items={FAQ} />
          </section>

          <Reveal>
            <Card className="flex flex-wrap items-center gap-5 bg-gradient-to-br from-rose-50 to-amber-50 dark:from-rose-500/10 dark:to-amber-500/10">
              <HeartPulse className="size-10 text-rose-500" />
              <div className="flex-1">
                <h3 className="font-bold text-slate-900 dark:text-white">Belirtileriniz varsa beklemeyin</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Aile hekiminize veya bir nöroloji polikliniğine başvurun. Türkiye'de randevu için MHRS (182) kullanılabilir.</p>
              </div>
              <Button href="tel:182" variant="secondary" icon={Phone}>
                182 MHRS
              </Button>
            </Card>
          </Reveal>

          <section id="kaynaklar" className="scroll-mt-24">
            <h2 className="mb-4 text-2xl font-extrabold text-slate-900 dark:text-white">Kaynaklar</h2>
            <ul className="space-y-3 text-sm">
              {SOURCES.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="flex gap-2 text-slate-600 hover:text-brand-600 dark:text-slate-400">
                    <ExternalLink className="mt-0.5 size-4 shrink-0" /> {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <Disclaimer />
        </div>
      </div>
    </Page>
  )
}
