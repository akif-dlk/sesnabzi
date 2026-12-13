/**
 * Tarayıcıda SVM (RBF çekirdekli Destek Vektör Makinesi) çıkarımı.
 *
 * scikit-learn ile eğitilen StandardScaler + SVC modelinin parametreleri
 * `src/data/model.json` dosyasından okunur. Tahmin tamamen kullanıcının
 * cihazında yapılır; hiçbir ses ya da ölçüm sunucuya gönderilmez.
 *
 * `createPredictor` saf bir fonksiyondur (Node.js doğrulama betiği de kullanır);
 * uygulama içinde hazır örnek için `src/lib/predictor.js` kullanılır.
 */
import { featureValue } from './audio/features.js'

/** Eğitim aralığının bu oranı kadar dışına taşan ölçümler "aralık dışı" sayılır. */
export const RANGE_MARGIN = 0.1

export function createPredictor(model) {
  const { scaler, svm, features, range } = model

  /** Özellik nesnesini modelin beklediği sıraya göre vektöre çevirir (özellik listesi model.json'daki features alanından gelir). */
  const vectorize = (f) => features.map((k) => featureValue(f, k))

  /**
   * Eğitim verisinin aralığından belirgin biçimde (aralık genişliğinin %10'undan fazla) dışarıda
   * kalan özellikleri listeler. RBF çekirdeği bu durumda tüm destek vektörlerinden uzaklaşır ve
   * karar değeri sabit kesişim değerine (b) yaklaşır: çıkan olasılık bir tahmin değil, modelin
   * varsayılanıdır. Böyle ölçümler arayüzde "güvenilir değil" olarak gösterilir.
   */
  function outOfRange(x) {
    if (!range) return []
    const out = []
    x.forEach((v, i) => {
      const lo = range.min[i]
      const hi = range.max[i]
      const pad = (hi - lo) * RANGE_MARGIN
      if (!Number.isFinite(v) || v < lo - pad || v > hi + pad) out.push({ feature: features[i], value: v, min: lo, max: hi })
    })
    return out
  }

  /** Ham özellik vektörünü StandardScaler ile ölçekler. */
  const scale = (x) => x.map((v, i) => (v - scaler.mean[i]) / scaler.scale[i])

  /** SVC karar fonksiyonu: Σ αᵢ·exp(-γ‖svᵢ − z‖²) + b  (pozitif ⇒ Parkinson sınıfı) */
  function decisionFunction(x) {
    const z = scale(x)
    const { supportVectors, dualCoef, intercept, gamma } = svm
    let sum = intercept
    for (let i = 0; i < supportVectors.length; i++) {
      const sv = supportVectors[i]
      let d = 0
      for (let j = 0; j < z.length; j++) {
        const t = sv[j] - z[j]
        d += t * t
      }
      sum += dualCoef[i] * Math.exp(-gamma * d)
    }
    return sum
  }

  /**
   * Platt ölçeklemesiyle Parkinson sınıfı olasılığı (0..1). scikit-learn'ün predict_proba değeriyle
   * aynıdır (npm run verify ile doğrulanır) ve eğitim verisindeki sınıf oranına (~%75 Parkinson) göre kalibredir.
   */
  function predictProba(x) {
    const f = decisionFunction(x)
    // libsvm ilk sınıfın olasılığını 1/(1+exp(A·d+B)) ile verir (d = −f); Parkinson = 1 − bu değer
    return 1 / (1 + Math.exp(svm.probA * f - svm.probB))
  }

  /**
   * Uygulamada gösterilen olasılık: önsel düzeltilmiş (sınıflar eşit olasılıklıymış gibi).
   * logit(p') = logit(p) − log(nParkinson / nSağlıklı). Veri setinin %75'i Parkinson kaydı olduğundan
   * ham olasılık herkese yüksek çıkar; düzeltme bu etkiyi kaldırır. Gerçek nüfusta Parkinson sıklığı
   * çok daha düşük olduğundan bu değer de bir "hastalık olasılığı" değildir, bir model skorudur.
   */
  function riskProba(x) {
    const f = decisionFunction(x)
    return 1 / (1 + Math.exp(svm.probA * f - svm.probB + (svm.priorLogOdds ?? 0)))
  }

  const predict = (x) => (decisionFunction(x) > 0 ? 1 : 0)

  /** Özellik nesnesinden tam değerlendirme: vektör, karar değeri, olasılık ve aralık kontrolü. */
  function evaluate(f) {
    const vector = vectorize(f)
    const oor = outOfRange(vector)
    return { vector, decision: decisionFunction(vector), proba: riskProba(vector), rawProba: predictProba(vector), outOfRange: oor, reliable: oor.length === 0 }
  }

  return { features, vectorize, outOfRange, scale, decisionFunction, predictProba, riskProba, predict, evaluate, info: model }
}
