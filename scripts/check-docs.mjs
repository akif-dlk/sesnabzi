/**
 * Belge–kod tutarlılık denetimi: README ve docs/ içindeki model sayılarının src/data/model.json ile
 * aynı olduğunu kontrol eder. Model yeniden eğitilip belge güncellenmezse `npm run check` başarısız olur.
 * (Tur 2 değerlendirmesinde belgelerde eski model sayıları kalmıştı; bu betik o hatayı önlemek için.)
 */
import { readFileSync } from 'node:fs'

const model = JSON.parse(readFileSync(new URL('../src/data/model.json', import.meta.url), 'utf8'))
const m = model.metrics
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
const yz = readFileSync(new URL('../docs/YAPAY_ZEKA_KULLANIMI.md', import.meta.url), 'utf8')

/** Türkçe yazım: 0.6807 → "%68,1" */
const pct = (v, d = 1) => `%${(v * 100).toFixed(d).replace('.', ',')}`
const dec = (v, d = 2) => v.toFixed(d).replace('.', ',')

/** Bant için olabilirlik oranıyla sonsal olasılık (Model sayfasıyla aynı hesap) */
const totH = Object.values(m.bands).reduce((s, b) => s + b.healthy, 0)
const totP = Object.values(m.bands).reduce((s, b) => s + b.parkinson, 0)
const post = (k, prev) => {
  const lr = m.bands[k].parkinson / totP / (m.bands[k].healthy / totH)
  const o = (lr * prev) / (1 - prev)
  return o / (1 + o)
}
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
  ['README', readme, `karşı ${pct(m.withFoCvBalancedAccuracy)})`],
  ...['low', 'mid', 'high'].map((k, i) => [
    'README',
    readme,
    `| ${['Düşük', 'Orta', 'Yüksek'][i]} | ${m.bands[k].healthy} | ${m.bands[k].parkinson} | ${pct(post(k, 0.01))} | ${pct(post(k, 0.2))} |`,
  ]),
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
if (hata) {
  console.error(`\n${hata} sayı belgelerde güncel değil (kaynak: src/data/model.json).`)
  process.exit(1)
}
console.log('\nBelgelerdeki model sayıları model.json ile tutarlı.')
