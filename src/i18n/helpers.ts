import type { TFunction } from 'i18next'
import type { RoleCode } from '../types/database'
import { ORDER_STATUSES, DRESS_STATUSES, SELECTION_STATUSES, EDITING_STATUSES, DELIVERY_STATUSES, type OrderStatus } from '../types/business'

export function getRoleName(t: TFunction, code: RoleCode | string): string {
  return t(`roles.${code}.name`, { defaultValue: code })
}

export function getRoleDescription(t: TFunction, code: RoleCode | string): string {
  return t(`roles.${code}.description`, { defaultValue: '' })
}

export function getPermissionName(t: TFunction, code: string): string {
  return t(`permissions.${code}`, { defaultValue: code })
}

export function getModuleName(t: TFunction, module: string): string {
  return t(`modules.${module}`, { defaultValue: module })
}

const ORDER_STATUS_KEYS: Record<OrderStatus, string> = {
  pending_confirm: 'orders.statusPendingConfirm',
  deposit_paid: 'orders.statusDepositPaid',
  shoot_scheduled: 'orders.statusShootScheduled',
  shoot_done: 'orders.statusShootDone',
  pending_select: 'orders.statusPendingSelect',
  pending_edit: 'orders.statusPendingEdit',
  editing: 'orders.statusEditing',
  pending_client_confirm: 'orders.statusPendingClientConfirm',
  pending_production: 'orders.statusPendingProduction',
  pending_delivery: 'orders.statusPendingDelivery',
  completed: 'orders.statusCompleted',
  cancelled: 'orders.statusCancelled',
  refunded: 'orders.statusRefunded',
}

export function getOrderStatusLabel(t: TFunction, status: string): string {
  const key = ORDER_STATUS_KEYS[status as OrderStatus]
  return key ? t(key) : status
}

export function getAllOrderStatuses(): OrderStatus[] {
  return ORDER_STATUSES
}

export function getDressStatusLabel(t: TFunction, status: string): string {
  return t(`dresses.status_${status}`, { defaultValue: status })
}

export function getAllDressStatuses() {
  return DRESS_STATUSES
}

export function getShootTaskStatusLabel(t: TFunction, status: string): string {
  return t(`shootTasks.status_${status}`, { defaultValue: status })
}

export function getShootTaskRoleLabel(t: TFunction, role: string): string {
  return t(`shootTasks.role_${role}`, { defaultValue: role })
}

export function getSelectionStatusLabel(t: TFunction, status: string): string {
  return t(`selection.status_${status}`, { defaultValue: status })
}

export function getAllSelectionStatuses() {
  return SELECTION_STATUSES
}

export function getEditingStatusLabel(t: TFunction, status: string): string {
  return t(`editing.status_${status}`, { defaultValue: status })
}

export function getAllEditingStatuses() {
  return EDITING_STATUSES
}

export function getDeliveryStatusLabel(t: TFunction, status: string): string {
  return t(`delivery.status_${status}`, { defaultValue: status })
}

export function getAllDeliveryStatuses() {
  return DELIVERY_STATUSES
}

export function getPaymentMethodLabel(t: TFunction, method: string): string {
  return t(`finance.method_${method}`, { defaultValue: method })
}

export function getPaymentTypeLabel(t: TFunction, type: string): string {
  return t(`finance.type_${type}`, { defaultValue: type })
}

export function getReminderTypeLabel(t: TFunction, type: string): string {
  return t(`marketing.reminder_${type}`, { defaultValue: type })
}

export function getScheduleStatusLabel(t: TFunction, status: string): string {
  return t(`schedule.status_${status}`, { defaultValue: status })
}

export function getContactChannelLabel(t: TFunction, channel: string): string {
  return t(`customers.channel_${channel}`, { defaultValue: channel })
}

export function getCustomerSourceLabel(t: TFunction, source: string | null | undefined): string {
  if (!source) return t('common.dash')
  const key = `customers.source_${source}`
  const translated = t(key)
  return translated !== key ? translated : source
}
