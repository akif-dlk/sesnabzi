/**
 * LocalStorage veri katmanı.
 *
 * Tüm kullanıcı verisi (profil, ayarlar, test oturumları) yalnızca tarayıcının
 * LocalStorage alanında tutulur. Sunucu yoktur; veriler cihazdan çıkmaz.
 * Anahtarlar `sesnabzi:` önekiyle ayrılır, şema sürümü ile ileriye dönük uyumluluk sağlanır.
 */

import { combineScores, sessionParts } from './scoring.js'

export const STORAGE_KEYS = {
  sessions: 'sesnabzi:sessions',
  profile: 'sesnabzi:profile',
  settings: 'sesnabzi:settings',
}

export const SCHEMA_VERSION = 1

/** LocalStorage'a yazılamadığında (kota dolu, gizli mod vb.) pencereye gönderilen olay. */
export const STORAGE_ERROR_EVENT = 'sesnabzi:storage-error'

export const DEFAULT_SETTINGS = { theme: null, reduceMotion: false, recordSeconds: 5 }
export const DEFAULT_PROFILE = { name: '', birthYear: '', hand: 'sağ', notes: '' }

/* ------------------------------------------------------------------ Şema doğrulama */
// LocalStorage elle değiştirilebilir, yedek dosyası bozuk olabilir: okunan her veri bu
// fonksiyonlardan geçer. Geçersiz parçalar atılır; uygulama hiçbir zaman bozuk veriyle çökmez.

const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v)
const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const KINDS = ['full', 'voice', 'spiral', 'tapping', 'survey']
const VOICE_KEYS = ['Fo_Hz', 'Jitter', 'Shimmer', 'HNR', 'NHR']

/** Varsayılan nesnedeki anahtarları, türü uyuşan değerlerle doldurur; gerisini atar. */
export function sanitizeShape(value, defaults) {
  if (!isObj(value)) return { ...defaults }
  const out = { ...defaults }
  for (const [k, d] of Object.entries(defaults)) {
    const v = value[k]
    if (v === undefined) continue
    if (d === null ? v === null || typeof v === 'string' : typeof v === typeof d) out[k] = v
  }
  return out
}

export const sanitizeSettings = (v) => {
  const s = sanitizeShape(v, DEFAULT_SETTINGS)
  if (![null, 'light', 'dark'].includes(s.theme)) s.theme = null
  if (![3, 5, 7, 10].includes(s.recordSeconds)) s.recordSeconds = DEFAULT_SETTINGS.recordSeconds
  return s
}
export const sanitizeProfile = (v) => {
  const p = sanitizeShape(v, DEFAULT_PROFILE)
  // Doğum yılı formdan sayı olarak kaydedilir
  if (isObj(v) && isNum(v.birthYear)) p.birthYear = v.birthYear
  return p
}

const inRange = (v, lo, hi) => isNum(v) && v >= lo && v <= hi
const optional = (v, check) => v === undefined || check(v)

/** Ses ölçümünün güvenilir sayılmama nedenleri (aralık dışı özellik için neden yazılmaz) */
export const UNRELIABLE_REASONS = ['noise', 'clipping', 'short']

function validVoice(v) {
  return (
    isObj(v) &&
    inRange(v.proba, 0, 1) &&
    isObj(v.features) &&
    VOICE_KEYS.every((k) => isNum(v.features[k])) &&
    // İç içe alanlar da doğrulanır: sonuç sayfası MFCC'yi veri setindeki 13 katsayıyla eşler, outOfRange ve
    // contour öğelerini doğrudan okur (değerlendirme turu 3, bulgu 9)
    Array.isArray(v.features.MFCC) &&
    v.features.MFCC.length === 13 &&
    v.features.MFCC.every(isNum) &&
    optional(v.reliable, (x) => typeof x === 'boolean') &&
    optional(v.outOfRange, (a) => Array.isArray(a) && a.every((o) => isObj(o) && typeof o.feature === 'string')) &&
    optional(v.contour, (a) => Array.isArray(a) && a.every((c) => isObj(c) && isNum(c.t) && isNum(c.f0) && isNum(c.rms))) &&
    optional(v.modelVersion, (x) => typeof x === 'string') &&
    optional(v.featureVersion, (x) => typeof x === 'string') &&
    optional(v.octaveJumpRatio, (x) => inRange(x, 0, 1)) &&
    optional(v.unreliableReason, (x) => UNRELIABLE_REASONS.includes(x))
  )
}
const validScored = (p) => isObj(p) && inRange(p.score, 0, 100) && optional(p.metrics, isObj)
const validSurvey = (p) => isObj(p) && inRange(p.score, 0, 100) && isObj(p.answers)
const PARTS = ['voice', 'spiral', 'tapping', 'survey']

/**
 * Tek bir oturumu doğrular. Geçersiz test parçaları atılır, hiç geçerli parça kalmazsa `null` döner.
 * Birleşik skor saklanan değere güvenilmeden alt skorlardan yeniden hesaplanır.
 */
