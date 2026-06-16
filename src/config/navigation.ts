import {
  LayoutDashboard, Users, Shield, ScrollText, UserCircle, KeyRound,
  Calendar, ShoppingBag, Wallet, Package, Clapperboard, Images, Paintbrush,
  Truck, Megaphone, Store, BarChart3, Layers, Settings, UserPlus, type LucideIcon,
} from 'lucide-react'
import { PERMISSIONS, type PermissionCode } from './permissions'

export interface NavItem {
  labelKey: string
  path: string
  icon: LucideIcon
  permission?: PermissionCode
  status: 'active' | 'coming'
}

/** 主菜单 — 对标 Vision Studio 扁平结构 */
export const NAV_MAIN: NavItem[] = [
  { labelKey: 'nav.dashboard', path: '/dashboard', icon: LayoutDashboard, permission: PERMISSIONS.DASHBOARD_VIEW, status: 'active' },
  { labelKey: 'nav.customers', path: '/customers', icon: UserCircle, permission: PERMISSIONS.CUSTOMERS_VIEW, status: 'active' },
  { labelKey: 'nav.schedule', path: '/appointments', icon: Calendar, permission: PERMISSIONS.APPOINTMENTS_VIEW, status: 'active' },
  { labelKey: 'nav.orders', path: '/orders', icon: ShoppingBag, permission: PERMISSIONS.ORDERS_VIEW, status: 'active' },
  { labelKey: 'nav.shootTasks', path: '/shoot-tasks', icon: Clapperboard, permission: PERMISSIONS.SHOOT_TASKS_VIEW, status: 'active' },
  { labelKey: 'nav.photoSelection', path: '/photo-selection', icon: Images, permission: PERMISSIONS.SELECTION_VIEW, status: 'active' },
  { labelKey: 'nav.editing', path: '/editing', icon: Paintbrush, permission: PERMISSIONS.EDITING_VIEW, status: 'active' },
  { labelKey: 'nav.products', path: '/products', icon: Layers, permission: PERMISSIONS.PACKAGES_VIEW, status: 'active' },
  { labelKey: 'nav.delivery', path: '/delivery', icon: Truck, permission: PERMISSIONS.DELIVERY_VIEW, status: 'active' },
  { labelKey: 'nav.finance', path: '/finance', icon: Wallet, permission: PERMISSIONS.FINANCE_VIEW, status: 'active' },
  { labelKey: 'nav.staff', path: '/staff', icon: Users, permission: PERMISSIONS.EMPLOYEES_VIEW, status: 'active' },
  { labelKey: 'nav.marketing', path: '/marketing', icon: Megaphone, permission: PERMISSIONS.MARKETING_VIEW, status: 'active' },
  { labelKey: 'nav.reports', path: '/reports', icon: BarChart3, permission: PERMISSIONS.DASHBOARD_VIEW, status: 'active' },
  { labelKey: 'nav.settings', path: '/settings', icon: Settings, status: 'active' },
]

/** 管理子项 — 放入设置下拉 */
export const NAV_ADMIN: NavItem[] = [
  { labelKey: 'nav.roles', path: '/admin/roles', icon: Shield, permission: PERMISSIONS.ROLES_VIEW, status: 'active' },
  { labelKey: 'nav.loginLogs', path: '/admin/login-logs', icon: ScrollText, permission: PERMISSIONS.LOGIN_LOGS_VIEW, status: 'active' },
  { labelKey: 'nav.dresses', path: '/dresses', icon: Package, permission: PERMISSIONS.DRESSES_VIEW, status: 'active' },
  { labelKey: 'nav.gallery', path: '/gallery', icon: Package, status: 'coming' },
]

export const NAV_ITEMS: NavItem[] = [...NAV_MAIN, ...NAV_ADMIN]

export const SETTINGS_NAV: NavItem[] = [
  { labelKey: 'settingsHub.createEmployee', path: '/settings#create-employee', icon: UserPlus, status: 'active' },
  { labelKey: 'nav.profile', path: '/settings/profile', icon: UserCircle, permission: PERMISSIONS.SETTINGS_PROFILE, status: 'active' },
  { labelKey: 'nav.changePassword', path: '/settings/password', icon: KeyRound, permission: PERMISSIONS.SETTINGS_PASSWORD, status: 'active' },
  { labelKey: 'nav.shopSettings', path: '/settings/shop', icon: Store, permission: PERMISSIONS.SETTINGS_SHOP, status: 'active' },
]
