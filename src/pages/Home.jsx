import { motion } from 'framer-motion'
import { ArrowRight, BrainCircuit, Cpu, Database, HardDrive, LineChart, Lock, Mic, PlayCircle, ShieldCheck, Sparkles, Stethoscope, Wand2 } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AnimatedWave } from '../components/charts/Waveform'
import { AnimatedNumber, Badge, Button, Card, Reveal, RiskBadge } from '../components/ui/ui'
import { cx } from '../lib/cx'
import { useAppData } from '../context/AppDataContext'
import dataset from '../data/dataset.json'
import metrics from '../data/metrics.json'
import { KIND_LABELS, TESTS } from '../data/tests'

const m = metrics

const STEPS = [
  { icon: Mic, title: 'Kaydet', text: 'Mikrofonunuza 5 saniye "Aaaa" deyin ya da bir ses dosyası yükleyin.' },
  { icon: Cpu, title: 'Analiz et', text: 'Tarayıcınız sesten perde, titreşim, gürültü oranı ve tını (MFCC) ölçümlerini çıkarır.' },
  { icon: BrainCircuit, title: 'Yapay zeka değerlendirsin', text: '252 kişinin 755 klinik kaydıyla eğitilmiş SVM modeli ses profilinizi değerlendirir.' },
  { icon: LineChart, title: 'Takip et', text: 'Sonuçlarınız cihazınıza kaydedilir; zaman içindeki değişimi grafiklerle izlersiniz.' },
]

/** Sağlıklı ve titrek ses dalgasını karşılaştıran dekoratif SVG (sentetik). */
function WaveCompare({ jitter, color, label }) {
  const d = useMemo(() => {
    let phase = 0
    let s = 7
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280) * 2 - 1
    const pts = []
    for (let x = 0; x <= 600; x += 2) {
      phase += 0.12 * (1 + jitter * rnd())
      const amp = 34 * (1 + jitter * 1.6 * rnd())
      const y = 50 + amp * (Math.sin(phase) * 0.8 + 0.2 * Math.sin(2 * phase + 0.6)) + jitter * 6 * rnd()
      pts.push(`${x},${y.toFixed(1)}`)
    }
    return `M${pts.join(' L')}`
  }, [jitter])
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</p>
      <svg viewBox="0 0 600 100" className="h-24 w-full rounded-2xl bg-slate-50 dark:bg-slate-950/50" aria-hidden>
        <motion.path d={d} fill="none" stroke={color} strokeWidth="2.2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 2.2, ease: 'easeInOut' }} />
      </svg>
    </div>
  )
}

function HeroVisual() {
  const chips = [
    { label: 'Fo', value: '182 Hz', cls: '-left-6 top-10', delay: 0 },
    { label: 'Jitter', value: '0,0019', cls: '-right-4 top-24', delay: 0.6 },
    { label: 'HNR', value: '21,4 dB', cls: '-left-8 -bottom-6', delay: 1.2 },
  ]
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-10 -z-10 rounded-full bg-gradient-to-tr from-brand-500/30 via-violet-500/20 to-teal-400/30 blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 30, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.2 }} className="card p-6 shadow-2xl shadow-brand-900/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex size-3">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-rose-500" />
            </span>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Canlı ses analizi</span>
          </div>
          <Badge color="brand">16 kHz</Badge>
        </div>
        <AnimatedWave bars={40} className="mt-6" />
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            ['Perde', '182', 'Hz'],
            ['Shimmer', '4,1', '%'],
            ['Risk', '18', '/100'],
          ].map(([a, b, c]) => (
            <div key={a} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <p className="text-[11px] font-semibold text-slate-500">{a}</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                {b}
                <span className="text-xs font-medium text-slate-500"> {c}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500" initial={{ width: 0 }} animate={{ width: '18%' }} transition={{ duration: 1.6, delay: 0.8 }} />
        </div>
      </motion.div>
      {chips.map((c) => (
        <motion.div
          key={c.label}
          className={cx('card absolute hidden px-3.5 py-2 shadow-xl sm:block', c.cls)}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
          transition={{ opacity: { delay: 0.8 + c.delay }, scale: { delay: 0.8 + c.delay }, y: { duration: 5, repeat: Infinity, delay: c.delay } }}
        >
          <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">{c.label}</p>
          <p className="font-mono text-sm font-bold text-brand-600 dark:text-brand-300">{c.value}</p>
        </motion.div>
      ))}
    </div>
  )
}

