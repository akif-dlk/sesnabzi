import { motion } from 'framer-motion'
import { Bot, CheckCircle2, Code2, Cpu, FileCode2, GitBranch, Globe, Info, Layers, MessageSquareQuote, Rocket, Target } from 'lucide-react'
import { Page } from '../components/layout/Layout'
import { Badge, Card, CardTitle, PageHeader, Reveal } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { AI_LOG, GUIDELINE_STEPS, OUTCOMES, STACK } from '../data/project'

const GROUP_COLORS = { Çatı: 'brand', Stil: 'violet', 'Tarayıcı API': 'teal', 'Yapay Zeka': 'rose', Yayın: 'amber' }

/** Basit mimari diyagramı: veri akışı soldan sağa. */
function Architecture() {
  const boxes = [
    { icon: Cpu, title: 'Python (çevrimdışı)', lines: ['train_model.py', 'scikit-learn SVC', '→ model.json'] },
    { icon: Globe, title: 'Tarayıcı arayüzü', lines: ['React + Router', 'AudioWorklet kayıt', 'Canvas testleri'] },
    { icon: Layers, title: 'Web Worker', lines: ['Fo, Jitter, Shimmer', 'HNR, NHR, 13 MFCC', 'RBF-SVM + Platt'] },
    { icon: FileCode2, title: 'LocalStorage', lines: ['Profil ve ayarlar', 'Oturum geçmişi', 'JSON/CSV dışa aktarım'] },
  ]
  return (
    <div className="grid gap-4 md:grid-cols-4">
      {boxes.map((b, i) => (
        <Reveal key={b.title} delay={i * 0.1} className="relative">
          <div className="h-full rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <b.icon className="size-6 text-brand-500" />
            <p className="mt-2 font-bold text-slate-900 dark:text-white">{b.title}</p>
            <ul className="mt-2 space-y-1 font-mono text-xs text-slate-500">
              {b.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          {i < boxes.length - 1 && <span className="absolute top-1/2 -right-3.5 z-10 hidden -translate-y-1/2 text-xl text-brand-400 md:block">→</span>}
        </Reveal>
      ))}
    </div>
  )
}

/** Proje, teknoloji ve yapay zeka kullanımı sayfası (yönergeye uygunluk). */
export default function About() {
  return (
    <Page wide>
      <PageHeader eyebrow="Proje Hakkında" icon={Info} title="Proje, Teknoloji ve Yapay Zeka Kullanımı">
        SesNabzı, "Web Geliştirme ve Yapay Zeka" eğitim programı kapsamında, önceki "Yapay Zeka İçin Basitleştirilmiş Python" projesinde geliştirilen Parkinson ses analizi modelinin modern bir
        web uygulamasına dönüştürülmesiyle hazırlanmıştır. Bu sayfa projenin nasıl yapıldığını ve yönergenin her maddesini nasıl karşıladığını gösterir.
      </PageHeader>

      {/* Mimari */}
      <section>
        <h2 className="mb-5 flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Layers className="size-6 text-brand-500" /> Mimari
        </h2>
        <Architecture />
        <p className="mt-4 text-sm text-slate-500">
          Sunucu yoktur. Uygulama statik dosyalar olarak Vercel'de yayınlanır, tüm hesaplama kullanıcının tarayıcısında yapılır. Bu sayede ses kaydı hiçbir yere gönderilmez.
        </p>
      </section>

      {/* Teknolojiler */}
      <section className="mt-16">
        <h2 className="mb-5 flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Code2 className="size-6 text-brand-500" /> Kullanılan teknolojiler
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STACK.map((s, i) => (
            <Reveal key={s.name} delay={(i % 6) * 0.05}>
              <div className="card flex h-full items-start justify-between gap-3 p-4">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{s.role}</p>
                </div>
                <Badge color={GROUP_COLORS[s.group]}>{s.group}</Badge>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Yapay zeka günlüğü */}
      <section className="mt-16">
        <h2 className="mb-2 flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Bot className="size-6 text-brand-500" /> Yapay zeka hangi aşamada, nasıl kullanıldı?
        </h2>
        <p className="mb-8 max-w-3xl text-sm text-slate-500">
          Geliştirme boyunca Claude (Claude Code) yapay zeka asistanı kullanıldı. Aşağıda her aşamadan örnek bir istem ve sonucu yer alıyor. Üretilen kod körü körüne kabul edilmedi: Python
          referansıyla otomatik olarak doğrulandı (<code className="font-mono">npm run verify</code>), tarayıcıda test edildi ve eleştirmen incelemesinden geçirildi.
        </p>
        <ol className="relative space-y-6 border-l-2 border-brand-200 pl-8 dark:border-brand-900">
          {AI_LOG.map((a, i) => (
            <Reveal key={a.phase} delay={0.05}>
              <li className="relative">
                <span className="absolute top-1 -left-[2.65rem] grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-violet-600 text-xs font-bold text-white shadow-lg">{i + 1}</span>
                <Card className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white">{a.phase}</h3>
                    <Badge color="violet">{a.tool}</Badge>
                  </div>
                  <blockquote className="mt-3 flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 italic dark:bg-slate-800/60 dark:text-slate-300">
                    <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-brand-500" />"{a.prompt}"
                  </blockquote>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-200">Sonuç: </strong>
                    {a.outcome}
                  </p>
                </Card>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Proje çıktıları */}
      <section className="mt-16">
        <h2 className="mb-5 flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Target className="size-6 text-brand-500" /> Yönergedeki proje çıktıları ve karşılıkları
        </h2>
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-3">Proje çıktısı</th>
                  <th className="px-5 py-3">SesNabzı'nda nerede?</th>
                </tr>
              </thead>
              <tbody>
                {OUTCOMES.map((o, i) => (
                  <motion.tr key={o.outcome} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }} className="border-t border-slate-100 align-top dark:border-slate-800">
                    <td className="px-5 py-4 font-semibold text-slate-800 dark:text-slate-200">
                      <span className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-emerald-500" />
                        {o.outcome}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-400">{o.where}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Adımlar */}
      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Rocket}>Proje uygulama adımları</CardTitle>
          <ul className="space-y-3">
            {GUIDELINE_STEPS.map((s) => (
              <li key={s.step} className="flex gap-3 text-sm">
                <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-emerald-500" />
                <span>
                  <strong className="text-slate-800 dark:text-slate-200">{s.step}:</strong> <span className="text-slate-600 dark:text-slate-400">{s.done}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle icon={GitBranch}>Kurulum ve çalıştırma</CardTitle>
          <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
            {`# Depoyu klonla
git clone <depo-adresi> && cd sesnabzi

# Bağımlılıkları kur ve geliştirme sunucusunu aç
npm install
npm run dev        # http://localhost:5173

# (İsteğe bağlı) Modeli yeniden eğit ve doğrula
pip install scikit-learn pandas scipy
npm run train      # Python -> src/data/*.json
npm run verify     # JS = Python kontrolü

# Üretim derlemesi
npm run build && npm run preview`}
          </pre>
          <p className={cx('mt-3 text-xs text-slate-500')}>Ayrıntılar depodaki README.md dosyasındadır.</p>
        </Card>
      </section>
    </Page>
  )
}
