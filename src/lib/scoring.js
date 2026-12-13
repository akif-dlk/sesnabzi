/**
 * Skor hesapları.
 *
 * - Ses testi: SVC modelinin Parkinson sınıfı olasılığı (veriyle eğitilmiş, metrikleri "Model" sayfasında).
 * - Spiral, parmak vurma ve anket: literatürdeki bilinen belirtilere dayanan SEZGİSEL (heuristic)
 *   ölçümlerdir; klinik olarak doğrulanmamıştır. Eşikler `THRESHOLDS` içinde açıkça tanımlıdır.
 *
 * Bütün skorlar 0–100 aralığındadır; yüksek değer = Parkinson ile ilişkili bulguların daha belirgin olması.
 */

export const WEIGHTS = { voice: 0.45, survey: 0.25, spiral: 0.15, tapping: 0.15 }

export const LEVELS = [
  { max: 35, key: 'low', label: 'Düşük', color: 'var(--color-risk-low)', tw: 'emerald' },
  { max: 60, key: 'mid', label: 'Orta', color: 'var(--color-risk-mid)', tw: 'amber' },
  { max: 101, key: 'high', label: 'Yüksek', color: 'var(--color-risk-high)', tw: 'rose' },
]

export const levelOf = (score) => LEVELS.find((l) => score < l.max) ?? LEVELS[2]

/** v değerini [lo, hi] aralığından [0, 1] aralığına doğrusal taşır ve kırpar. */
export const ramp = (v, lo, hi) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)))

export const THRESHOLDS = {
  spiral: {
    deviation: [2, 12], // spiral eğrisinden ortalama sapma (yarıçapın %'si)
    tremor: [0.4, 2.5], // yüksek frekanslı titreşim indeksi (yarıçapın %'si)
    speedCv: [0.35, 1.0], // çizim hızının değişkenlik katsayısı
  },
  tapping: {
    taps: [70, 30], // 15 sn'de toplam vuruş (azaldıkça skor artar)
    cv: [0.12, 0.45], // vuruş aralıklarının değişkenliği (ritim düzensizliği)
    decrement: [0.95, 0.65], // ikinci yarı / ilk yarı hız oranı (azalma = yorulma)
    errors: [1, 8], // aynı hedefe art arda vuruş sayısı
  },
}

/** Spiral çizim metriklerinden 0–100 skor. */
export function spiralScore({ deviation, tremor, speedCv }) {
  const t = THRESHOLDS.spiral
  const s = 0.4 * ramp(deviation, ...t.deviation) + 0.4 * ramp(tremor, ...t.tremor) + 0.2 * ramp(speedCv, ...t.speedCv)
  return Math.round(s * 100)
}

/** Parmak vurma metriklerinden 0–100 skor. */
export function tappingScore({ taps, cv, decrement, errors }) {
  const t = THRESHOLDS.tapping
  const s =
    0.35 * ramp(taps, ...t.taps) + 0.3 * ramp(cv, ...t.cv) + 0.2 * ramp(decrement, ...t.decrement) + 0.15 * ramp(errors, ...t.errors)
  return Math.round(s * 100)
}

/** Anket cevaplarından (0/1/2) ağırlıklı 0–100 skor. */
export function surveyScore(answers, questions) {
  let got = 0
  let max = 0
  for (const q of questions) {
    max += 2 * q.weight
    got += (answers[q.id] ?? 0) * q.weight
  }
  return max ? Math.round((got / max) * 100) : 0
}

/**
 * Tamamlanan testleri ağırlıklandırarak birleşik skor üretir.
 * Eksik testlerin ağırlığı kalanlar arasında orantılı dağıtılır.
 */
export function combineScores(parts) {
  const entries = Object.entries(WEIGHTS).filter(([k]) => parts[k] != null)
  if (!entries.length) return null
  const wsum = entries.reduce((s, [, w]) => s + w, 0)
  const score = Math.round(entries.reduce((s, [k, w]) => s + parts[k] * w, 0) / wsum)
  const level = levelOf(score)
  return {
    score,
    level: level.key,
    coverage: Math.round(wsum * 100), // testlerin ne kadarı tamamlandı (%)
    contributions: entries.map(([k, w]) => ({ key: k, score: parts[k], weight: w / wsum })),
  }
}

/** Bir oturumun alt skorlarını tek nesnede toplar. */
export function sessionParts(s) {
  return {
    voice: s.voice ? Math.round(s.voice.proba * 100) : null,
    survey: s.survey?.score ?? null,
    spiral: s.spiral?.score ?? null,
    tapping: s.tapping?.score ?? null,
  }
}

export const PART_LABELS = {
  voice: 'Ses Analizi',
  survey: 'Belirti Anketi',
  spiral: 'Spiral Çizim',
  tapping: 'Parmak Vurma',
}

/** Birleşik skora göre kullanıcıya gösterilecek öneri metni. */
export function adviceFor(levelKey) {
  switch (levelKey) {
    case 'high':
      return 'Ölçümlerinizde Parkinson ile ilişkilendirilen bulgular belirgin görünüyor. Bu bir tanı değildir; ancak bir nöroloji uzmanına danışmanızı öneririz. Sonuç raporunu yazdırıp doktorunuza götürebilirsiniz.'
    case 'mid':
      return 'Bazı ölçümler sınırda. Ortam gürültüsü, mikrofon kalitesi, yorgunluk veya soğuk algınlığı sonuçları etkileyebilir. Birkaç gün arayla testi tekrarlayın; belirtileriniz sürüyorsa bir uzmana danışın.'
    default:
      return 'Ölçümleriniz sağlıklı referans aralığıyla uyumlu görünüyor. Düzenli takip için testi aylık olarak tekrarlayabilirsiniz. Yeni bir belirti fark ederseniz doktorunuza danışın.'
  }
}
