/** Koşullu CSS sınıf adlarını birleştirir: cx('a', koşul && 'b') */
export const cx = (...c) => c.filter(Boolean).join(' ')