export default function Home() {
  const { sessions } = useAppData()
  const last = sessions[0]

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="grid-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-2 lg:pt-20">
          <div>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1.5 text-xs font-bold text-brand-700 backdrop-blur dark:border-brand-500/30 dark:bg-slate-900/60 dark:text-brand-300">
              <Sparkles className="size-3.5" /> Yapay zeka destekli · Tamamen tarayıcıda çalışır
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-6 text-4xl leading-[1.08] font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Sesinizdeki ipuçlarını <span className="text-gradient">yapay zeka</span> ile keşfedin
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">
              SesNabzı; ses kaydı, spiral çizim, parmak vurma ve belirti anketiyle Parkinson hastalığıyla ilişkili erken bulguları tarar, sonuçlarınızı zaman içinde takip etmenizi sağlar.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8 flex flex-wrap gap-3">
              <Button to="/tarama" size="lg" icon={Stethoscope} iconRight={ArrowRight}>
                Ücretsiz taramaya başla
              </Button>
              <Button to="/test/ses" size="lg" variant="secondary" icon={PlayCircle}>
                Sadece ses testi
              </Button>
            </motion.div>
            <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2"><Lock className="size-4 text-emerald-500" /> Ses kaydı cihazdan çıkmaz</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-emerald-500" /> Üyelik gerekmez</li>
              <li className="flex items-center gap-2"><Wand2 className="size-4 text-emerald-500" /> ~5 dakika</li>
            </motion.ul>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* ---------------- Son sonuç ---------------- */}
      {last && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <Link to={`/sonuc/${last.id}`} className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:border-brand-300">
              <div>
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Son sonucunuz</p>
                <p className="mt-1 font-bold text-slate-900 dark:text-white">
                  {KIND_LABELS[last.kind]} · {new Date(last.createdAt).toLocaleDateString('tr-TR', { dateStyle: 'long' })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {last.combined ? <RiskBadge score={last.combined.score} /> : <Badge color="amber">Skor yok</Badge>}
                <span className="flex items-center gap-1 text-sm font-semibold text-brand-600">
                  Raporu aç <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          </Reveal>
        </section>
      )}

      {/* ---------------- İstatistikler ---------------- */}
      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="card grid grid-cols-2 gap-6 bg-gradient-to-br from-white to-brand-50/60 p-8 md:grid-cols-5 dark:from-slate-900 dark:to-brand-950/40">
            {[
              [dataset.rows, 0, '', 'klinik ses kaydı'],
              [m.speakers, 0, '', 'kişi'],
              [m.cvBalancedAccuracy * 100, 1, '%', 'dengeli doğruluk (yeni kişiler, yazı tura %50)'],
              [m.cvAuc, 3, '', 'ROC AUC (kişi bazlı)'],
              [4, 0, '', 'farklı test'],
            ].map(([v, d, p, label]) => (
              <div key={label} className="text-center">
                <p className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
                  <AnimatedNumber value={v} decimals={d} prefix={p} />
                </p>
                <p className="mt-1 text-sm text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ---------------- Nasıl çalışır ---------------- */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold tracking-wide text-brand-600 uppercase">Nasıl çalışır?</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">Dört adımda sesinizin dijital profili</h2>
        </Reveal>
        <div className="relative mt-14 grid gap-6 md:grid-cols-4">
          <div className="absolute top-8 right-[12%] left-[12%] hidden h-0.5 bg-gradient-to-r from-brand-300 via-violet-300 to-teal-300 md:block dark:from-brand-800 dark:via-violet-800 dark:to-teal-800" />
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.12} className="relative text-center">
              <span className="relative mx-auto grid size-16 place-items-center rounded-3xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-xl shadow-brand-600/30">
                <s.icon className="size-7" />
                <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-white text-xs font-black text-brand-700 shadow dark:bg-slate-900 dark:text-brand-300">{i + 1}</span>
              </span>
              <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- Testler ---------------- */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-wide text-brand-600 uppercase">Testler</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">Çok yönlü ön tarama</h2>
          </div>
          <Button to="/testler" variant="secondary" iconRight={ArrowRight}>
            Tüm testler
          </Button>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TESTS.map((t, i) => (
            <Reveal key={t.key} delay={i * 0.08}>
              <Link to={t.route} className="card group block h-full p-6 transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-brand-900/10">
                <span className={cx('grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition group-hover:scale-110 group-hover:rotate-3', t.gradient)}>
                  <t.icon className="size-6" />
                </span>
                <h3 className="mt-5 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  {t.title}
                  {t.model && <Badge color="violet">YZ</Badge>}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.desc}</p>
                <p className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand-600 opacity-0 transition group-hover:opacity-100 dark:text-brand-300">
                  Teste başla <ArrowRight className="size-4" />
                </p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- Neden ses ---------------- */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="text-sm font-bold tracking-wide text-brand-600 uppercase">Neden ses?</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">Ses, sinir sisteminin hassas bir aynasıdır</h2>
            <p className="mt-5 leading-relaxed text-slate-600 dark:text-slate-400">
              Parkinson hastalarının büyük çoğunluğunda ses ve konuşma değişiklikleri görülür: ses kısılır, monotonlaşır ve titrekleşir. Bu değişiklikler kulakla fark edilmeden önce bile
              <strong> Jitter</strong>, <strong>Shimmer</strong> ve <strong>HNR</strong> gibi akustik ölçümlerle yakalanabilir.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              {[
                ['Fo_Hz', 'Ortalama perde', 'Hz', 1],
                ['Jitter', 'Ortalama jitter', '', 4],
              ].map(([k, l, u, d]) => (
                <div key={k} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500">{l}</p>
                  <p className="mt-1 text-sm">
                    <span className="font-bold text-emerald-600">{dataset.stats[k].healthy.mean.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })}</span>
                    <span className="text-slate-500"> sağlıklı · </span>
                    <span className="font-bold text-rose-600">{dataset.stats[k].parkinson.mean.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })}</span>
                    <span className="text-slate-500"> Parkinson {u}</span>
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <Card className="space-y-6">
              <WaveCompare jitter={0.01} color="#10b981" label="Kararlı, düzenli ses dalgası" />
              <WaveCompare jitter={0.22} color="#f43f5e" label="Titrek, düzensiz ses dalgası (yüksek jitter / shimmer)" />
              <p className="text-xs text-slate-500">Görseller temsilidir: aynı perdede, farklı düzensizlik seviyelerinde sentetik dalgalar.</p>
            </Card>
          </Reveal>
        </div>
      </section>

      {/* ---------------- Gizlilik ve teknoloji ---------------- */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: Cpu, title: 'Tarayıcıda yapay zeka', text: 'Python\'da eğitilen SVM modeli JavaScript\'e aktarıldı. Tahmin sunucuya gitmeden, cihazınızda yapılır.' },
            { icon: HardDrive, title: 'LocalStorage ile kayıt', text: 'Profiliniz ve test geçmişiniz yalnızca tarayıcınızda saklanır. İsterseniz JSON/CSV olarak dışa aktarabilirsiniz.' },
            { icon: Database, title: 'Şeffaf model', text: 'Veri seti, doğruluk, karmaşıklık matrisi ve ROC eğrisi açıkça paylaşılır. Modeli "Ne olur?" laboratuvarında deneyebilirsiniz.' },
          ].map((c, i) => (
            <Reveal key={c.title} delay={i * 0.1}>
              <Card hover className="h-full">
                <c.icon className="size-8 text-brand-500" />
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{c.text}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="mx-auto mt-28 max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-brand-600 via-violet-600 to-teal-500 bg-[length:200%_200%] p-10 text-white shadow-2xl shadow-brand-600/30 animate-gradient sm:p-14">
            <div className="absolute -top-16 -right-16 size-64 rounded-full bg-white/10 blur-2xl" />
            <div className="relative grid items-center gap-8 md:grid-cols-3">
              <div className="md:col-span-2">
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Erken farkındalık, güçlü bir başlangıçtır.</h2>
                <p className="mt-3 max-w-xl text-white/85">5 dakikalık ön taramayı yapın, raporunuzu yazdırın ve gerekirse doktorunuzla paylaşın.</p>
              </div>
              <div className="flex md:justify-end">
                <Button to="/tarama" size="lg" variant="secondary" iconRight={ArrowRight} className="!border-white/0 !text-brand-700">
                  Taramaya başla
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
        <p className="mt-6 text-center text-xs text-slate-500">SesNabzı tıbbi bir cihaz değildir ve tanı koymaz. Eğitim amaçlı geliştirilmiş bir web projesidir.</p>
      </section>
    </>
  )
}
