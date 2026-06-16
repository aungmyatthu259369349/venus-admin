import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { getRoleName, getOrderStatusLabel } from '../../i18n/helpers'
import { fetchRecentOrders, fetchStaffPerformance, formatMoney } from '../../lib/dashboard'
import { formatLoadError } from '../../lib/network'
import {
  fetchKpiCards, fetchOrderTrend, fetchPackageMix, fetchTodoItems, fetchTodayShootTimeline,
  type TodoItem,
} from '../../lib/dashboardAnalytics'
import { StatCard } from '../../components/dashboard/StatCard'
import { LineTrendChart } from '../../components/dashboard/LineTrendChart'
import { DonutChart } from '../../components/dashboard/DonutChart'
import { TodoPanel } from '../../components/dashboard/TodoPanel'
import { PageShell, AlertBanner, StatusPill } from '../../components/ui/PageUI'
import type { Order, StaffPerformance } from '../../types/business'
import { ShoppingBag, Wallet, Camera, Image, Truck, ChevronRight } from 'lucide-react'

const LOCALE_MAP: Record<string, string> = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }
const KPI_ICONS = [ShoppingBag, Wallet, Camera, Image, Truck]

const STATUS_VARIANT: Record<string, 'brand' | 'emerald' | 'amber' | 'violet' | 'slate' | 'rose'> = {
  pending_confirm: 'amber',
  deposit_paid: 'brand',
  shoot_scheduled: 'violet',
  completed: 'emerald',
  cancelled: 'rose',
}

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const { profile } = useAuth()
  const locale = LOCALE_MAP[i18n.language] ?? 'zh-CN'
  const [kpis, setKpis] = useState<Awaited<ReturnType<typeof fetchKpiCards>>>([])
  const [trend, setTrend] = useState<Awaited<ReturnType<typeof fetchOrderTrend>>>([])
  const [mix, setMix] = useState<Awaited<ReturnType<typeof fetchPackageMix>>>({ slices: [], total: 0 })
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [shoots, setShoots] = useState<Awaited<ReturnType<typeof fetchTodayShootTimeline>>>([])
  const [staffPerf, setStaffPerf] = useState<StaffPerformance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetchKpiCards(locale),
      fetchOrderTrend(7),
      fetchPackageMix(),
      fetchRecentOrders(5),
      fetchTodayShootTimeline(),
      fetchStaffPerformance(),
      fetchTodoItems(),
    ])
      .then(([k, tr, m, orders, timeline, perf, todoItems]) => {
        setKpis(k)
        setTrend(tr)
        setMix(m)
        setRecentOrders(orders)
        setShoots(timeline)
        setStaffPerf(perf.slice(0, 5))
        setTodos(todoItems)
        setError('')
      })
      .catch((err) => setError(formatLoadError(err, t)))
      .finally(() => setLoading(false))
  }, [t, locale])

  const kpiLabels: Record<string, string> = {
    todayOrders: t('dashboard.kpiOrders'),
    todaySales: t('dashboard.kpiSales'),
    todayShoots: t('dashboard.kpiShoots'),
    todaySelections: t('dashboard.kpiSelections'),
    todayPickups: t('dashboard.kpiPickups'),
  }

  const todoLabels: Record<string, string> = {
    pendingConfirm: t('dashboard.todoConfirm'),
    pendingSchedule: t('dashboard.todoSchedule'),
    pendingSelect: t('dashboard.todoSelect'),
    pendingEdit: t('dashboard.todoEdit'),
    pendingPickup: t('dashboard.todoPickup'),
  }

  const maxPerf = Math.max(...staffPerf.map((s) => s.total_revenue), 1)

  return (
    <PageShell>
      <div className="mb-1">
        <h1 className="text-xl font-bold text-slate-900">{t('nav.workbench')}</h1>
        <p className="text-sm text-slate-500">
          {t('dashboard.welcome', { name: profile?.full_name })} · {profile?.role?.code ? getRoleName(t, profile.role.code) : ''}
        </p>
      </div>

      {error && <AlertBanner variant="warning">{error}</AlertBanner>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {(loading ? KPI_ICONS.map((_, i) => (
          <div key={i} className="card-elevated h-28 animate-pulse bg-slate-50" />
        )) : kpis.map((k, i) => (
          <StatCard key={k.key} title={kpiLabels[k.key]} value={k.value} change={k.change} trend={k.trend} icon={KPI_ICONS[i]} index={i} />
        )))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-elevated p-5 lg:col-span-2">
          <h3 className="font-semibold text-slate-800">{t('dashboard.orderTrend')}</h3>
          <p className="text-xs text-slate-400">{t('dashboard.trend7d')}</p>
          <div className="mt-4">
            {trend.length > 0 && <LineTrendChart data={trend} ordersLabel={t('dashboard.ordersLine')} revenueLabel={t('dashboard.revenueLine')} />}
          </div>
        </div>
        <TodoPanel items={todos} title={t('dashboard.todoTitle')} labels={todoLabels} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-elevated p-5">
          <h3 className="font-semibold text-slate-800">{t('dashboard.businessOverview')}</h3>
          {mix.slices.length > 0 && (
            <div className="mt-4">
              <DonutChart slices={mix.slices} total={mix.total} locale={locale} centerLabel={t('dashboard.totalSales')} />
            </div>
          )}
        </div>
        <div className="card-elevated overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="font-semibold text-slate-800">{t('dashboard.recentOrders')}</h3>
            <Link to="/orders" className="link-brand flex items-center gap-0.5 text-xs"><ChevronRight className="h-3.5 w-3.5" /></Link>
          </div>
          <ul className="divide-y">
            {recentOrders.map((o) => (
              <li key={o.id}>
                <Link to={`/orders/${o.id}`} className="flex items-center justify-between px-5 py-3.5 transition hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{o.customer?.full_name ?? '—'}</p>
                    <p className="text-xs text-slate-400">{o.order_number} · {o.package_name}</p>
                  </div>
                  <div className="ml-3 shrink-0 text-right">
                    <p className="text-sm font-semibold">{formatMoney(Number(o.total_amount), locale)}</p>
                    <StatusPill variant={STATUS_VARIANT[o.order_status] ?? 'slate'}>{getOrderStatusLabel(t, o.order_status)}</StatusPill>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-elevated overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="font-semibold text-slate-800">{t('dashboard.todayShootList')}</h3>
            <Link to="/shoot-tasks" className="link-brand text-xs">{t('dashboard.viewAll')}</Link>
          </div>
          <ul className="divide-y">
            {shoots.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-slate-400">{t('dashboard.noTodayShoots')}</li>
            ) : shoots.map((s) => {
              const shootTo = s.order_id ? `/orders/${s.order_id}` : `/appointments`
              return (
              <li key={s.appointment_id}>
                <Link to={shootTo} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-slate-50">
                  <span className="w-12 shrink-0 text-sm font-medium text-blue-600">
                    {s.scheduled_time?.slice(0, 5) ?? '—'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.customer?.full_name ?? '—'}</p>
                    <p className="truncate text-xs text-slate-400">{s.package_name}</p>
                  </div>
                  <StatusPill variant="brand">{getOrderStatusLabel(t, s.order_status)}</StatusPill>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                </Link>
              </li>
            )})}
          </ul>
        </div>

        <div className="card-elevated overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="font-semibold text-slate-800">{t('dashboard.staffPerformance')}</h3>
            <Link to="/staff" className="link-brand text-xs">{t('dashboard.viewAll')}</Link>
          </div>
          <ul className="divide-y">
            {staffPerf.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-slate-400">{t('dashboard.noStaffData')}</li>
            ) : staffPerf.map((s, idx) => (
              <li key={s.staff_id}>
                <Link
                  to={`/staff?focus=${s.staff_id}&perf=1`}
                  className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${idx === 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.full_name}</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${(s.total_revenue / maxPerf) * 100}%` }} />
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-slate-800">{formatMoney(s.total_revenue, locale)}</p>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </PageShell>
  )
}
