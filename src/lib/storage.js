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

function validVoice(v) {
  return isObj(v) && isNum(v.proba) && isObj(v.features) && VOICE_KEYS.every((k) => isNum(v.features[k])) && Array.isArray(v.features.MFCC)
}
const validScored = (p) => isObj(p) && isNum(p.score) && (p.metrics === undefined || isObj(p.metrics))
const validSurvey = (p) => isObj(p) && isNum(p.score) && isObj(p.answers)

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
  if (!out.voice && !out.spiral && !out.tapping && !out.survey) return null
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
