/**
 * Sayıyı Türkçe biçimde, sabit ondalık basamakla yazar (ondalık ayırıcı virgül): num(3.14159, 2) → "3,14"
 * @param {number} value
 * @param {number} [digits=1]
 */
export const num = (value, digits = 1) =>
  Number.isFinite(value) ? value.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : '—'
