import type { PackageSlice } from '../../lib/dashboardAnalytics'
import { formatMoney } from '../../lib/dashboard'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#94a3b8']

export function DonutChart({ slices, total, locale, centerLabel }: { slices: PackageSlice[]; total: number; locale: string; centerLabel: string }) {
  let offset = 0
  const r = 40
  const c = 2 * Math.PI * r

  const segments = slices.map((s, i) => {
    const len = (s.percent / 100) * c
    const seg = { ...s, color: COLORS[i % COLORS.length], dash: `${len} ${c - len}`, offset: -offset }
    offset += len
    return seg
  })

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="12" />
          {segments.map((s) => (
            <circle
              key={s.name}
              cx="50" cy="50" r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="12"
              strokeDasharray={s.dash}
              strokeDashoffset={s.offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-[10px] text-slate-400">{centerLabel}</p>
          <p className="text-sm font-bold text-slate-800">{formatMoney(total, locale)}</p>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2 text-sm">
        {slices.map((s, i) => (
          <li key={s.name} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="truncate text-slate-600">{s.name}</span>
            </span>
            <span className="shrink-0 font-medium text-slate-800">{s.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
