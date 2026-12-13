/**
 * LocalStorage veri katmanı.
 *
 * Tüm kullanıcı verisi (profil, ayarlar, test oturumları) yalnızca tarayıcının
 * LocalStorage alanında tutulur. Sunucu yoktur; veriler cihazdan çıkmaz.
 * Anahtarlar `sesnabzi:` önekiyle ayrılır, şema sürümü ile ileriye dönük uyumluluk sağlanır.
 */

export const STORAGE_KEYS = {
  sessions: 'sesnabzi:sessions',
  profile: 'sesnabzi:profile',
  settings: 'sesnabzi:settings',
  onboarding: 'sesnabzi:onboarded',
}

export const SCHEMA_VERSION = 1

/** JSON okuma; bozuk veya eksik veride varsayılan değeri döndürür. */
export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/** JSON yazma; kota aşımı gibi hatalarda `false` döndürür. */
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (err) {
    console.warn('LocalStorage yazma hatası:', err)
    return false
  }
}

/** Kısa, çakışma olasılığı düşük kimlik üretir. */
export function createId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID().slice(0, 12)
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/** Kullanılan LocalStorage alanını (yaklaşık, KB) hesaplar. */
export function storageUsageKb() {
  let total = 0
  for (const key of Object.values(STORAGE_KEYS)) {
    const v = localStorage.getItem(key)
    if (v) total += (key.length + v.length) * 2
  }
  return total / 1024
}

/** Tüm verileri tek bir yedek nesnesinde toplar. */
export function buildBackup() {
  return {
    app: 'SesNabzı',
    schema: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profile: readJSON(STORAGE_KEYS.profile, null),
    settings: readJSON(STORAGE_KEYS.settings, null),
    sessions: readJSON(STORAGE_KEYS.sessions, []),
  }
}

/**
 * Yedek dosyasını doğrular. Geçersizse açıklayıcı bir hata fırlatır.
 * @returns {{ profile: object|null, settings: object|null, sessions: object[] }}
 */
export function parseBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Dosya geçerli bir JSON değil.')
  }
  if (data?.app !== 'SesNabzı' || !Array.isArray(data.sessions)) {
    throw new Error('Bu dosya bir SesNabzı yedeği değil.')
  }
  if (data.schema > SCHEMA_VERSION) {
    throw new Error('Yedek, uygulamanın daha yeni bir sürümüyle oluşturulmuş.')
  }
  const sessions = data.sessions.filter((s) => s && typeof s.id === 'string' && typeof s.createdAt === 'string')
  return { profile: data.profile ?? null, settings: data.settings ?? null, sessions }
}

/** Tarayıcıda dosya indirme tetikler. */
export function downloadFile(filename, content, type = 'application/json') {
  const blob = new Blob([content], { type: `${type};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Oturumları Excel'de açılabilecek CSV formatına çevirir (Türkçe Excel için `;` ayırıcı). */
export function sessionsToCsv(sessions) {
  const cols = [
    ['Tarih', (s) => new Date(s.createdAt).toLocaleString('tr-TR')],
    ['Tür', (s) => s.kind],
    ['Birleşik skor', (s) => s.combined?.score ?? ''],
    ['Ses riski (%)', (s) => (s.voice ? (s.voice.proba * 100).toFixed(1) : '')],
    ['Fo (Hz)', (s) => s.voice?.features.Fo_Hz.toFixed(2) ?? ''],
    ['Jitter', (s) => s.voice?.features.Jitter.toFixed(6) ?? ''],
    ['Shimmer', (s) => s.voice?.features.Shimmer.toFixed(5) ?? ''],
    ['HNR (dB)', (s) => s.voice?.features.HNR.toFixed(2) ?? ''],
    ['Spiral skoru', (s) => s.spiral?.score ?? ''],
    ['Dokunma skoru', (s) => s.tapping?.score ?? ''],
    ['Anket skoru', (s) => s.survey?.score ?? ''],
    ['Not', (s) => (s.note ?? '').replace(/[\n;]/g, ' ')],
  ]
  const head = cols.map((c) => c[0]).join(';')
  // Sayısal sütunlarda ondalık ayırıcı Türkçe Excel için virgüle çevrilir (tarih ve not sütunları hariç)
  const cell = (s, [name, get]) => {
    const v = String(get(s))
    return name === 'Tarih' || name === 'Not' || name === 'Tür' ? v : v.replace('.', ',')
  }
  const rows = sessions.map((s) => cols.map((c) => cell(s, c)).join(';'))
  return '﻿' + [head, ...rows].join('\n')
}
