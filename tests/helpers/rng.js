/**
 * Testler için tekrarlanabilir sözde rastgele sayılar (mulberry32).
 * Eski LCG (`seed * 1103515245`) JavaScript'te 2^53'ü aşıp ~10 bin örnekte tekrarlıyordu (tur 4).
 */
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standart normal dağılımlı sayı üreteci (Box–Muller) */
export function gaussian(seed) {
  const rnd = mulberry32(seed)
  return () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd())
}
