import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Page } from '../../components/layout/Layout'
import { Button, Disclaimer, PageHeader } from '../../components/ui/ui'
import { useToast } from '../../context/ToastContext'
import { TEST_BY_KEY } from '../../data/tests'
import { useSaveSession } from '../../hooks/useSaveSession'

/**
 * Tek bir testi bağımsız olarak çalıştıran sayfa kalıbı.
 * Test bitince sonuç oturum olarak kaydedilir ve sonuç sayfasına gidilir.
 */
export default function StandaloneTest({ testKey, Component }) {
  const meta = TEST_BY_KEY[testKey]
  const save = useSaveSession()
  const navigate = useNavigate()
  const toast = useToast()

  const onComplete = (data) => {
    const id = save({ kind: testKey, [testKey]: data })
    toast(`${meta.title} sonucu kaydedildi.`)
    navigate(`/sonuc/${id}`)
  }

  return (
    <Page>
      <Button to="/testler" variant="ghost" size="sm" icon={ArrowLeft} className="mb-4 -ml-3">
        Tüm testler
      </Button>
      <PageHeader eyebrow={`Tekil test · ~${meta.minutes < 1 ? '30 sn' : `${meta.minutes} dk`}`} icon={meta.icon} title={meta.title}>
        {meta.desc}
      </PageHeader>
      <Component onComplete={onComplete} />
      <Disclaimer compact className="mt-8" />
    </Page>
  )
}
