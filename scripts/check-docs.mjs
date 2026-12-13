/**
 * Belge–kod tutarlılık denetimi: README, docs/MODEL.md ve docs/ içindeki model sayılarının src/data/model.json ile
 * aynı olduğunu kontrol eder. Model yeniden eğitilip belge güncellenmezse `npm run check` başarısız olur.
 * (Tur 2 değerlendirmesinde belgelerde eski model sayıları kalmıştı; bu betik o hatayı önlemek için.)
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const model = JSON.parse(readFileSync(new URL('../src/data/model.json', import.meta.url), 'utf8'))
const m = model.metrics
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
const modelDoc = readFileSync(new URL('../docs/MODEL.md', import.meta.url), 'utf8')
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
  ['MODEL', modelDoc, `dengeli doğruluk ${pct(m.cvBalancedAccuracy)} ± ${pct(m.cvBalancedAccuracyStd)}`],
  ['MODEL', modelDoc, `AUC ${dec(m.cvAuc)} ± ${dec(m.cvAucStd)}`],
  ['MODEL', modelDoc, `ham doğruluk ${pct(m.cvMean)} ± ${pct(m.cvStd)}`],
  ['MODEL', modelDoc, `**${pct(m.majorityBaseline)}**`],
  ['MODEL', modelDoc, `dengeli doğruluk ${pct(m.balancedAccuracy)}, AUC ${dec(m.auc)}, ham doğruluk ${pct(m.testAccuracy)}`],
  ['MODEL', modelDoc, `${pct(m.recallParkinson)} (${tp}/${tp + fn}) / ${pct(m.specificity)} (${tn}/${tn + fp})`],
  ['MODEL', modelDoc, `${model.svm.supportVectors.length} destek vektörünü`],
  ['MODEL', modelDoc, `(${model.features.length}). **Bilerek çıkarılanlar:**`],
  ['MODEL', modelDoc, `aynı model ${pct(m.leakyCvMean)} ham doğruluk`],
  // Türkçe ek (…'ye / …'e) sayıya göre değiştiği için yalnızca sayı ve sonrasındaki kesme işareti aranır
  ['MODEL', modelDoc, `dengeli doğruluk ${pct(m.noFoCvBalancedAccuracy)}'`],
  ['MODEL', modelDoc, `karşı ${pct(m.withFoCvBalancedAccuracy)};`],
  ...['low', 'mid', 'high'].map((k, i) => {
    const b = m.bands[k]
    return [
      'MODEL',
      modelDoc,
      `| ${['Düşük', 'Orta', 'Yüksek'][i]} | ${b.healthy} (${b.healthySpeakers}) | ${b.parkinson} | ${dec(b.lr)} (${dec(b.lrLow)}–${dec(b.lrHigh)}) | ${postCi(b, 0.01)} | ${postCi(b, 0.2)} |`,
    ]
  }),
  ['MODEL', modelDoc, `yalnızca ${m.healthySpeakers} sağlıklı kişi`],
  ['MODEL', modelDoc, `kişi içi standart sapma ${dec(rt.sd, 1)} puan`],
  ['MODEL', modelDoc, `${rt.speakers} kişiden ${rt.speakersCrossingBand}'`],
  ['MODEL', modelDoc, `en az **${Math.round(rt.mdc95)} puan**`],
  ['MODEL', modelDoc, `${Math.round(rt.maxRange)} puana kadar fark`],
  ['MODEL', modelDoc, `kişi düzeyinde AUC ${dec(rt.speakerMeanAuc)} (tek kayıtta ${dec(rt.recordAuc)})`],
  ['README', readme, `kişilerin %${Math.round((100 * rt.speakersCrossingBand) / rt.speakers)}'inde`],
  ['MODEL', modelDoc, `kapsıyor (${dec(m.bands.mid.lrLow)}–${dec(m.bands.mid.lrHigh)})`],
  // README özeti (tur 5: ayrıntı docs/MODEL.md'ye taşındı; özet sayılar da güncel kalmalı)
  ['README', readme, `dengeli doğruluk ${pct(m.cvBalancedAccuracy, 0)}, AUC ${dec(m.cvAuc)}`],
  ['README', readme, `ham doğruluk ${pct(m.majorityBaseline)}`],
  ['README', readme, `≥ ${Math.round(rt.mdc95)} puan`],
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
const kaynaklar = [['README.md', readme], ['docs/MODEL.md', modelDoc], ...tara(join(kokDizin, 'src')).map((f) => [relative(kokDizin, f), readFileSync(f, 'utf8')])]
for (const [ifade, neden] of yasakli) {
  for (const [ad, metin] of kaynaklar) {
    if (metin.includes(ifade)) {
      console.log(`✗ ${ad}: bayat ifade "${ifade}" (${neden})`)
      hata++
    }
  }
}
if (!hata) console.log(`✔ ${yasakli.length} bayat ifade README, docs/MODEL.md ve src içinde geçmiyor`)
if (hata) {
  console.error(`\n${hata} sayı belgelerde güncel değil (kaynak: src/data/model.json).`)
  process.exit(1)
}
console.log('\nBelgelerdeki model sayıları model.json ile tutarlı.')
