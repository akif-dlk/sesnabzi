import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Database,
  FileCode2,
  Layers,
  Microscope,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import DataExplorer from '../components/model/DataExplorer'
import ModelCharts from '../components/model/ModelCharts'
import ModelPipeline from '../components/model/ModelPipeline'
import WhatIfLab from '../components/model/WhatIfLab'
import { fmt } from '../components/charts/chartTheme'
import { Page } from '../components/layout/Layout'
import { AnimatedNumber, Badge, Card, CardTitle, PageHeader, Reveal, StatCard } from '../components/ui/ui'
import dataset from '../data/dataset.json'
import { MODEL } from '../lib/predictor'

const M = MODEL.metrics
const pct = (v, d = 1) => `%${fmt(v * 100, d)}`

/** Oranı Türkçe yazımla ("%70,5") ve sayaç animasyonuyla gösterir. */
function Pct({ v }) {
  return <AnimatedNumber value={v * 100} decimals={1} prefix="%" />
}

/** Bölüm başlığı: küçük üst başlık + büyük başlık + kısa açıklama. */
function SectionHeading({ eyebrow, title, children }) {
  return (
    <Reveal className="mt-16 mb-6 max-w-3xl">
      <p className="text-xs font-bold tracking-widest text-brand-600 uppercase dark:text-brand-400">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">{title}</h2>
      {children && <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{children}</p>}
    </Reveal>
  )
}

