import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageShell, PageHeader } from '../../components/ui/PageUI'
import { StatCard } from '../../components/dashboard/StatCard'
import { LineTrendChart } from '../../components/dashboard/LineTrendChart'
import { DonutChart } from '../../components/dashboard/DonutChart'
import { fetchDashboardStats, formatMoney } from '../../lib/dashboard'
import { fetchKpiCards, fetchOrderTrend, fetchPackageMix } from '../../lib/dashboardAnalytics'
import { ShoppingBag, Wallet, Camera, Image, Truck } from 'lucide-react'

const KPI_ICONS = [ShoppingBag, Wallet, Camera, Image, Truck]

export function ReportsPage() {
  const { t, i18n } = useTranslation()
  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'zh-CN'
  const [kpis, setKpis] = useState<Awaited<ReturnType<typeof fetchKpiCards>>>([])
  const [trend, setTrend] = useState<Awaited<ReturnType<typeof fetchOrderTrend>>>([])
  const [mix, setMix] = useState<Awaited<ReturnType<typeof fetchPackageMix>>>({ slices: [], total: 0 })
  const [monthRevenue, setMonthRevenue] = useState(0)

  useEffect(() => {
    Promise.all([fetchKpiCards(locale), fetchOrderTrend(14), fetchPackageMix(), fetchDashboardStats()])
      .then(([k, tr, m, s]) => {
        setKpis(k)
        setTrend(tr)
        setMix(m)
        setMonthRevenue(s.month_revenue)
      })
      .catch(() => {})
  }, [locale])

  const kpiLabels: Record<string, string> = {
    todayOrders: t('dashboard.kpiOrders'),
    todaySales: t('dashboard.kpiSales'),
    todayShoots: t('dashboard.kpiShoots'),
    todaySelections: t('dashboard.kpiSelections'),
    todayPickups: t('dashboard.kpiPickups'),
  }

  return (
    <PageShell>
      <PageHeader title={t('nav.reports')} subtitle={t('reports.subtitle')} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k, i) => (
          <StatCard
            key={k.key}
            title={kpiLabels[k.key]}
            value={k.value}
            change={k.change}
            trend={k.trend}
            icon={KPI_ICONS[i]}
            index={i}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-elevated p-5">
          <h3 className="font-semibold text-slate-800">{t('dashboard.orderTrend')}</h3>
          <p className="text-xs text-slate-400">{t('reports.trend14d')}</p>
          <div className="mt-4">
            {trend.length > 0 && (
              <LineTrendChart data={trend} ordersLabel={t('dashboard.ordersLine')} revenueLabel={t('dashboard.revenueLine')} />
            )}
          </div>
        </div>
        <div className="card-elevated p-5">
          <h3 className="font-semibold text-slate-800">{t('dashboard.businessOverview')}</h3>
          <div className="mt-4">
            {mix.slices.length > 0 && (
              <DonutChart slices={mix.slices} total={mix.total} locale={locale} centerLabel={t('dashboard.totalSales')} />
            )}
          </div>
        </div>
      </div>

      <div className="card-elevated p-5">
        <p className="text-sm text-slate-500">{t('dashboard.monthRevenue')}</p>
        <p className="mt-1 text-3xl font-bold text-slate-900">{formatMoney(monthRevenue, locale)}</p>
        <Link to="/finance" className="link-brand mt-3 inline-block">{t('reports.viewFinance')}</Link>
      </div>
    </PageShell>
  )
}
