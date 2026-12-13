import { AnimatePresence, motion } from 'framer-motion'
import { Activity, BookOpen, BrainCircuit, History, Info, Menu, Moon, Settings, Stethoscope, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAppData } from '../../context/AppDataContext'
import { Button } from '../ui/ui'
import { cx } from '../../lib/cx'
import { STORAGE_ERROR_EVENT } from '../../lib/storage'
import { useToast } from '../../context/ToastContext'
import ErrorBoundary from '../ErrorBoundary'

const YEAR = new Date().getFullYear()

const NAV = [
  { to: '/testler', label: 'Testler', icon: Stethoscope },
  { to: '/gecmis', label: 'Geçmişim', icon: History },
  { to: '/model', label: 'Model ve Veri', icon: BrainCircuit },
  { to: '/rehber', label: 'Rehber', icon: BookOpen },
  { to: '/hakkinda', label: 'Proje', icon: Info },
]

export function Logo({ className }) {
  return (
    <Link to="/" className={cx('group flex items-center gap-2.5', className)} aria-label="SesNabzı ana sayfa">
      <span className="relative grid size-10 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-violet-600 to-teal-500 shadow-lg shadow-brand-600/30">
        <svg viewBox="0 0 64 64" className="size-7" aria-hidden>
          <path d="M6 34h9l4-12 6 24 6-30 6 26 4-8h17" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-500 group-hover:translate-x-0.5" />
        </svg>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
        Ses<span className="text-gradient">Nabzı</span>
      </span>
    </Link>
  )
}

