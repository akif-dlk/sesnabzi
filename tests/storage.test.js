import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, csvText, parseBackup, sanitizeProfile, sanitizeSession, sanitizeSessions, sanitizeSettings, sessionsToCsv } from '../src/lib/storage.js'

const voice = {
  proba: 0.3,
  decision: -0.5,
  features: { Fo_Hz: 180, Jitter: 0.001, Shimmer: 0.05, HNR: 20, NHR: 0.03, meanIntensity: 75, MFCC: Array(13).fill(0) },
}
const session = (over = {}) => ({ id: 'a1', createdAt: '2026-12-01T10:00:00.000Z', kind: 'voice', voice, ...over })

describe('ayar ve profil doğrulama', () => {
  it('null, dizi veya yanlış türde değerlerde varsayılana döner', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(sanitizeSettings([1, 2])).toEqual(DEFAULT_SETTINGS)
    expect(sanitizeSettings({ theme: 'mor', recordSeconds: 999, reduceMotion: 'evet' })).toEqual(DEFAULT_SETTINGS)
  })

  it('geçerli değerleri korur, bilinmeyen anahtarları atar', () => {
    expect(sanitizeSettings({ theme: 'dark', recordSeconds: 7, reduceMotion: true, hack: 1 })).toEqual({ theme: 'dark', recordSeconds: 7, reduceMotion: true })
    expect(sanitizeProfile({ name: 'Ada', birthYear: 1960, sex: 'x' })).toMatchObject({ name: 'Ada', birthYear: 1960 })
    expect(sanitizeProfile({ name: 'Ada', sex: 'x' })).not.toHaveProperty('sex')
  })
})

describe('oturum doğrulama', () => {
  it('kimliği veya tarihi bozuk oturumu atar', () => {
    expect(sanitizeSession(session({ id: 5 }))).toBeNull()
    expect(sanitizeSession(session({ createdAt: 'dün' }))).toBeNull()
    expect(sanitizeSession('metin')).toBeNull()
  })

  it('bozuk test parçasını atar; hiç parça kalmazsa oturumu atar', () => {
    expect(sanitizeSession(session({ voice: { proba: 'yüksek' } }))).toBeNull()
    const s = sanitizeSession(session({ kind: 'full', survey: { score: 20, answers: {} }, spiral: { score: 'x' } }))
    expect(s.survey.score).toBe(20)
    expect(s).not.toHaveProperty('spiral')
  })

  it('aralık dışı skor ve olasılıkları reddeder', () => {
    expect(sanitizeSession(session({ voice: { ...voice, proba: 50 } }))).toBeNull()
    expect(sanitizeSession(session({ kind: 'tapping', voice: undefined, tapping: { score: 1e9 } }))).toBeNull()
    expect(sanitizeSession(session({ kind: 'spiral', voice: undefined, spiral: { score: -1 } }))).toBeNull()
  })

  it('reliable alanı boolean değilse (ör. "false" dizesi) ses parçasını atar', () => {
    expect(sanitizeSession(session({ voice: { ...voice, reliable: 'false' } }))).toBeNull()
    expect(sanitizeSession(session({ voice: { ...voice, contour: 'x' } }))).toBeNull()
  })

  it('iç içe alanları doğrular: MFCC uzunluğu, outOfRange ve contour öğeleri (tur 3 bulgu 9)', () => {
    const mfcc = (n) => ({ ...voice, features: { ...voice.features, MFCC: Array(n).fill(0.1) } })
    expect(sanitizeSession(session({ voice: mfcc(14) }))).toBeNull()
    expect(sanitizeSession(session({ voice: { ...voice, outOfRange: 'x' } }))).toBeNull()
    expect(sanitizeSession(session({ voice: { ...voice, outOfRange: [{ feature: 3 }] } }))).toBeNull()
    expect(sanitizeSession(session({ voice: { ...voice, contour: [{ t: 0, f0: 'a', rms: 0 }] } }))).toBeNull()
    expect(sanitizeSession(session({ voice: { ...voice, outOfRange: [{ feature: 'NHR' }], contour: [{ t: 0, f0: 120, rms: 0.1 }] } }))).not.toBeNull()
  })

  it('türü içerikle tutarlı hâle getirir', () => {
    const s = sanitizeSession(session({ kind: 'voice', voice: undefined, survey: { score: 10, answers: {} } }))
    expect(s.kind).toBe('survey')
    const t = sanitizeSession(session({ kind: 'spiral', survey: { score: 10, answers: {} } }))
    expect(t.kind).toBe('full')
  })

  it('birleşik skoru saklanan değere güvenmeden yeniden hesaplar', () => {
    const s = sanitizeSession(session({ combined: { score: 99 } }))
    expect(s.combined.score).toBe(30)
  })

  it('dizi olmayan listeyi boş diziye çevirir ve yeniden eskiye sıralar', () => {
    expect(sanitizeSessions({ a: 1 })).toEqual([])
    const list = sanitizeSessions([session({ id: 'eski', createdAt: '2026-01-01T00:00:00Z' }), session({ id: 'yeni', createdAt: '2026-06-01T00:00:00Z' }), null])
    expect(list.map((s) => s.id)).toEqual(['yeni', 'eski'])
  })
})

describe('yedek dosyası', () => {
  it('JSON olmayan veya başka uygulamaya ait dosyayı reddeder', () => {
    expect(() => parseBackup('{bozuk')).toThrow(/JSON/)
    expect(() => parseBackup(JSON.stringify({ app: 'Başka', sessions: [] }))).toThrow(/SesNabzı/)
  })

  it('geçersiz kayıtları atlar ve sayısını bildirir', () => {
    const r = parseBackup(JSON.stringify({ app: 'SesNabzı', schema: 1, sessions: [session(), { id: 'x' }], settings: { theme: 'dark' } }))
    expect(r.sessions).toHaveLength(1)
    expect(r.skipped).toBe(1)
    expect(r.settings.theme).toBe('dark')
  })

  it('hiç geçerli kayıt yoksa hata verir', () => {
    expect(() => parseBackup(JSON.stringify({ app: 'SesNabzı', schema: 1, sessions: [{ id: 1 }] }))).toThrow(/geçerli/)
  })
})

describe('CSV dışa aktarma', () => {
  it('formül olarak yorumlanabilecek hücreleri etkisizleştirir', () => {
    expect(csvText('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(csvText('+90 555')).toBe("'+90 555")
    expect(csvText('@SUM(A1)')).toBe("'@SUM(A1)")
  })

  it('ayırıcı, tırnak ve satır sonu içeren hücreleri tırnaklar', () => {
    expect(csvText('a;b')).toBe('"a;b"')
    expect(csvText('satır\nsatır')).toBe('"satır\nsatır"')
    expect(csvText('düz metin')).toBe('düz metin')
  })

  it('başlık + satır üretir, sayılarda virgül kullanır', () => {
    const csv = sessionsToCsv([sanitizeSession(session({ note: 'not; =1' }))])
    const [head, row] = csv.replace('﻿', '').split('\r\n')
    expect(head.split(';')).toContain('Ses skoru (%)')
    expect(row).toContain('30,0')
    expect(row).toContain(`"not; =1"`)
  })
})
