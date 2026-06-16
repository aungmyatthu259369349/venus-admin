import { Navigate, Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AuthLayout } from '../layouts/AuthLayout'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'
import { LoginPage } from '../pages/auth/LoginPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { ProfilePage } from '../pages/settings/ProfilePage'
import { ChangePasswordPage } from '../pages/settings/ChangePasswordPage'
import { SettingsPage } from '../pages/settings/SettingsPage'
import { ShopSettingsPage } from '../pages/settings/ShopSettingsPage'
import { EmployeesPage } from '../pages/admin/EmployeesPage'
import { RolesPage } from '../pages/admin/RolesPage'
import { LoginLogsPage } from '../pages/admin/LoginLogsPage'
import { CustomersPage } from '../pages/customers/CustomersPage'
import { CustomerDetailPage } from '../pages/customers/CustomerDetailPage'
import { OrdersPage } from '../pages/orders/OrdersPage'
import { OrderDetailPage } from '../pages/orders/OrderDetailPage'
import { SchedulePage } from '../pages/schedule/SchedulePage'
import { PackagesPage } from '../pages/packages/PackagesPage'
import { DressesPage } from '../pages/dresses/DressesPage'
import { ShootTasksPage } from '../pages/shoot-tasks/ShootTasksPage'
import { PhotoSelectionPage } from '../pages/selection/PhotoSelectionPage'
import { EditingPage } from '../pages/editing/EditingPage'
import { DeliveryPage } from '../pages/delivery/DeliveryPage'
import { FinancePage } from '../pages/finance/FinancePage'
import { MarketingPage } from '../pages/marketing/MarketingPage'
import { ProductsPage } from '../pages/products/ProductsPage'
import { ReportsPage } from '../pages/reports/ReportsPage'
import { PERMISSIONS } from '../config/permissions'

function ComingSoon({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200">
      <div className="text-center">
        <p className="text-lg font-medium text-slate-600">{t(titleKey)}</p>
        <p className="mt-1 text-sm text-slate-400">{t('comingSoon.hint')}</p>
      </div>
    </div>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* 设置 */}
          <Route path="/settings" element={<SettingsPage />} />
          <Route element={<RoleRoute permission={PERMISSIONS.SETTINGS_PROFILE} />}>
            <Route path="/settings/profile" element={<ProfilePage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.SETTINGS_PASSWORD} />}>
            <Route path="/settings/password" element={<ChangePasswordPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.SETTINGS_SHOP} />}>
            <Route path="/settings/shop" element={<ShopSettingsPage />} />
          </Route>

          {/* 员工 / 管理 */}
          <Route element={<RoleRoute permission={PERMISSIONS.EMPLOYEES_VIEW} />}>
            <Route path="/staff" element={<EmployeesPage />} />
            <Route path="/admin/employees" element={<Navigate to="/staff" replace />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.ROLES_VIEW} />}>
            <Route path="/admin/roles" element={<RolesPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.LOGIN_LOGS_VIEW} />}>
            <Route path="/admin/login-logs" element={<LoginLogsPage />} />
          </Route>

          {/* 业务模块 */}
          <Route element={<RoleRoute permission={PERMISSIONS.CUSTOMERS_VIEW} />}>
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/customers/:id" element={<CustomerDetailPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.ORDERS_VIEW} />}>
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.APPOINTMENTS_VIEW} />}>
            <Route path="/appointments" element={<SchedulePage />} />
            <Route path="/schedule" element={<Navigate to="/appointments" replace />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.PACKAGES_VIEW} />}>
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/products" element={<ProductsPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.DRESSES_VIEW} />}>
            <Route path="/dresses" element={<DressesPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.SHOOT_TASKS_VIEW} />}>
            <Route path="/shoot-tasks" element={<ShootTasksPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.SELECTION_VIEW} />}>
            <Route path="/photo-selection" element={<PhotoSelectionPage />} />
            <Route path="/selection" element={<Navigate to="/photo-selection" replace />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.EDITING_VIEW} />}>
            <Route path="/editing" element={<EditingPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.DELIVERY_VIEW} />}>
            <Route path="/delivery" element={<DeliveryPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.FINANCE_VIEW} />}>
            <Route path="/finance" element={<Navigate to="/finance/payments" replace />} />
            <Route path="/finance/payments" element={<FinancePage section="payments" />} />
            <Route path="/finance/expenses" element={<FinancePage section="expenses" />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.DASHBOARD_VIEW} />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>
          <Route element={<RoleRoute permission={PERMISSIONS.MARKETING_VIEW} />}>
            <Route path="/marketing" element={<MarketingPage />} />
          </Route>
          <Route path="/gallery" element={<ComingSoon titleKey="nav.gallery" />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
