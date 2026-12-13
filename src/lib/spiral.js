/**
 * Dijital Arşimet spirali çizim testi için saf (DOM'suz) hesaplamalar.
 *
 * Koordinatlar tuval boyutuna göre normalize edilir: (0,0) sol üst, (1,1) sağ alt, merkez (0.5, 0.5).
 * Bu basitleştirilmiş, SEZGİSEL bir dijital sürümdür; klinik olarak doğrulanmamıştır.
 */
import { spiralScore } from './scoring.js'

/** Şablon spiral ayarları: r = b·θ, yaklaşık 3 tur, normalize en büyük yarıçap. */
export const SPIRAL_TEMPLATE = { turns: 3, maxRadius: 0.42, center: [0.5, 0.5] }

const TAU = Math.PI * 2
const round = (v, d) => {
  const p = 10 ** d
  return Math.round(v * p) / p
}

/**
 * Şablon spiralin noktalarını üretir (normalize koordinatlarda).
 * @param {{ turns?: number, maxRadius?: number, center?: [number, number], steps?: number }} [opts]
 * @returns {Array<[number, number]>}
 */
export function spiralTemplatePoints(opts = {}) {
  const { turns = SPIRAL_TEMPLATE.turns, maxRadius = SPIRAL_TEMPLATE.maxRadius, center = SPIRAL_TEMPLATE.center, steps = 360 } = opts
  const thetaMax = turns * TAU
  const b = maxRadius / thetaMax
  const out = []
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * thetaMax
    const r = b * th
    out.push([center[0] + r * Math.cos(th), center[1] + r * Math.sin(th)])
  }
  return out
}

/** Diziyi en fazla `max` öğeye eşit aralıklarla seyreltir (ilk ve son öğe korunur). */
export function thin(arr, max) {
  if (arr.length <= max) return arr.slice()
  const out = []
  const step = (arr.length - 1) / (max - 1)
  for (let i = 0; i < max; i++) out.push(arr[Math.round(i * step)])
  return out
}

/** Merkezlenmiş hareketli ortalama (kenarlarda pencere kırpılır). */
/**
 * Zamana dayalı hareketli ortalama: her nokta, ±halfMs milisaniye içindeki noktaların ortalamasıdır.
 * Nokta sayısına dayalı pencere cihazın örnekleme hızına bağlıdır (60 Hz fare ile 240 Hz kalem farklı
 * sonuç verir); zaman penceresi bu bağımlılığı kaldırır.
 */
export function timeMovingAverage(v, times, halfMs) {
  const out = new Array(v.length)
  let lo = 0
  let hi = 0
  let sum = 0
  for (let i = 0; i < v.length; i++) {
    while (hi < v.length && times[hi] <= times[i] + halfMs) sum += v[hi++]
    while (times[lo] < times[i] - halfMs) sum -= v[lo++]
    out[i] = sum / (hi - lo)
  }
  return out
}

const rms = (v) => (v.length ? Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length) : 0)

/**
 * Noktaların merkez etrafında açısal olarak kaç tur kapsadığını hesaplar (canlı kontrol için).
 * @param {Array<{x:number,y:number}>} points
 * @param {{ center?: [number, number], minRadius?: number }} [opts]
 */
export function spiralTurns(points, opts = {}) {
  const { center = SPIRAL_TEMPLATE.center, minRadius = 0.015 } = opts
  let prev = null
  let cum = 0
  let lo = 0
  let hi = 0
  for (const p of points) {
    const dx = p.x - center[0]
    const dy = p.y - center[1]
    if (Math.hypot(dx, dy) < minRadius) continue
    const a = Math.atan2(dy, dx)
    if (prev != null) {
      let d = a - prev
      if (d > Math.PI) d -= TAU
      else if (d < -Math.PI) d += TAU
      cum += d
      lo = Math.min(lo, cum)
      hi = Math.max(hi, cum)
    }
    prev = a
  }
  return (hi - lo) / TAU
}

/**
 * Spiral çiziminden sapma, titreme ve hız metriklerini hesaplar.
 *
 * - Noktalar merkeze göre kutupsal koordinata çevrilir, açı θ birikimli olarak "açılır" (unwrap).
 * - r = a + b·θ en küçük kareler ile uydurulur; `deviation` = artıkların RMS'i (en büyük yarıçapın %'si).
 * - `tremor` = artığın yüksek frekanslı bileşeninin RMS'i (artık − ~7 noktalık hareketli ortalama), en büyük yarıçapın %'si.
 * - `speedCv` = ardışık noktalar arası hızın değişkenlik katsayısı (std / ortalama).
 *
 * @param {Array<{x:number, y:number, t:number, s?:number}>} points Normalize noktalar; `t` ms, `s` çizgi (stroke) numarası.
 * @param {{ center?: [number, number], minRadius?: number, smoothWindow?: number }} [opts]
 * @returns {{ deviation:number, tremor:number, speedCv:number, duration:number, points:number, lifts:number, turns:number,
 *   fit:{a:number,b:number}, maxRadius:number, residuals:Array<{theta:number,r:number,fit:number}> }}
 */