export function sanitizeSession(s) {
  if (!isObj(s) || typeof s.id !== 'string' || typeof s.createdAt !== 'string' || Number.isNaN(Date.parse(s.createdAt))) return null
  const out = { ...s, kind: KINDS.includes(s.kind) ? s.kind : 'full' }
  if (!validVoice(out.voice)) delete out.voice
  if (!validScored(out.spiral)) delete out.spiral
  if (!validScored(out.tapping)) delete out.tapping
  if (!validSurvey(out.survey)) delete out.survey
  const present = PARTS.filter((k) => out[k])
  if (!present.length) return null
  // Tür, içerikle tutarlı olmalı: tek testlik bir türde o test yoksa tür içerikten türetilir
  if (out.kind !== 'full' && !out[out.kind]) out.kind = present.length === 1 ? present[0] : 'full'
  if (typeof out.note !== 'string') delete out.note
  out.combined = combineScores(sessionParts(out))
  return out
}

/** Oturum listesini doğrular ve yeniden eskiye sıralar. */
export function sanitizeSessions(list) {
  if (!Array.isArray(list)) return []
  return list
    .map(sanitizeSession)
    .filter(Boolean)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** JSON okuma; bozuk veya eksik veride varsayılan değeri döndürür. */
export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/** JSON yazma; kota aşımı gibi hatalarda `false` döndürür ve STORAGE_ERROR_EVENT olayını yayar. */
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (err) {
    console.warn('LocalStorage yazma hatası:', err)
    globalThis.dispatchEvent?.(new CustomEvent(STORAGE_ERROR_EVENT, { detail: { key } }))
    return false
  }
}

/** Kısa, çakışma olasılığı düşük kimlik üretir. */
export function createId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID().slice(0, 12)
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/**
 * Verilen verinin LocalStorage'da kaplayacağı alan (yaklaşık, KB). Tarayıcılar dizeleri UTF-16
 * sakladığından karakter başına 2 bayt sayılır.
 */
export function estimateUsageKb(data) {
  let total = 0
  for (const [name, key] of Object.entries(STORAGE_KEYS)) {
    if (data[name] !== undefined) total += (key.length + JSON.stringify(data[name]).length) * 2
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
  const sessions = sanitizeSessions(data.sessions)
  if (data.sessions.length && !sessions.length) throw new Error('Yedekte geçerli bir test kaydı bulunamadı.')
  return {
    profile: isObj(data.profile) ? sanitizeProfile(data.profile) : null,
    settings: isObj(data.settings) ? sanitizeSettings(data.settings) : null,
    sessions,
    skipped: data.sessions.length - sessions.length,
  }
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

/**
 * Metin hücresini CSV için güvenli hâle getirir (RFC 4180 + formül enjeksiyonu önlemi):
 * `= + - @` veya sekme/satır başıyla başlayan değerlerin önüne `'` eklenir (Excel bunları formül sanmasın),
 * ayırıcı, tırnak veya satır sonu içeren değer çift tırnağa alınır ve içteki tırnaklar ikilenir.
 */
export function csvText(value) {
  let v = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`
  return /[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

/** Sayıyı Türkçe Excel için virgüllü ondalıkla yazar; değer yoksa boş hücre. */
const csvNum = (v, digits) => (Number.isFinite(v) ? v.toFixed(digits).replace('.', ',') : '')

/** Oturumları Excel'de açılabilecek CSV formatına çevirir (Türkçe Excel için `;` ayırıcı, UTF-8 BOM). */
export function sessionsToCsv(sessions) {
  const cols = [
    ['Tarih', (s) => csvText(new Date(s.createdAt).toLocaleString('tr-TR'))],
    ['Tür', (s) => csvText(s.kind)],
    ['Birleşik skor', (s) => csvNum(s.combined?.score, 0)],
    ['Ses skoru (%)', (s) => (s.voice && s.voice.reliable !== false ? csvNum(s.voice.proba * 100, 1) : '')],
    ['Ses ölçümü güvenilir', (s) => (s.voice ? (s.voice.reliable === false ? 'hayır' : 'evet') : '')],
    ['Fo (Hz)', (s) => csvNum(s.voice?.features.Fo_Hz, 2)],
    ['Jitter', (s) => csvNum(s.voice?.features.Jitter, 6)],
    ['Shimmer', (s) => csvNum(s.voice?.features.Shimmer, 5)],
    ['HNR (dB)', (s) => csvNum(s.voice?.features.HNR, 2)],
    ['Spiral skoru', (s) => csvNum(s.spiral?.score, 0)],
    ['Dokunma skoru', (s) => csvNum(s.tapping?.score, 0)],
    ['Anket skoru', (s) => csvNum(s.survey?.score, 0)],
    ['Not', (s) => csvText(s.note ?? '')],
  ]
  const head = cols.map((c) => csvText(c[0])).join(';')
  const rows = sessions.map((s) => cols.map(([, get]) => get(s)).join(';'))
  return '\ufeff' + [head, ...rows].join('\r\n')
}
