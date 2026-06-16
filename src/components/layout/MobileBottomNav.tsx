import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LayoutDashboard, Camera, ClipboardList, Users } from 'lucide-react'

const TABS = [
  { path: '/dashboard', icon: LayoutDashboard, labelKey: 'nav.dashboard' },
  { path: '/shoot-tasks', icon: Camera, labelKey: 'nav.shootTasks' },
  { path: '/orders', icon: ClipboardList, labelKey: 'nav.orders' },
  { path: '/customers', icon: Users, labelKey: 'nav.customers' },
] as const

export function MobileBottomNav() {
  const { t } = useTranslation()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 shadow-[0_-8px_32px_rgb(15_23_42/0.06)] backdrop-blur-xl md:hidden">
      <ul className="flex px-1 pb-[env(safe-area-inset-bottom)]">
        {TABS.map((tab) => (
          <li key={tab.path} className="flex-1">
            <NavLink
              to={tab.path}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 px-2 py-2.5 text-[10px] font-medium transition ${
                  isActive ? 'text-brand' : 'text-slate-400'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute top-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full"
                      style={{ background: 'var(--accent-500)' }}
                    />
                  )}
                  <tab.icon className={`h-5 w-5 ${isActive ? 'scale-110' : ''} transition-transform`} />
                  <span className="truncate">{t(tab.labelKey)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