export function computeSpiralMetrics(points, opts = {}) {
  const { center = SPIRAL_TEMPLATE.center, minRadius = 0.015, smoothMs = 60 } = opts
  const n = points.length
  const strokes = new Set(points.map((p) => p.s ?? 0))
  const base = {
    duration: n > 1 ? round((points[n - 1].t - points[0].t) / 1000, 2) : 0,
    points: n,
    lifts: Math.max(0, strokes.size - 1),
  }

  /* ---------- Hız değişkenliği: aynı çizgi içindeki ardışık noktalar */
  // Çok kısa aralıklar (< 4 ms) bir sonraki noktayla birleştirilir; zaman damgası titreşimi hızı şişirmesin.
  const speeds = []
  let anchor = points[0]
  for (let i = 1; i < n; i++) {
    const p = points[i]
    if ((p.s ?? 0) !== (anchor.s ?? 0)) {
      anchor = p
      continue
    }
    const dt = p.t - anchor.t
    if (dt <= 0 || dt < 4) continue
    speeds.push(Math.hypot(p.x - anchor.x, p.y - anchor.y) / dt)
    anchor = p
  }
  let speedCv = 0
  if (speeds.length > 2) {
    const m = speeds.reduce((s, v) => s + v, 0) / speeds.length
    const sd = Math.sqrt(speeds.reduce((s, v) => s + (v - m) ** 2, 0) / speeds.length)
    speedCv = m > 0 ? sd / m : 0
  }

  /* ---------- Kutupsal dönüşüm ve açı açma */
  const pol = []
  let prev = null
  let cum = 0
  for (const p of points) {
    const dx = p.x - center[0]
    const dy = p.y - center[1]
    const r = Math.hypot(dx, dy)
    if (r < minRadius) continue // merkezde açı kararsız
    const a = Math.atan2(dy, dx)
    if (prev != null) {
      let d = a - prev
      if (d > Math.PI) d -= TAU
      else if (d < -Math.PI) d += TAU
      cum += d
    }
    prev = a
    pol.push({ r, th: cum, t: p.t })
  }

  if (pol.length < 5) {
    return { ...base, deviation: 0, tremor: 0, speedCv: round(speedCv, 3), turns: 0, fit: { a: 0, b: 0 }, maxRadius: 0, residuals: [] }
  }

  // Saat yönü / tersi fark etmesin: toplam dönüş negatifse açıyı ters çevir; θ'yı 0'dan başlat.
  const sign = pol[pol.length - 1].th - pol[0].th < 0 ? -1 : 1
  let thMin = Infinity
  let thMax = -Infinity
  for (const q of pol) {
    q.th *= sign
    thMin = Math.min(thMin, q.th)
    thMax = Math.max(thMax, q.th)
  }
  for (const q of pol) q.th -= thMin

  /* ---------- r = a + b·θ en küçük kareler */
  const m = pol.length
  const mt = pol.reduce((s, q) => s + q.th, 0) / m
  const mr = pol.reduce((s, q) => s + q.r, 0) / m
  let cov = 0
  let vt = 0
  for (const q of pol) {
    cov += (q.th - mt) * (q.r - mr)
    vt += (q.th - mt) ** 2
  }
  const b = vt > 0 ? cov / vt : 0
  const a = mr - b * mt
  const maxR = pol.reduce((s, q) => Math.max(s, q.r), 0)
  const resid = pol.map((q) => q.r - (a + b * q.th))

  const deviation = (rms(resid) / maxR) * 100

  /* ---------- Titreme: artığın yüksek frekanslı bileşeni */
  // ±60 ms'lik (120 ms) ortalamadan sapma ≈ yaklaşık 4 Hz üzerindeki dalgalanmalar; 4–12 Hz el titremesini kapsar
  const ma = timeMovingAverage(resid, pol.map((q) => q.t), smoothMs)
  const tremor = (rms(resid.map((e, i) => e - ma[i])) / maxR) * 100

  const residuals = thin(
    pol.map((q) => ({ theta: round(q.th / TAU, 3), r: round((q.r / maxR) * 100, 2), fit: round(((a + b * q.th) / maxR) * 100, 2) })),
    200,
  )

  return {
    ...base,
    deviation: round(deviation, 2),
    tremor: round(tremor, 3),
    speedCv: round(speedCv, 3),
    turns: round((thMax - thMin) / TAU, 2),
    fit: { a, b },
    maxRadius: maxR,
    residuals,
  }
}

/**
 * Tam değerlendirme: metrikler + skor + sonuç ekranı için seyreltilmiş çizim ve artıklar.
 * @param {Array<{x:number, y:number, t:number, s?:number}>} points
 * @param {object} [opts] `computeSpiralMetrics` ile aynı seçenekler
 * @returns {{ score:number, metrics:{deviation:number,tremor:number,speedCv:number,duration:number,points:number,lifts:number,turns:number},
 *   path:Array<[number,number]>, breaks:number[], residuals:Array<{theta:number,r:number,fit:number}> }}
 */
export function analyzeSpiral(points, opts) {
  const m = computeSpiralMetrics(points, opts)
  const metrics = { deviation: m.deviation, tremor: m.tremor, speedCv: m.speedCv, duration: m.duration, points: m.points, lifts: m.lifts, turns: m.turns }

  // Çizimi en fazla 400 noktaya seyrelt; kalem kaldırma noktalarını `breaks` ile işaretle.
  const idx = thin(
    points.map((_, i) => i),
    400,
  )
  const path = []
  const breaks = []
  let lastStroke = points[0]?.s ?? 0
  for (const i of idx) {
    const p = points[i]
    if ((p.s ?? 0) !== lastStroke && path.length) breaks.push(path.length)
    lastStroke = p.s ?? 0
    path.push([round(p.x, 4), round(p.y, 4)])
  }

  return { score: spiralScore(metrics), metrics, path, breaks, residuals: m.residuals }
}
