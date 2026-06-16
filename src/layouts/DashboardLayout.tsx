import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogOut, ChevronDown, Menu, X, Aperture, Bell, MessageSquare } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { NAV_MAIN, NAV_ADMIN, SETTINGS_NAV } from '../config/navigation'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { ThemeSwitcher } from '../components/ThemeSwitcher'
import { MobileBottomNav } from '../components/layout/MobileBottomNav'
import { GlobalSearch } from '../components/layout/GlobalSearch'
import { Breadcrumbs, SidebarCollapseBtn } from '../components/layout/Breadcrumbs'
import { AppFooter } from '../components/layout/AppFooter'
import { getRoleName } from '../i18n/helpers'
import { fetchDashboardStats } from '../lib/dashboard'

const COLLAPSE_KEY = 'sidebar-collapsed'

export function DashboardLayout() {
  const { t } = useTranslation()
  const { profile, signOut, hasPermission } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [alertCount, setAlertCount] = useState(0)

  useEffect(() => {
    fetchDashboardStats()
      .then((s) => setAlertCount(s.pending_editing + s.pending_delivery + s.unpaid_balance))
      .catch(() => {})
  }, [])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0')
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const mainNav = NAV_MAIN.filter((item) => !item.permission || hasPermission(item.permission))
  const adminNav = NAV_ADMIN.filter((item) => !item.permission || hasPermission(item.permission))

  return (
    <div className="flex h-screen" style={{ background: 'var(--content-bg)' }}>
      {sidebarOpen && (
        <button type="button" className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setSidebarOpen(false)} aria-label="close" />
      )}

      <aside
        className={`sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r transition-all md:static md:translate-x-0 ${
          collapsed ? 'w-[4.5rem]' : 'w-[15.5rem]'
        } ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:shadow-none'}`}
      >
        <div className="flex items-center gap-3 border-b px-4 py-4" style={{ borderColor: 'var(--sidebar-border)' }}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Aperture className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-xs font-bold uppercase tracking-wider text-white">{t('brand.visionName')}</p>
              <p className="truncate text-[10px] text-slate-400">{t('brand.visionSub')}</p>
            </div>
          )}
          <button type="button" onClick={() => setSidebarOpen(false)} className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-white/10 md:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <ul className="space-y-0.5">
            {mainNav.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  title={collapsed ? t(item.labelKey) : undefined}
                  className={({ isActive }) =>
                    `sidebar-nav-item ${isActive ? 'sidebar-nav-item-active' : ''} ${collapsed ? 'justify-center px-2' : ''} ${item.status === 'coming' ? 'opacity-40' : ''}`
                  }
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {!collapsed && (
          <div className="mx-3 mb-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-xs font-semibold text-white">{t('nav.premium')}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{t('nav.premiumDesc')}</p>
          </div>
        )}

        <div className="border-t p-3" style={{ borderColor: 'var(--sidebar-border)' }}>
          <SidebarCollapseBtn collapsed={collapsed} onToggle={toggleCollapse} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="app-header">
          <button type="button" onClick={() => setSidebarOpen(true)} className="rounded-lg border border-slate-200 p-2 md:hidden">
            <Menu className="h-5 w-5 text-slate-600" />
          </button>
          <Breadcrumbs />
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 md:max-w-md md:flex-none">
            <GlobalSearch />
          </div>
          <button type="button" className="relative hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:block" title={t('nav.messages')}>
            <MessageSquare className="h-5 w-5" />
          </button>
          <button type="button" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" title={t('nav.notifications')}>
            <Bell className="h-5 w-5" />
            {alertCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                {alertCount > 9 ? '9+' : alertCount}
              </span>
            )}
          </button>
          <ThemeSwitcher />
          <LanguageSwitcher />
          <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 rounded-xl border border-slate-200 py-1 pl-1 pr-2 hover:bg-slate-50">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
                {profile?.full_name?.[0] ?? '?'}
              </div>
              <div className="hidden text-left lg:block">
                <p className="text-sm font-medium text-slate-800">{profile?.full_name}</p>
                <p className="text-[10px] text-slate-400">{profile?.role?.code ? getRoleName(t, profile.role.code) : ''}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
            {menuOpen && (
              <>
                <button type="button" className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border bg-white py-1 shadow-xl">
                  {[...SETTINGS_NAV, ...adminNav].filter((item) => !item.permission || hasPermission(item.permission)).map((item) => (
                    <NavLink key={item.path} to={item.path} onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
                      <item.icon className="h-4 w-4 text-slate-400" />
                      {t(item.labelKey)}
                    </NavLink>
                  ))}
                  <hr className="my-1 border-slate-100" />
                  <button onClick={handleSignOut} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                    <LogOut className="h-4 w-4" />
                    {t('nav.logout')}
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-8">
          <Outlet />
          <AppFooter />
        </main>
      </div>

      <MobileBottomNav />
    </div>
  )
}
