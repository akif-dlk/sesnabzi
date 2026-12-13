import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'

/** Ekranın sağ altında kısa süreli bildirimler gösterir. */
const ToastContext = createContext(() => {})

const ICONS = {
  success: [CheckCircle2, 'text-emerald-500'],
  error: [XCircle, 'text-rose-500'],
  info: [Info, 'text-brand-500'],
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])
  const api = useMemo(() => toast, [toast])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="no-print pointer-events-none fixed right-4 bottom-4 z-[60] flex w-80 flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => {
            const [Icon, color] = ICONS[t.type] ?? ICONS.info
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, x: 40, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                className="card pointer-events-auto flex items-start gap-3 bg-white p-4 text-sm font-medium shadow-xl dark:bg-slate-900"
              >
                <Icon className={`size-5 shrink-0 ${color}`} aria-hidden />
                <span>{t.message}</span>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)
