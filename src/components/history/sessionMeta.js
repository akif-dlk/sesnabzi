import { Activity, ClipboardList, Hand, Mic, Spline } from 'lucide-react'

/**
 * Geçmiş ekranında kullanılan ortak oturum yardımcıları:
 * test türü etiketleri/ikonları, tarih biçimlendirme ve göreli zaman.
 */

/** Test türlerinin görünen adı, ikonu, rozet rengi ve test sayfası yolu. */
export const KIND_META = {
  full: { label: 'Tam tarama', icon: Activity, color: 'brand', to: '/tarama' },
  voice: { label: 'Ses', icon: Mic, color: 'teal', to: '/test/ses' },
  spiral: { label: 'Spiral', icon: Spline, color: 'violet', to: '/test/spiral' },
  tapping: { label: 'Dokunma', icon: Hand, color: 'amber', to: '/test/dokunma' },
  survey: { label: 'Anket', icon: ClipboardList, color: 'slate', to: '/test/anket' },
}

export const kindMeta = (kind) => KIND_META[kind] ?? { label: kind ?? 'Bilinmiyor', icon: Activity, color: 'slate', to: '/testler' }

/** Kısa alt skor etiketleri (çipler için). */
export const PART_SHORT = { voice: 'Ses', survey: 'Anket', spiral: 'Spiral', tapping: 'Dokunma' }

const DAY = 86_400_000

/** Yerel saat dilimine göre YYYY-AA-GG anahtarı üretir (takvim ısı haritası için). */
export function dayKey(date) {
  const d = new Date(date)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** "12 Ara 2026, 14:05" biçiminde tarih-saat. */
export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** "12 Aralık 2026" biçiminde uzun tarih. */
export const formatDateLong = (iso) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Grafik ekseni için kısa tarih: "12 Ara". */
export const formatDateShort = (ts) => new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })

const rtf = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' })

/** Verilen tarihin şimdiye göre göreli ifadesi: "3 gün önce", "dün", "2 ay önce". */
export function relativeTime(iso, now = Date.now()) {
  const diff = new Date(iso).getTime() - now
  const abs = Math.abs(diff)
  if (abs < 60_000) return 'az önce'
  if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), 'minute')
  if (abs < DAY) return rtf.format(Math.round(diff / 3_600_000), 'hour')
  if (abs < 30 * DAY) return rtf.format(Math.round(diff / DAY), 'day')
  if (abs < 365 * DAY) return rtf.format(Math.round(diff / (30 * DAY)), 'month')
  return rtf.format(Math.round(diff / (365 * DAY)), 'year')
}

/** Sayı dizisinin ortalaması; boş dizide `null`. */
export const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null)
