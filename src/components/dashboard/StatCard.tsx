import type { LucideIcon } from 'lucide-react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const ICON_COLORS = [
  'bg-violet-100 text-violet-600 ring-violet-200/60',
  'bg-amber-100 text-amber-600 ring-amber-200/60',
  'bg-blue-100 text-blue-600 ring-blue-200/60',
  'bg-teal-100 text-teal-600 ring-teal-200/60',
  'bg-pink-100 text-pink-600 ring-pink-200/60',
]

export function StatCard({
  title,
  value,
  change,
  trend,
  icon: Icon,
  index = 0,
}: {
  title: string
  value: string | number
  change: number
  trend: 'up' | 'down' | 'flat'
  icon: LucideIcon
  index?: number
}) {
  const { t } = useTranslation()
  const up = trend === 'up'
  const flat = trend === 'flat'

  const changeCls = flat ? 'text-slate-400' : up ? 'text-emerald-600' : 'text-red-500'
  const changeText = flat
    ? `0% ${t('dashboard.vsYesterday')}`
    : `${up ? '+' : '-'}${Math.abs(change)}% ${t('dashboard.vsYesterday')}`

  return (
    <div className="kpi-card flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        <p className={`mt-2 flex items-center gap-1 text-xs font-medium ${changeCls}`}>
          {flat ? <Minus className="h-3.5 w-3.5" /> : up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          {changeText}
        </p>
      </div>
      <div className={`rounded-xl p-3 ring-1 ring-inset ${ICON_COLORS[index % ICON_COLORS.length]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  )
}
