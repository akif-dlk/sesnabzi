import { motion } from 'framer-motion'
import { AudioWaveform, ChevronRight, Mic, Percent, ScanSearch, Sigma, SlidersHorizontal } from 'lucide-react'
import { MODEL } from '../../lib/predictor'
import { fmt } from '../charts/chartTheme'
import { Badge, Card } from '../ui/ui'

const SV_COUNT = MODEL.svm.supportVectors.length
const SV_PD = MODEL.svm.dualCoef.filter((a) => a > 0).length

const STEPS = [
  {
    icon: Mic,
    title: 'Ses kaydı',
    text: 'Kullanıcı 3–5 saniye boyunca sabit bir "aaa" sesi çıkarır. Kayıt cihazdan çıkmaz.',
    chip: 'Mikrofon',
    color: 'from-brand-500 to-violet-500',
  },
  {
    icon: AudioWaveform,
    title: '16 kHz ön işleme',
    text: 'Sinyal tek kanala indirilir, 16 kHz\'e örneklenir, DC kayması temizlenir ve sessiz çerçeveler atılır.',
    chip: '40 ms pencere · 10 ms adım',
    color: 'from-violet-500 to-fuchsia-500',
  },
  {
    icon: ScanSearch,
    title: 'Özellik çıkarımı',
    text: 'Otokorelasyonla perde bulunur; Jitter, Shimmer, HNR, NHR ve MFCC 1–12 hesaplanır. Mikrofona bağlı ses şiddeti ve cinsiyete bağlı perde (Fo) modele girmez.',
    chip: `${MODEL.features.length} sayı`,
    color: 'from-fuchsia-500 to-rose-500',
  },
  {
    icon: SlidersHorizontal,
    title: 'Standartlaştırma',
    text: 'Her özellik eğitim verisinin ortalaması ve sapmasıyla ölçeklenir: z = (x − μ) / σ.',
    chip: 'StandardScaler',
    color: 'from-amber-500 to-orange-500',
  },
  {
    icon: Sigma,
    title: 'SVM karar fonksiyonu',
    text: 'Yeni ses, eğitimdeki destek vektörlerine RBF çekirdeğiyle benzerliğine göre puanlanır.',
    chip: 'f(x) = Σ αᵢ·K(xᵢ, x) + b',
    color: 'from-teal-500 to-emerald-500',
  },
  {
    icon: Percent,
    title: 'Platt olasılığı',
    text: 'Karar değeri sigmoid ile 0–100 arası olasılığa çevrilir: P = 1 / (1 + e^(A·f − B)).',
    chip: 'Risk skoru',
    color: 'from-sky-500 to-brand-500',
  },
]

/** Adımlar arasındaki, içinden ışık akan bağlantı oku. */
function Connector({ i }) {
  return (
    <div className="flex shrink-0 items-center justify-center py-1 lg:w-6 lg:py-0" aria-hidden>
      <div className="relative h-6 w-1 overflow-hidden rounded-full bg-slate-200 lg:h-1 lg:w-6 dark:bg-slate-800">
        <motion.span
          className="absolute inset-0 rounded-full bg-gradient-to-b from-transparent via-brand-500 to-transparent lg:bg-gradient-to-r"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.3, ease: 'easeInOut' }}
        />
      </div>
      <ChevronRight className="hidden size-4 text-slate-500 lg:block" />
    </div>
  )
}

/** "Model nasıl çalışır?" bölümü: sesten olasılığa giden 6 adımlık işlem hattı. */
export default function ModelPipeline() {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-stretch">
        {STEPS.map((s, i) => (
          <div key={s.title} className="flex flex-col lg:flex-1 lg:flex-row">
            <motion.div
              className="group relative flex-1 rounded-2xl border border-slate-200/80 bg-white/60 p-4 transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-900/5 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-brand-500/40"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex items-center gap-2.5 lg:flex-col lg:items-start">
                <span className={`grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${s.color}`}>
                  <s.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">Adım {i + 1}</p>
                  <h3 className="text-sm leading-tight font-bold text-slate-900 dark:text-white">{s.title}</h3>
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{s.text}</p>
              <p className="mt-3 inline-block rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">{s.chip}</p>
            </motion.div>
            {i < STEPS.length - 1 && <Connector i={i} />}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 border-t border-slate-200/80 pt-5 text-sm md:grid-cols-3 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Destek vektörü sayısı</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{SV_COUNT}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge color="emerald">{SV_COUNT - SV_PD} sağlıklı</Badge>
            <Badge color="rose">{SV_PD} Parkinson</Badge>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">RBF çekirdeği</p>
          <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">K(xᵢ, x) = exp(−γ‖xᵢ − x‖²)</p>
          <p className="mt-1 text-xs text-slate-500">γ = {fmt(MODEL.svm.gamma, 5)} (kişi bazlı ızgara aramasıyla seçildi)</p>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Karar sınırı</p>
          <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">b = {fmt(MODEL.svm.intercept, 4)}</p>
          <p className="mt-1 text-xs text-slate-500">
            f(x) &gt; 0 ⇒ Parkinson sınıfı · Platt katsayıları A = {fmt(MODEL.svm.probA, 3)}, B = {fmt(MODEL.svm.probB, 3)}
          </p>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Basitçe: model, eğitim sırasında iki sınıfın sınırına en yakın ve en "öğretici" {SV_COUNT} kaydı (destek vektörleri) ezberler. Yeni bir ses geldiğinde bu kayıtların her
        birine ne kadar benzediği ölçülür; Parkinson örneklerine benzerlik puanı artırır, sağlıklı örneklere benzerlik azaltır.
      </p>
    </Card>
  )
}
