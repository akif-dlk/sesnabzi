import { Home } from 'lucide-react'
import { Page } from '../components/layout/Layout'
import { AnimatedWave } from '../components/charts/Waveform'
import { Button } from '../components/ui/ui'

export default function NotFound() {
  return (
    <Page className="flex flex-col items-center text-center">
      <p className="text-gradient text-8xl font-black">404</p>
      <AnimatedWave bars={28} className="my-6 opacity-60" />
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Bu sayfada ses yok</h1>
      <p className="mt-2 text-slate-500">Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.</p>
      <Button to="/" icon={Home} className="mt-8">
        Ana sayfaya dön
      </Button>
    </Page>
  )
}
