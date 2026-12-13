import { MotionConfig } from 'framer-motion'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  createId,
  readJSON,
  sanitizeProfile,
  sanitizeSession,
  sanitizeSessions,
  sanitizeSettings,
  writeJSON,
} from '../lib/storage'

/**
 * Uygulama genelindeki kalıcı durum: profil, ayarlar ve test oturumları.
 * Her değişiklik anında LocalStorage'a yazılır; başka sekmedeki değişiklikler
 * `storage` olayı ile senkronize edilir.
 */
const AppDataContext = createContext(null)

/**
 * LocalStorage ile eşlenmiş durum. Okunan değer her zaman `sanitize` fonksiyonundan geçer:
 * elle bozulmuş ya da eski sürümden kalma veri uygulamayı çökertmez.
 */
function usePersistentState(key, sanitize) {
  const sanitizeRef = useRef(sanitize)
  const [value, setValue] = useState(() => sanitize(readJSON(key, null)))
  useEffect(() => {
    writeJSON(key, value)
  }, [key, value])
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === key) setValue(sanitizeRef.current(readJSON(key, null)))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])
  return [value, setValue]
}

export function AppDataProvider({ children }) {
  const [sessions, setSessions] = usePersistentState(STORAGE_KEYS.sessions, sanitizeSessions)
  const [profile, setProfile] = usePersistentState(STORAGE_KEYS.profile, sanitizeProfile)
  const [settings, setSettings] = usePersistentState(STORAGE_KEYS.settings, sanitizeSettings)

  // Tema: kullanıcı seçimi yoksa işletim sistemi tercihini izler
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = settings.theme ? settings.theme === 'dark' : systemDark
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  /** Yeni oturum ekler ve kimliğini döndürür. */
  const addSession = useCallback(
    (data) => {
      const session = sanitizeSession({ id: createId(), createdAt: new Date().toISOString(), ...data })
      if (!session) throw new Error('Kaydedilecek geçerli bir test sonucu yok.')
      setSessions((prev) => [session, ...prev])
      return session.id
    },
    [setSessions],
  )

  const updateSession = useCallback(
    (id, patch) => setSessions((prev) => prev.map((s) => (s.id === id ? (sanitizeSession({ ...s, ...patch }) ?? s) : s))),
    [setSessions],
  )

  const deleteSession = useCallback((id) => setSessions((prev) => prev.filter((s) => s.id !== id)), [setSessions])

  const replaceAll = useCallback(
    ({ sessions: s, profile: p, settings: st }) => {
      setSessions(sanitizeSessions(s))
      if (p) setProfile(sanitizeProfile(p))
      if (st) setSettings(sanitizeSettings(st))
    },
    [setSessions, setProfile, setSettings],
  )

  const clearAll = useCallback(() => {
    setSessions([])
    setProfile(DEFAULT_PROFILE)
    setSettings(DEFAULT_SETTINGS)
  }, [setSessions, setProfile, setSettings])

  const value = useMemo(
    () => ({
      sessions,
      profile,
      settings,
      isDark,
      setProfile,
      setSettings,
      addSession,
      updateSession,
      deleteSession,
      replaceAll,
      clearAll,
      toggleTheme: () => setSettings((s) => ({ ...s, theme: isDark ? 'light' : 'dark' })),
    }),
    [sessions, profile, settings, isDark, setProfile, setSettings, addSession, updateSession, deleteSession, replaceAll, clearAll],
  )

  // Hareket azaltma: ayar açıksa her zaman, değilse işletim sistemi tercihine göre (Framer Motion animasyonları)
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion)
  }, [settings.reduceMotion])

  return (
    <AppDataContext.Provider value={value}>
      <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
    </AppDataContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData, AppDataProvider içinde kullanılmalıdır.')
  return ctx
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return matches
}
