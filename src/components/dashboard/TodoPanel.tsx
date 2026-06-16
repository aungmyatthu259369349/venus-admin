import { Link } from 'react-router-dom'
import type { TodoItem } from '../../lib/dashboardAnalytics'

export function TodoPanel({
  items,
  title,
  labels,
}: {
  items: TodoItem[]
  title: string
  labels: Record<string, string>
}) {
  return (
    <div className="card-elevated p-5">
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item.key}>
            <Link to={item.to} className="flex items-center justify-between rounded-xl px-2 py-2 transition hover:bg-slate-50">
              <span className="flex items-center gap-2.5 text-sm text-slate-600">
                <span className={`h-2 w-2 rounded-full ${item.color}`} />
                {labels[item.key]}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-sm font-semibold text-slate-800">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
