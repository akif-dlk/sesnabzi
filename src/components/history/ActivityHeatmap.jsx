import { useMemo, useState } from 'react'
import { cx } from '../../lib/cx'
import { dayKey } from './sessionMeta'

const WEEKS = 26
const DAY_LABELS = ['Pzt', '', 'Çar', '', 'Cum', '', '']
const LEVEL_CLS = [
  'bg-slate-100 dark:bg-slate-800',
  'bg-brand-200 dark:bg-brand-900',
  'bg-brand-400 dark:bg-brand-700',
  'bg-brand-600 dark:bg-brand-500',
]
const levelFor = (n) => (n <= 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : 3)

/**
 * GitHub tarzı etkinlik takvimi: son 26 haftada test yapılan günleri gösterir.
 * Sütunlar haftaları (Pazartesi başlangıçlı), satırlar haftanın günlerini temsil eder.
 * Her hücrenin `title` özelliği tarih ve test sayısını ipucu olarak verir.
 */
export default function ActivityHeatmap({ sessions }) {
  // Bugünün tarihi bileşen kurulurken bir kez alınır (render sırasında saf kalmak için)
  const [todayMs] = useState(() => new Date().setHours(0, 0, 0, 0))
  const { weeks, months, activeDays, total } = useMemo(() => {
    const counts = new Map()
    for (const s of sessions) {
      const k = dayKey(s.createdAt)
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    const today = new Date(todayMs)
    // Bu haftanın Pazartesi gününden 25 hafta geriye git
    const start = new Date(today)
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7)

    const weeks = []
    const months = []
    let activeDays = 0
    let total = 0
    for (let w = 0; w < WEEKS; w++) {
      const days = []
      for (let d = 0; d < 7; d++) {
        const date = new Date(start)
        date.setDate(start.getDate() + w * 7 + d)
        const future = date > today
        const n = future ? 0 : (counts.get(dayKey(date)) ?? 0)
        if (n) {
          activeDays++
          total += n
        }
        days.push({ date, n, future })
      }
      // Ay etiketi: ayın 1'i bu haftaya denk geliyorsa; ilk sütunda ise ay yeterince erken başlıyorsa
      const monthStart = days.find((x) => x.date.getDate() === 1)
      const labelDate = monthStart?.date ?? (w === 0 && days[0].date.getDate() <= 14 ? days[0].date : null)
      months.push(labelDate ? labelDate.toLocaleDateString('tr-TR', { month: 'short' }) : '')
      weeks.push(days)
    }
    return { weeks, months, activeDays, total }
  }, [sessions, todayMs])

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex min-w-full flex-col gap-1">
          {/* Ay etiketleri */}
          <div className="ml-[35px] flex gap-[3px] text-[10px] font-semibold text-slate-400">
            {months.map((m, i) => (
              <span key={i} className="w-3.5 shrink-0 overflow-visible whitespace-nowrap">
                {m}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="mr-1 flex w-7 flex-col gap-[3px] text-[10px] font-medium text-slate-400">
              {DAY_LABELS.map((d, i) => (
                <span key={i} className="h-3.5 leading-3.5">
                  {d}
                </span>
              ))}
            </div>
            {weeks.map((days, w) => (
              <div key={w} className="flex flex-col gap-[3px]">
                {days.map(({ date, n, future }) => (
                  <span
                    key={date.toISOString()}
                    title={future ? undefined : `${date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}: ${n ? `${n} test` : 'test yok'}`}
                    aria-label={future ? undefined : `${date.toLocaleDateString('tr-TR')}: ${n} test`}
                    className={cx('size-3.5 rounded-[4px] transition hover:ring-2 hover:ring-brand-400/60', future ? 'opacity-0' : LEVEL_CLS[levelFor(n)])}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <p>
          Son 26 haftada <strong className="text-slate-700 dark:text-slate-200">{activeDays}</strong> aktif gün,{' '}
          <strong className="text-slate-700 dark:text-slate-200">{total}</strong> test
        </p>
        <div className="flex items-center gap-1" aria-hidden>
          <span className="mr-1">Az</span>
          {LEVEL_CLS.map((c) => (
            <span key={c} className={cx('size-3 rounded-[3px]', c)} />
          ))}
          <span className="ml-1">Çok</span>
        </div>
      </div>
    </div>
  )
}
