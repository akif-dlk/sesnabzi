/** Recharts grafikleri için ortak renk ve stil ayarları (açık / koyu tema uyumlu). */
export const COLORS = {
  brand: '#6366f1',
  violet: '#a855f7',
  teal: '#14b8a6',
  healthy: '#10b981',
  parkinson: '#f43f5e',
  amber: '#f59e0b',
  you: '#6366f1',
}

export const axisProps = {
  tick: { fontSize: 11, fill: 'currentColor' },
  tickLine: false,
  axisLine: false,
  className: 'text-slate-500 dark:text-slate-400',
}

export const gridProps = { strokeDasharray: '3 3', className: 'stroke-slate-200 dark:stroke-slate-800' }

export const tooltipProps = {
  contentStyle: {
    borderRadius: 14,
    border: '1px solid rgb(148 163 184 / 0.3)',
    background: 'rgb(15 23 42 / 0.92)',
    color: '#f8fafc',
    fontSize: 12,
    boxShadow: '0 10px 30px rgb(0 0 0 / 0.2)',
  },
  itemStyle: { color: '#f8fafc' },
  labelStyle: { color: '#cbd5e1', fontWeight: 600 },
  cursor: { fill: 'rgb(99 102 241 / 0.08)' },
}

export const fmt = (v, d = 2) => (typeof v === 'number' ? v.toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : v)
