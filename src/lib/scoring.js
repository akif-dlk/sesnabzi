/**
 * Skor hesapları.
 *
 * ÖNEMLİ: Birleşik skor, kalibre edilmiş bir model olasılığı (ses) ile doğrulanmamış sezgisel
 * puanları (spiral, parmak vurma, anket) ağırlıklı ortalamayla bir araya getirir. Ağırlıklar ve
 * 35/60 eşikleri bu proje için seçilmiş tasarım kararlarıdır, klinik bir kaynaktan gelmez.
 * Bu yüzden arayüz birleşik skoru her zaman test bazındaki skorlarla birlikte gösterir.
 *
 * - Ses testi: SVC modelinin Parkinson sınıfı olasılığı (veriyle eğitilmiş, metrikleri "Model" sayfasında).
 * - Spiral, parmak vurma ve anket: literatürdeki bilinen belirtilere dayanan SEZGİSEL (heuristic)
 *   ölçümlerdir; klinik olarak doğrulanmamıştır. Eşikler `THRESHOLDS` içinde açıkça tanımlıdır.
 *
 * Bütün skorlar 0–100 aralığındadır; yüksek değer = Parkinson ile ilişkili bulguların daha belirgin olması.
 */

/** Birleşik skor ağırlıkları (tasarım kararı: veriyle eğitilmiş tek test olan sese en yüksek ağırlık). */
export const WEIGHTS = { voice: 0.45, survey: 0.25, spiral: 0.15, tapping: 0.15 }

/** Hangi skorun eğitilmiş bir modelden, hangisinin sezgisel kurallardan geldiği. */
export const PART_SOURCE = { voice: 'model', survey: 'heuristic', spiral: 'heuristic', tapping: 'heuristic' }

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

/**
 * Parmak vurma metriklerinden 0–100 skor.
 *
 * Vuruş sayısı eşikleri (15 sn'de 70 → 30) fare ve dokunmatik ekran için seçilmiş tasarım
 * kararlarıdır; kaç kişiyle denendiğine dair veri yoktur. Klavyede tuş yolu ve parmak hareketi
 * farklı olduğu için (tur 4, bulgu 9) klavye girişinde vuruş sayısı skora katılmaz, yalnızca
 * gösterilir; skor ritim düzensizliği, yorulma ve hatalardan hesaplanır.
 * @param {{ taps: number, cv: number, decrement: number, errors: number }} m
 * @param {'mouse' | 'touch' | 'pen' | 'keyboard' | null} [input]
 */
export function tappingScore({ taps, cv, decrement, errors }, input = null) {
  const t = THRESHOLDS.tapping
  const parts = [
    [0.3, ramp(cv, ...t.cv)],
    [0.2, ramp(decrement, ...t.decrement)],
    [0.15, ramp(errors, ...t.errors)],
  ]
  if (input !== 'keyboard') parts.push([0.35, ramp(taps, ...t.taps)])
  const w = parts.reduce((a, [k]) => a + k, 0)
  return Math.round((parts.reduce((a, [k, v]) => a + k * v, 0) / w) * 100)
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

/**
 * Bir oturumun alt skorlarını tek nesnede toplar.
 * Eğitim verisinin aralığı dışında kalan (reliable === false) ses ölçümü skora katılmaz.
 */
export function sessionParts(s) {
  return {
    voice: s.voice && s.voice.reliable !== false && Number.isFinite(s.voice.proba) ? Math.round(s.voice.proba * 100) : null,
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

/**
 * Birleşik skora göre kullanıcıya gösterilecek öneri metni.
 * @param {'low' | 'mid' | 'high'} levelKey
 * @param {{ hasVoice?: boolean }} [opts] Skora güvenilir bir ses ölçümü katıldı mı (metin buna göre değişir)
 */
export function adviceFor(levelKey, { hasVoice = true } = {}) {
  const why = hasVoice
    ? 'ses modeli yeni kişilerde Parkinson kayıtlarının yaklaşık üçte birini kaçırır ve sağlıklı kişilerin bir kısmını yanlış işaretler, diğer testler ise sezgiseldir'
    : 'bu skor yalnızca sezgisel testlerden (anket, çizim, vurma) hesaplandı; bu testler verilerle doğrulanmamıştır'
  switch (levelKey) {
    case 'high':
      return `Bu taramada Parkinson ile ilişkilendirilen bulgular belirgin çıktı. Bu bir tanı değildir: ${why}. Genel nüfusta "Yüksek" sonuç alanların büyük çoğunluğu hasta değildir. Belirtileriniz varsa bir nöroloji uzmanına danışın; raporu yazdırıp götürebilirsiniz.`
    case 'mid':
      return 'Bazı ölçümler sınırda. Ortam gürültüsü, mikrofon, yorgunluk, soğuk algınlığı veya kullandığınız cihaz sonucu etkileyebilir. Birkaç gün arayla aynı cihazla tekrarlayın; belirtileriniz sürüyorsa bir uzmana danışın.'
    default:
      return 'Bu taramada belirgin bir bulgu çıkmadı. Bu, hastalığın olmadığı anlamına gelmez: tarama araçları erken evreyi kaçırabilir. Yeni bir belirti fark ederseniz doktorunuza danışın.'
  }
}
