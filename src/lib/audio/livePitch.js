/**
 * Canlı göstergeler için hızlı perde (pitch) tahmini.
 * Analiz sonucunu etkilemez; yalnızca kayıt sırasında ekranda gösterilir.
 */
export function quickPitch(buf, sr) {
  const n = buf.length
  let rms = 0
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / n)
  if (rms < 0.01) return { f0: null, rms }
  const minLag = Math.floor(sr / 400)
  const maxLag = Math.min(Math.floor(sr / 60), n - 1)
  let best = 0
  let bestLag = -1
  let e0 = 0
  for (let i = 0; i < n; i++) e0 += buf[i] * buf[i]
  for (let lag = minLag; lag < maxLag; lag++) {
    let s = 0
    for (let i = 0; i + lag < n; i++) s += buf[i] * buf[i + lag]
    const v = s / e0
    if (v > best) {
      best = v
      bestLag = lag
    }
  }
  return { f0: best > 0.3 && bestLag > 0 ? sr / bestLag : null, rms }
}
