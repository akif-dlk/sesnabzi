import { Loader2 } from 'lucide-react'
import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/layout/Layout'
import { AppDataProvider } from './context/AppDataContext'
import { ToastProvider } from './context/ToastContext'

// Sayfalar ihtiyaç anında yüklenir (code splitting): ilk açılış daha hızlı olur
const Home = lazy(() => import('./pages/Home'))
const TestsHub = lazy(() => import('./pages/TestsHub'))
const Screening = lazy(() => import('./pages/Screening'))
const VoiceTestPage = lazy(() => import('./pages/tests/VoiceTestPage'))
const SpiralTestPage = lazy(() => import('./pages/tests/SpiralTestPage'))
const TappingTestPage = lazy(() => import('./pages/tests/TappingTestPage'))
const SurveyTestPage = lazy(() => import('./pages/tests/SurveyTestPage'))
const Result = lazy(() => import('./pages/Result'))
const History = lazy(() => import('./pages/History'))
const ModelPage = lazy(() => import('./pages/ModelPage'))
const Guide = lazy(() => import('./pages/Guide'))
const About = lazy(() => import('./pages/About'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status">
      <Loader2 className="size-8 animate-spin text-brand-500" aria-label="Yükleniyor" />
    </div>
  )
}

export default function App() {
  return (
    // Dış sınır: sağlayıcıların kendisi hata verirse; sayfa hataları Layout içindeki sınırda yakalanır
    <ErrorBoundary>
    <AppDataProvider>
      <ToastProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="testler" element={<TestsHub />} />
                <Route path="tarama" element={<Screening />} />
                <Route path="test/ses" element={<VoiceTestPage />} />
                <Route path="test/spiral" element={<SpiralTestPage />} />
                <Route path="test/dokunma" element={<TappingTestPage />} />
                <Route path="test/anket" element={<SurveyTestPage />} />
                <Route path="sonuc/:id" element={<Result />} />
                <Route path="gecmis" element={<History />} />
                <Route path="model" element={<ModelPage />} />
                <Route path="rehber" element={<Guide />} />
                <Route path="hakkinda" element={<About />} />
                <Route path="ayarlar" element={<SettingsPage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </AppDataProvider>
    </ErrorBoundary>
  )
}
