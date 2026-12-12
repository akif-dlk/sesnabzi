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
export function createPredictor(model) {
  const { scaler, svm } = model

  /** Ham 19 özellikli vektörü StandardScaler ile ölçekler. */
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

  /** Platt ölçeklemesiyle Parkinson sınıfı olasılığı (0..1). */
  function predictProba(x) {
    const f = decisionFunction(x)
    // libsvm ilk sınıfın olasılığını 1/(1+exp(A·d+B)) ile verir (d = −f); Parkinson = 1 − bu değer
    return 1 / (1 + Math.exp(svm.probA * f - svm.probB))
  }

  const predict = (x) => (decisionFunction(x) > 0 ? 1 : 0)

  return { scale, decisionFunction, predictProba, predict, info: model }
}
