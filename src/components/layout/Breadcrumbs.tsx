import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronRight, PanelLeftClose, PanelLeft } from 'lucide-react'
import { NAV_MAIN } from '../../config/navigation'

const PATH_LABELS: Record<string, string> = {
  '/dashboard': 'nav.dashboard',
  '/customers': 'nav.customers',
  '/appointments': 'nav.schedule',
  '/orders': 'nav.orders',
  '/shoot-tasks': 'nav.shootTasks',
  '/photo-selection': 'nav.photoSelection',
  '/editing': 'nav.editing',
  '/products': 'nav.products',
  '/packages': 'nav.packages',
  '/dresses': 'nav.dresses',
  '/delivery': 'nav.delivery',
  '/finance': 'nav.finance',
  '/staff': 'nav.staff',
  '/marketing': 'nav.marketing',
  '/reports': 'nav.reports',
  '/settings': 'nav.settings',
}

export function Breadcrumbs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const base = '/' + pathname.split('/').filter(Boolean)[0]
  const labelKey = PATH_LABELS[base] ?? PATH_LABELS[pathname]
  const current = NAV_MAIN.find((n) => n.path === base || n.path === pathname)

  return (
    <nav className="hidden items-center gap-1 text-sm text-slate-500 md:flex">
      <Link to="/dashboard" className="hover:text-brand">{t('nav.dashboard')}</Link>
      {labelKey && pathname !== '/dashboard' && (
        <>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-800">{t(labelKey)}</span>
        </>
      )}
      {current && pathname !== base && pathname !== '/dashboard' && (
        <>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-400">{t('nav.workbench')}</span>
        </>
      )}
    </nav>
  )
}

export function SidebarCollapseBtn({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onToggle}
      className="hidden w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white md:flex"
    >
      {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
      {!collapsed && <span>{t('nav.collapseMenu')}</span>}
    </button>
  )
}
