/** 权限码常量，与 Supabase permissions 表 code 字段一一对应 */
export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard.view',

  EMPLOYEES_VIEW: 'employees.view',
  EMPLOYEES_CREATE: 'employees.create',
  EMPLOYEES_EDIT: 'employees.edit',
  EMPLOYEES_DELETE: 'employees.delete',

  ROLES_VIEW: 'roles.view',
  ROLES_EDIT: 'roles.edit',

  LOGIN_LOGS_VIEW: 'login_logs.view',

  SETTINGS_PROFILE: 'settings.profile',
  SETTINGS_PASSWORD: 'settings.password',

  CUSTOMERS_VIEW: 'customers.view',
  CUSTOMERS_CREATE: 'customers.create',
  CUSTOMERS_EDIT: 'customers.edit',
  CUSTOMERS_DELETE: 'customers.delete',
  APPOINTMENTS_VIEW: 'appointments.view',
  ORDERS_VIEW: 'orders.view',
  ORDERS_CREATE: 'orders.create',
  ORDERS_EDIT: 'orders.edit',
  PACKAGES_VIEW: 'packages.view',
  PACKAGES_CREATE: 'packages.create',
  PACKAGES_EDIT: 'packages.edit',
  DRESSES_VIEW: 'dresses.view',
  DRESSES_CREATE: 'dresses.create',
  DRESSES_EDIT: 'dresses.edit',
  SHOOT_TASKS_VIEW: 'shoot_tasks.view',
  SHOOT_TASKS_EDIT: 'shoot_tasks.edit',
  SELECTION_VIEW: 'selection.view',
  SELECTION_EDIT: 'selection.edit',
  EDITING_VIEW: 'editing.view',
  EDITING_EDIT: 'editing.edit',
  DELIVERY_VIEW: 'delivery.view',
  DELIVERY_EDIT: 'delivery.edit',
  FINANCE_VIEW: 'finance.view',
  FINANCE_EDIT: 'finance.edit',
  MARKETING_VIEW: 'marketing.view',
  MARKETING_EDIT: 'marketing.edit',
  SETTINGS_SHOP: 'settings.shop',
  SETTINGS_SHOP_EDIT: 'settings.shop.edit',
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
