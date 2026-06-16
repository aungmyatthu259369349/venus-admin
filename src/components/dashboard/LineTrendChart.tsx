import type { TrendPoint } from '../../lib/dashboardAnalytics'

export function LineTrendChart({ data, ordersLabel, revenueLabel }: { data: TrendPoint[]; ordersLabel: string; revenueLabel: string }) {
  const maxOrders = Math.max(...data.map((d) => d.orders), 1)
  const maxRev = Math.max(...data.map((d) => d.revenue), 1)
  const w = 100
  const h = 48

  const orderPoints = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * w
    const y = h - (d.orders / maxOrders) * h
    return `${x},${y}`
  }).join(' ')

  const revPoints = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * w
    const y = h - (d.revenue / maxRev) * h
    return `${x},${y}`
  }).join(' ')

  return (
    <div>
      <div className="mb-3 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500" />{ordersLabel}</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />{revenueLabel}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full" preserveAspectRatio="none">
        <polyline fill="none" stroke="#3b82f6" strokeWidth="1.5" points={orderPoints} vectorEffect="non-scaling-stroke" />
        <polyline fill="none" stroke="#10b981" strokeWidth="1.5" points={revPoints} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-2 flex justify-between text-[10px] text-slate-400">
        {data.map((d) => <span key={d.label}>{d.label}</span>)}
      </div>
    </div>
  )
}
