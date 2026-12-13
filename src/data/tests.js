import { ClipboardList, Hand, Mic, Spline } from 'lucide-react'

/** Uygulamadaki testlerin ortak tanımları (menü, sihirbaz ve geçmiş ekranlarında kullanılır). */
export const TESTS = [
  {
    key: 'voice',
    route: '/test/ses',
    title: 'Ses Analizi',
    short: 'Ses',
    icon: Mic,
    minutes: 1,
    gradient: 'from-brand-500 to-violet-500',
    desc: '5 saniyelik "Aaaa" kaydından akustik özellikler çıkarılır ve eğitilmiş yapay zeka modeli (SVM) değerlendirir.',
    measures: ['Temel frekans', 'Jitter', 'Shimmer', 'HNR / NHR', '13 MFCC'],
    model: true,
  },
  {
    key: 'spiral',
    route: '/test/spiral',
    title: 'Spiral Çizim',
    short: 'Spiral',
    icon: Spline,
    minutes: 1,
    gradient: 'from-teal-500 to-emerald-500',
    desc: 'Ekrandaki Arşimet spiralini parmağınız veya farenizle çizersiniz; titreme ve çizgi düzensizliği ölçülür.',
    measures: ['Eğriden sapma', 'Titreme indeksi', 'Hız değişkenliği'],
  },
  {
    key: 'tapping',
    route: '/test/dokunma',
    title: 'Parmak Vurma',
    short: 'Dokunma',
    icon: Hand,
    minutes: 0.5,
    gradient: 'from-amber-500 to-orange-500',
    desc: '15 saniye boyunca iki hedefe sırayla olabildiğince hızlı dokunursunuz; hız, ritim ve yavaşlama ölçülür.',
    measures: ['Vuruş sayısı', 'Ritim düzensizliği', 'Yavaşlama oranı'],
  },
  {
    key: 'survey',
    route: '/test/anket',
    title: 'Belirti Anketi',
    short: 'Anket',
    icon: ClipboardList,
    minutes: 2,
    gradient: 'from-rose-500 to-pink-500',
    desc: 'Motor ve motor dışı erken belirtileri soran 13 maddelik kısa bir öz değerlendirme anketi.',
    measures: ['Motor belirtiler', 'Ses ve yüz', 'Uyku, koku, ruh hali'],
  },
]

export const TEST_BY_KEY = Object.fromEntries(TESTS.map((t) => [t.key, t]))

export const KIND_LABELS = {
  full: 'Tam Tarama',
  voice: 'Ses Analizi',
  spiral: 'Spiral Çizim',
  tapping: 'Parmak Vurma',
  survey: 'Belirti Anketi',
}

/** Test girdi yöntemleri (Pointer Events `pointerType` ve klavye). */
export const INPUT_LABEL = { mouse: 'Fare', touch: 'Dokunmatik', pen: 'Kalem', keyboard: 'Klavye' }