/** Anahtar–değer satırlarından oluşan küçük künye listesi. */
function FactList({ items }) {
  return (
    <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
      {items.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4 py-2">
          <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
          <dd className="text-right font-semibold text-slate-800 dark:text-slate-100">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const LIMITS = [
  {
    title: 'Klinik kayıt koşulları',
    text: 'Veri seti klinikte, profesyonel mikrofonlarla ve kontrollü ortamda kaydedildi. Telefon veya dizüstü mikrofonu aynı ölçümleri farklı üretir.',
  },
  {
    title: 'Sınıf dengesizliği',
    text: `Kayıtların ${pct(dataset.classCounts.parkinson / dataset.rows, 0)}'i Parkinson grubundan. Ham olasılık bu orana göre kalibre olduğundan uygulama önsel düzeltilmiş skoru gösterir. Gerçek nüfusta Parkinson çok daha seyrektir; skor bir hastalık olasılığı değildir.`,
  },
  {
    title: 'Ölçüm yöntemi farkı',
    text: 'Veri setindeki Jitter/Shimmer periyottan periyoda (Praat) ölçülmüştür. Tarayıcı da döngü döngü ölçer (tepe işaretleme); bilinen jitter/shimmer\'lı sentetik seslerde hata perdeye ve formantlara bağlı olarak ×0,9–1,4 arasıdır (geniş formantlarda ±%20; harmonik F1\'e denk gelince en kötü), ama gerçek kayıtlarda Praat\'a karşı kalibre edilmemiştir. HNR en fazla ~33 dB ölçülebilir. Ses şiddeti ve MFCC 0 mikrofon uzaklığına bağlı olduğu için, temel frekans (Fo) ise cinsiyete bağlı olduğu için modelden çıkarıldı.',
  },
  {
    title: 'Küçük veri seti',
    text: `${M.speakers} kişiden ${dataset.rows} kayıt makine öğrenmesi için küçüktür. Kişi bazlı doğrulamada dengeli doğruluk yaklaşık ${pct(M.cvBalancedAccuracy, 0)}, AUC ${fmt(M.cvAuc, 2)}'dir; farklı mikrofonlarda daha düşük olabilir.`,
  },
  {
    title: 'Tıbbi cihaz değildir',
    text: 'SesNabzı eğitim amaçlı bir ön tarama aracıdır; tanı koymaz, klinik olarak doğrulanmamıştır ve hekim muayenesinin yerini tutmaz.',
  },
  {
    title: 'Diğer testler sezgiseldir',
    text: 'Spiral çizim, parmak vurma ve belirti anketi eğitilmiş modeller değildir; literatürdeki bulgulara dayanan sezgisel (heuristic) puanlamalardır.',
  },
]

/** Model ve Veri sayfası: yapay zeka modelinin nasıl eğitildiğini, ne kadar başarılı olduğunu ve sınırlarını şeffafça anlatır. */
export default function ModelPage() {
  const [rows, setRows] = useState(null)
  const [rowsError, setRowsError] = useState(false)

  // 755 satırlık ham veri (~114 KB) yalnızca bu sayfada ve ihtiyaç anında yüklenir
  useEffect(() => {
    let alive = true
    import('../data/dataset-rows.json')
      .then((m) => alive && setRows(m.default))
      .catch(() => alive && setRowsError(true))
    return () => {
      alive = false
    }
  }, [])

  const svCount = MODEL.svm.supportVectors.length

  return (
    <Page wide>
      <PageHeader eyebrow="Yapay Zeka Modeli" title="Model ve Veri" icon={BrainCircuit}>
        SesNabzı'nın ses analizi, gerçek hasta kayıtlarıyla eğitilmiş bir Destek Vektör Makinesi (SVM) modeline dayanır. Bu sayfada modelin hangi veriyle eğitildiğini, sesinizi
        nasıl sayılara çevirip karar verdiğini, ne kadar başarılı olduğunu ve nerede yanılabileceğini açıkça görebilirsiniz.
      </PageHeader>

      {/* Künye: veri seti ve model */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <Card className="h-full">
            <CardTitle icon={Database} sub="UCI Machine Learning Repository · Sakar ve ark., 2019">
              Veri seti
            </CardTitle>
            <p className="mb-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              İstanbul Üniversitesi-Cerrahpaşa Tıp Fakültesi Nöroloji Anabilim Dalı'nda toplanan Parkinson ses veri seti. Katılımcılar sürekli bir "a" sesi çıkarmış, kayıtlardan
              akustik ölçümler hesaplanmıştır.
            </p>
            <FactList
              items={[
                ['Kayıt sayısı', `${dataset.rows} kayıt · ${M.speakers} kişi (kişi başına 3 kayıt)`],
                ['Sınıflar', `${dataset.classCounts.healthy} sağlıklı · ${dataset.classCounts.parkinson} Parkinson`],
                ['Özellik sayısı', `19 çıkarılır · model ${MODEL.features.length} tanesini kullanır`],
                ['Modele girmeyenler', 'Ses şiddeti ve MFCC 0 (mikrofona bağlı), Fo (cinsiyete bağlı)'],
                ['Eğitim / test bölmesi', `${M.trainSize} / ${M.testSize} kayıt · kişi bazlı (aynı kişi iki tarafta olmaz)`],
              ]}
            />
          </Card>
        </Reveal>
        <Reveal delay={0.08}>
          <Card className="h-full">
            <CardTitle icon={Cpu} sub="Python scikit-learn ile eğitildi, tarayıcıda JavaScript ile çalışır">
              Model
            </CardTitle>
            <div className="mb-3 flex flex-wrap gap-1.5">
              <Badge color="brand">StandardScaler</Badge>
              <Badge color="violet">SVC · RBF çekirdek</Badge>
              <Badge color="teal">C = {MODEL.params.C}</Badge>
              <Badge color="teal">γ = {MODEL.params.gamma}</Badge>
              <Badge color="amber">class_weight = "{MODEL.params.class_weight}"</Badge>
            </div>
            <FactList
              items={[
                ['Destek vektörü', `${svCount} adet × ${MODEL.features.length} boyut`],
                ['Hiperparametre seçimi', 'Izgara arama · kişi bazlı iç doğrulama'],
                ['Kullanılmayan özellikler', 'Ses şiddeti, MFCC 0 (mikrofon uzaklığına bağlı), Fo (cinsiyete bağlı)'],
                ['Olasılık', 'Platt ölçeklemesi + önsel düzeltme (sınıflar eşit)'],
                ['Eğitim doğruluğu', `${pct(M.trainAccuracy)} (çoğunluk taban çizgisi ${pct(M.majorityBaseline)})`],
                ['Çıkarım', 'Tamamen cihazda · sunucuya veri gitmez'],
              ]}
            />
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Eğitilen modelin tüm parametreleri JSON'a aktarıldı. <code className="rounded bg-emerald-100 px-1 font-mono dark:bg-emerald-500/20">npm run verify</code> komutu,
                JavaScript çıkarımının {M.testSize} test kaydında ve örnek ses dosyalarında Python ile aynı sonucu verdiğini doğrular.
              </span>
            </p>
          </Card>
        </Reveal>
      </div>

      {/* Başarı metrikleri */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Reveal>
          <StatCard
            icon={Target}
            label="Dengeli doğruluk (kişi bazlı CV)"
            value={<Pct v={M.cvBalancedAccuracy} />}
            hint={`Yazı tura %50 · ham doğruluk ${pct(M.cvMean)}, ama herkese "Parkinson" demek bile ${pct(M.majorityBaseline)} alır`}
          />
        </Reveal>
        <Reveal delay={0.05}>
          <StatCard icon={TrendingUp} label="ROC AUC (CV)" value={M.cvAuc} decimals={3} color="teal" hint={`Ayrılmış testte ${fmt(M.auc, 3)} · 1,0 kusursuz, 0,5 yazı tura`} />
        </Reveal>
        <Reveal delay={0.1}>
          <StatCard icon={Layers} label="Dengeli doğruluk (test)" value={<Pct v={M.balancedAccuracy} />} color="brand" hint={`${M.testSize} kayıt / ${M.testSpeakers} kişilik ayrılmış test · iki sınıfın ortalaması`} />
        </Reveal>
        <Reveal delay={0.15}>
          <StatCard icon={Microscope} label="Parkinson duyarlılığı" value={<Pct v={M.recallParkinson} />} color="rose" hint={`Testte Parkinson kayıtlarının yakalanma oranı · ${pct(1 - M.recallParkinson, 0)}'i kaçırıldı`} />
        </Reveal>
        <Reveal delay={0.2}>
          <StatCard icon={ShieldCheck} label="Özgüllük" value={<Pct v={M.specificity} />} color="amber" hint="Testte sağlıklı kayıtların doğru tanınma oranı" />
        </Reveal>
      </div>

      <SectionHeading eyebrow="Adım adım" title="Model nasıl çalışır?">
        Sesiniz önce sayılara, sonra bir karar puanına, en son da 0–100 arası bir olasılığa dönüşür. Bütün adımlar tarayıcınızda, bir Web Worker içinde çalışır.
      </SectionHeading>
      <Reveal>
        <ModelPipeline />
      </Reveal>

      <SectionHeading eyebrow="Başarı" title="Model ne kadar iyi?">
        Model, eğitimde hiç görmediği {M.testSpeakers} kişinin {M.testSize} kaydı üzerinde sınandı. Veri setinin {pct(M.majorityBaseline, 0)}'i Parkinson olduğu için ham doğruluk
        yanıltıcıdır; bu yüzden dengeli doğruluk ve AUC esas alınır. Aynı kişinin kayıtları hem eğitimde hem testte olursa model kişiyi
        tanıyarak başarılı görünür; bu yüzden bölme kişi bazında yapıldı. Kayıt bazında rastgele bölmeyle (eski yöntem) aynı model {pct(M.leakyCvMean)} doğruluk gösterirdi;
        1. projedeki ayarlarla bu fark daha da büyüktü.
      </SectionHeading>
      <ModelCharts />

      <SectionHeading eyebrow="Veri" title="Veriyi keşfet">
        Sağlıklı ve Parkinson gruplarının akustik ölçümleri nasıl farklılaşıyor? Bir özellik seçin, dağılımı karşılaştırın.
      </SectionHeading>
      {rowsError && (
        <p className="mb-4 rounded-2xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-200">Ham kayıtlar yüklenemedi; saçılım grafiği ve rastgele kayıt devre dışı.</p>
      )}
      <DataExplorer rows={rows} />

      <SectionHeading eyebrow="Etkileşimli deney" title="Ne olur? Laboratuvarı">
        Gerçek bir model, gerçek veri: değerleri değiştirin, Parkinson olasılığının anında nasıl tepki verdiğini izleyin.
      </SectionHeading>
      <Reveal>
        <WhatIfLab rows={rows} />
      </Reveal>

      <SectionHeading eyebrow="Dürüstlük" title="Sınırlılıklar">
        İyi bir yapay zeka projesi, neyi yapamadığını da açıkça söyler.
      </SectionHeading>
      <Reveal>
        <Card className="border-amber-200/80 dark:border-amber-500/20">
          <CardTitle icon={AlertTriangle} sub="Sonuçları yorumlarken bunları göz önünde bulundurun">
            Modelin bilinen sınırları
          </CardTitle>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LIMITS.map((l, i) => (
              <li key={l.title} className="flex gap-3 rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-100 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">{i + 1}</span>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{l.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{l.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
            <FileCode2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            {/* Metin tek bir satır içi kapta: flex öğesi olmadığından dar ekranda alt satıra kayabilir */}
            <span className="min-w-0 break-words">
              Eğitim betiği: <code className="font-mono">scripts/train_model.py</code> · Model dosyası: <code className="font-mono">src/data/model.json</code> · Çıkarım:{' '}
              <code className="font-mono">src/lib/model.js</code>
            </span>
          </p>
        </Card>
      </Reveal>
    </Page>
  )
}
