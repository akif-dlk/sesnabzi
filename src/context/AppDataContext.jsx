import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { STORAGE_KEYS, createId, readJSON, writeJSON } from '../lib/storage'

/**
 * Uygulama genelindeki kalıcı durum: profil, ayarlar ve test oturumları.
 * Her değişiklik anında LocalStorage'a yazılır; başka sekmedeki değişiklikler
 * `storage` olayı ile senkronize edilir.
 */
const AppDataContext = createContext(null)

const DEFAULT_SETTINGS = { theme: null, reduceMotion: false, recordSeconds: 5, showTips: true }
const DEFAULT_PROFILE = { name: '', birthYear: '', sex: '', hand: 'sağ', notes: '' }

function usePersistentState(key, fallback) {
  const [value, setValue] = useState(() => readJSON(key, fallback))
  useEffect(() => {
    writeJSON(key, value)
  }, [key, value])
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === key) setValue(readJSON(key, fallback))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
    // fallback bilerek bağımlılık dışı: yalnızca ilk değer için kullanılır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return [value, setValue]
}

export function AppDataProvider({ children }) {
  const [sessions, setSessions] = usePersistentState(STORAGE_KEYS.sessions, [])
  const [profile, setProfile] = usePersistentState(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  const [settings, setSettings] = usePersistentState(STORAGE_KEYS.settings, DEFAULT_SETTINGS)

  // Tema: kullanıcı seçimi yoksa işletim sistemi tercihini izler
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = settings.theme ? settings.theme === 'dark' : systemDark
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  /** Yeni oturum ekler ve kimliğini döndürür. */
  const addSession = useCallback(
    (data) => {
      const session = { id: createId(), createdAt: new Date().toISOString(), ...data }
      setSessions((prev) => [session, ...prev])
      return session.id
    },
    [setSessions],
  )

  const updateSession = useCallback(
    (id, patch) => setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s))),
    [setSessions],
  )

  const deleteSession = useCallback((id) => setSessions((prev) => prev.filter((s) => s.id !== id)), [setSessions])

  const replaceAll = useCallback(
    ({ sessions: s, profile: p, settings: st }) => {
      setSessions(s ?? [])
      if (p) setProfile({ ...DEFAULT_PROFILE, ...p })
      if (st) setSettings({ ...DEFAULT_SETTINGS, ...st })
    },
    [setSessions, setProfile, setSettings],
  )

  const clearAll = useCallback(() => {
    setSessions([])
    setProfile(DEFAULT_PROFILE)
    setSettings(DEFAULT_SETTINGS)
    localStorage.removeItem(STORAGE_KEYS.onboarding)
  }, [setSessions, setProfile, setSettings])

  const value = useMemo(
    () => ({
      sessions,
      profile: { ...DEFAULT_PROFILE, ...profile },
      settings: { ...DEFAULT_SETTINGS, ...settings },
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

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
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
