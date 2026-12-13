/**
 * Belge–kod tutarlılık denetimi: README ve docs/ içindeki model sayılarının src/data/model.json ile
 * aynı olduğunu kontrol eder. Model yeniden eğitilip belge güncellenmezse `npm run check` başarısız olur.
 * (Tur 2 değerlendirmesinde belgelerde eski model sayıları kalmıştı; bu betik o hatayı önlemek için.)
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const model = JSON.parse(readFileSync(new URL('../src/data/model.json', import.meta.url), 'utf8'))
const m = model.metrics
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
const yz = readFileSync(new URL('../docs/YAPAY_ZEKA_KULLANIMI.md', import.meta.url), 'utf8')

/** Türkçe yazım: 0.6807 → "%68,1" */
// Arayüzle aynı biçimlendirme (toLocaleString, tr-TR): toFixed bazı sayıları (ör. 1,355) farklı yuvarlar
const dec = (v, d = 2) => v.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = (v, d = 1) => `%${dec(v * 100, d)}`

/** Olabilirlik oranıyla sonsal olasılık (Model sayfasıyla aynı hesap) */
const post = (lr, prev) => {
  const o = (lr * prev) / (1 - prev)
  return o / (1 + o)
}
/** "%2,4 (1,7–3,8)" biçimi */
const postCi = (b, prev) => `${pct(post(b.lr, prev))} (${dec(post(b.lrLow, prev) * 100, 1)}–${dec(post(b.lrHigh, prev) * 100, 1)})`
const rt = m.retest
const [[tn, fp], [fn, tp]] = m.confusionMatrix

const beklenen = [
  ['README', readme, `dengeli doğruluk ${pct(m.cvBalancedAccuracy)} ± ${pct(m.cvBalancedAccuracyStd)}`],
  ['README', readme, `AUC ${dec(m.cvAuc)} ± ${dec(m.cvAucStd)}`],
  ['README', readme, `ham doğruluk ${pct(m.cvMean)} ± ${pct(m.cvStd)}`],
  ['README', readme, `**${pct(m.majorityBaseline)}**`],
  ['README', readme, `dengeli doğruluk ${pct(m.balancedAccuracy)}, AUC ${dec(m.auc)}, ham doğruluk ${pct(m.testAccuracy)}`],
  ['README', readme, `${pct(m.recallParkinson)} (${tp}/${tp + fn}) / ${pct(m.specificity)} (${tn}/${tn + fp})`],
  ['README', readme, `${model.svm.supportVectors.length} destek vektörünü`],
  ['README', readme, `(${model.features.length}). **Bilerek çıkarılanlar:**`],
  ['README', readme, `aynı model ${pct(m.leakyCvMean)} ham doğruluk`],
  // Türkçe ek (…'ye / …'e) sayıya göre değiştiği için yalnızca sayı ve sonrasındaki kesme işareti aranır
  ['README', readme, `dengeli doğruluk ${pct(m.noFoCvBalancedAccuracy)}'`],
  ['README', readme, `karşı ${pct(m.withFoCvBalancedAccuracy)};`],
  ...['low', 'mid', 'high'].map((k, i) => {
    const b = m.bands[k]
    return [
      'README',
      readme,
      `| ${['Düşük', 'Orta', 'Yüksek'][i]} | ${b.healthy} (${b.healthySpeakers}) | ${b.parkinson} | ${dec(b.lr)} (${dec(b.lrLow)}–${dec(b.lrHigh)}) | ${postCi(b, 0.01)} | ${postCi(b, 0.2)} |`,
    ]
  }),
  ['README', readme, `yalnızca ${m.healthySpeakers} sağlıklı kişi`],
  ['README', readme, `kişi içi standart sapma ${dec(rt.sd, 1)} puan`],
  ['README', readme, `${rt.speakers} kişiden ${rt.speakersCrossingBand}'`],
  ['README', readme, `en az **${Math.round(rt.mdc95)} puan**`],
  ['README', readme, `${Math.round(rt.maxRange)} puana kadar fark`],
  ['README', readme, `kişi düzeyinde AUC ${dec(rt.speakerMeanAuc)} (tek kayıtta ${dec(rt.recordAuc)})`],
  ['README', readme, `kişilerin %${Math.round((100 * rt.speakersCrossingBand) / rt.speakers)}'inde`],
  ['README', readme, `kapsıyor (${dec(m.bands.mid.lrLow)}–${dec(m.bands.mid.lrHigh)})`],
  ['YAPAY_ZEKA_KULLANIMI', yz, `${model.svm.supportVectors.length} destek vektörü`],
  ['YAPAY_ZEKA_KULLANIMI', yz, `${m.testSize} test örneğinde`],
]

let hata = 0
for (const [dosya, metin, parca] of beklenen) {
  if (metin.includes(parca)) console.log(`✔ ${dosya}: ${parca}`)
  else {
    console.log(`✗ ${dosya}: bulunamadı → ${parca}`)
    hata++
  }
}

// Tek yönlü denetim bayat sayının belgede kalmasını yakalamıyordu (tur 4, bulgu 10).
// Önceki turlarda düzeltilmiş ifadeler README'de ve kaynak kodda (yorumlar dahil) bir daha geçmemeli.
// (YZ belgesi ve değerlendirme belgesi bu değerleri tarihçe olarak anar; onlar taranmaz.)
const yasakli = [
  ['~7,5 puan', "tekrar ölçüm SD'si 10,9"],
  ['41 birim', 'test sayısı belgelerde yazılmıyor'],
  ['0,003', 'doğrulama farkı belgelerde yazılmıyor'],
  ['puana kadar farklı çıkabilir', 'MDC bir üst sınır değil'],
  ['10 ms çerçevelerden hesaplanan bir yaklaşım', 'Jitter/Shimmer artık döngü bazlı'],
]
const tara = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tara(join(dir, e.name)) : /\.(jsx?|mjs)$/.test(e.name) && !e.name.endsWith('.json') ? [join(dir, e.name)] : [],
  )
const kokDizin = fileURLToPath(new URL('..', import.meta.url))
const kaynaklar = [['README.md', readme], ...tara(join(kokDizin, 'src')).map((f) => [relative(kokDizin, f), readFileSync(f, 'utf8')])]
for (const [ifade, neden] of yasakli) {
  for (const [ad, metin] of kaynaklar) {
    if (metin.includes(ifade)) {
      console.log(`✗ ${ad}: bayat ifade "${ifade}" (${neden})`)
      hata++
    }
  }
}
if (!hata) console.log(`✔ ${yasakli.length} bayat ifade README ve src içinde geçmiyor`)
if (hata) {
  console.error(`\n${hata} sayı belgelerde güncel değil (kaynak: src/data/model.json).`)
  process.exit(1)
}
console.log('\nBelgelerdeki model sayıları model.json ile tutarlı.')
