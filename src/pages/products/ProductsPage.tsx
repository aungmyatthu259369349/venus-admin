import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Package, Shirt, ChevronRight } from 'lucide-react'
import { PageShell, PageHeader } from '../../components/ui/PageUI'

const ITEMS = [
  { path: '/packages', icon: Package, labelKey: 'nav.packages', descKey: 'products.packagesDesc' },
  { path: '/dresses', icon: Shirt, labelKey: 'nav.dresses', descKey: 'products.dressesDesc' },
] as const

export function ProductsPage() {
  const { t } = useTranslation()
  return (
    <PageShell>
      <PageHeader title={t('nav.products')} subtitle={t('products.subtitle')} />
      <div className="grid gap-4 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="card-elevated group flex items-center justify-between p-6 transition hover:border-brand-200 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <item.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-slate-900">{t(item.labelKey)}</p>
                <p className="mt-0.5 text-sm text-slate-500">{t(item.descKey)}</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-slate-300 transition group-hover:text-brand" />
          </Link>
        ))}
      </div>
    </PageShell>
  )
}