function Navbar() {
  const { isDark, toggleTheme, sessions } = useAppData()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const linkCls = ({ isActive }) =>
    cx(
      'relative flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition',
      isActive ? 'text-brand-700 dark:text-brand-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
    )

  return (
    <header
      className={cx(
        'no-print sticky top-0 z-40 transition-all duration-300',
        scrolled ? 'border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/75' : 'bg-transparent',
      )}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6" aria-label="Ana menü">
        <Logo />
        <div className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={linkCls}>
              {({ isActive }) => (
                <>
                  {n.label}
                  {n.to === '/gecmis' && sessions.length > 0 && (
                    <span className="rounded-full bg-brand-100 px-1.5 text-[10px] font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">{sessions.length}</span>
                  )}
                  {isActive && <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-brand-500 to-teal-500" />}
                </>
              )}
            </NavLink>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={toggleTheme} className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={isDark ? 'd' : 'l'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} className="block">
                {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
              </motion.span>
            </AnimatePresence>
          </button>
          <Link to="/ayarlar" className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Ayarlar ve profil">
            <Settings className="size-5" />
          </Link>
          {/* Button'un temel sınıfındaki inline-flex, "hidden" ile çakışmasın diye sarmalayıcı kullanılır */}
          <span className="hidden sm:block">
            <Button to="/tarama" size="sm" icon={Activity}>
              Taramaya Başla
            </Button>
          </span>
          <button onClick={() => setOpen((o) => !o)} className="rounded-xl p-2.5 text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800" aria-label="Menüyü aç" aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-950/95">
            <div className="flex flex-col gap-1 p-4">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={linkCls} onClick={() => setOpen(false)}>
                  <n.icon className="size-4.5" /> {n.label}
                </NavLink>
              ))}
              <Button to="/tarama" icon={Activity} className="mt-2" onClick={() => setOpen(false)}>
                Taramaya Başla
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

function Footer() {
  return (
    <footer className="no-print mt-24 border-t border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Ses, spiral çizim, parmak vurma ve belirti anketiyle çalışan, yapay zeka destekli Parkinson ön tarama ve takip uygulaması.
            Tüm analizler tarayıcınızda yapılır; verileriniz cihazınızdan çıkmaz.
          </p>
          <p className="mt-4 text-xs font-semibold text-amber-700 dark:text-amber-400">⚠ Tıbbi tanı yerine geçmez. Eğitim amaçlı bir projedir.</p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Testler</h4>
          <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
            <li><Link className="hover:text-brand-600" to="/tarama">Tam Ön Tarama</Link></li>
            <li><Link className="hover:text-brand-600" to="/test/ses">Ses Analizi</Link></li>
            <li><Link className="hover:text-brand-600" to="/test/spiral">Spiral Çizim</Link></li>
            <li><Link className="hover:text-brand-600" to="/test/dokunma">Parmak Vurma</Link></li>
            <li><Link className="hover:text-brand-600" to="/test/anket">Belirti Anketi</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Proje</h4>
          <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
            <li><Link className="hover:text-brand-600" to="/model">Model ve Veri</Link></li>
            <li><Link className="hover:text-brand-600" to="/rehber">Parkinson Rehberi</Link></li>
            <li><Link className="hover:text-brand-600" to="/hakkinda">Proje ve Yapay Zeka Kullanımı</Link></li>
            <li><Link className="hover:text-brand-600" to="/ayarlar">Ayarlar ve Gizlilik</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-800">
        © {YEAR} SesNabzı · React + Vite + Tailwind CSS · Web Geliştirme ve Yapay Zeka Projesi
      </div>
    </footer>
  )
}

/** Rota → sekme başlığı. Ekran okuyucular sayfa değişimini başlıktan da anlar. */
const TITLES = {
  '/': 'Yapay Zeka Destekli Parkinson Ön Tarama',
  '/testler': 'Testler',
  '/tarama': 'Tam Ön Tarama',
  '/test/ses': 'Ses Analizi',
  '/test/spiral': 'Spiral Çizim Testi',
  '/test/dokunma': 'Parmak Vurma Testi',
  '/test/anket': 'Belirti Anketi',
  '/gecmis': 'Geçmişim',
  '/model': 'Model ve Veri',
  '/rehber': 'Parkinson Rehberi',
  '/hakkinda': 'Proje ve Yapay Zeka Kullanımı',
  '/ayarlar': 'Ayarlar',
}
const titleFor = (path) => TITLES[path] ?? (path.startsWith('/sonuc/') ? 'Sonuç Raporu' : 'Sayfa Bulunamadı')

/**
 * Sayfa değişiminde en üste kaydırır, sekme başlığını günceller ve odağı yeni sayfanın başlığına taşır.
 * Tur 5, bulgu 5: rota değişince odak gövdede kalıyordu; ekran okuyucu yeni sayfayı duyurmuyordu.
 * İlk yüklemede odak taşınmaz. Sayfalar tembel yüklendiği için başlık birkaç kare sonra gelebilir.
 */
function RouteEffects() {
  const { pathname } = useLocation()
  // Önceki yol ve bekleyen odak: StrictMode'da effect çalışır-temizlenir-yeniden çalışır; bekleyen bayrak
  // ancak odak gerçekten taşınınca düşer, böylece ilk yüklemede odak taşınmaz ama gezinmede kaybolmaz.
  const prev = useRef(pathname)
  const pending = useRef(false)
  useEffect(() => {
    // Gövdeli yazılır: yeni tarayıcılarda scrollTo bir Promise döndürebilir, React bunu temizleme fonksiyonu sanar
    window.scrollTo({ top: 0 })
    document.title = `${titleFor(pathname)} · SesNabzı`
    if (prev.current !== pathname) {
      prev.current = pathname
      pending.current = true
    }
    if (!pending.current) return
    // setTimeout: requestAnimationFrame arka plandaki sekmede çalışmaz
    let timer = 0
    let tries = 0
    const tryFocus = () => {
      // Çıkış animasyonu sürerken eski sayfanın başlığı da DOM'da: yeni rotanın kabındaki başlık aranır
      const h = document.querySelector(`main [data-route="${CSS.escape(pathname)}"] h1`)
      if (h) {
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1')
        h.focus({ preventScroll: true })
      }
      if (h && document.activeElement === h) pending.current = false
      else if (++tries < 60) timer = setTimeout(tryFocus, 50)
    }
    timer = setTimeout(tryFocus, 0)
    return () => clearTimeout(timer)
  }, [pathname])
  return null
}

/** LocalStorage'a yazılamadığında kullanıcıyı uyarır (sessiz veri kaybını önler). */
function StorageErrorToast() {
  const toast = useToast()
  useEffect(() => {
    let last = 0
    const onError = () => {
      // Aynı anda birden fazla anahtar başarısız olabilir: uyarıyı tek sefer göster
      if (Date.now() - last < 3000) return
      last = Date.now()
      toast('Veriler kaydedilemedi: tarayıcı depolama alanı dolu ya da kapalı (gizli mod). Ayarlar sayfasından yedek alıp eski kayıtları silebilirsiniz.', 'error')
    }
    window.addEventListener(STORAGE_ERROR_EVENT, onError)
    return () => window.removeEventListener(STORAGE_ERROR_EVENT, onError)
  }, [toast])
  return null
}

export default function Layout() {
  const location = useLocation()
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="bg-mesh pointer-events-none fixed inset-0 -z-10" aria-hidden />
      <a href="#icerik" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        İçeriğe geç
      </a>
      <RouteEffects />
      <StorageErrorToast />
      <Navbar />
      <main id="icerik" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname} data-route={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            <ErrorBoundary resetKey={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  )
}

/** Sayfa içerik kabı */
export function Page({ children, className, wide }) {
  return <div className={cx('mx-auto px-4 py-10 sm:px-6 sm:py-14', wide ? 'max-w-7xl' : 'max-w-6xl', className)}>{children}</div>
}
