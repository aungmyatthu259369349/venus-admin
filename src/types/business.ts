export type Gender = 'male' | 'female' | 'other'
export type IntentLevel = 'high' | 'medium' | 'low'

export type ContactChannel = 'facebook' | 'viber' | 'in_store' | 'phone' | 'wechat'

export const CONTACT_CHANNELS: ContactChannel[] = ['facebook', 'viber', 'in_store']

export interface Customer {
  id: string
  full_name: string
  phone: string | null
  whatsapp: string | null
  wechat: string | null
  viber: string | null
  facebook: string | null
  address: string | null
  gender: Gender | null
  birthday: string | null
  source: string | null
  intent_level: IntentLevel | null
  notes: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface CustomerFollowUp {
  id: string
  customer_id: string
  content: string
  contact_channel: ContactChannel | null
  follow_up_at: string
  created_by: string | null
  created_at: string
  creator?: { full_name: string } | null
}

export type OrderStatus =
  | 'pending_confirm'
  | 'deposit_paid'
  | 'shoot_scheduled'
  | 'shoot_done'
  | 'pending_select'
  | 'pending_edit'
  | 'editing'
  | 'pending_client_confirm'
  | 'pending_production'
  | 'pending_delivery'
  | 'completed'
  | 'cancelled'
  | 'refunded'

export const ORDER_STATUSES: OrderStatus[] = [
  'pending_confirm', 'deposit_paid', 'shoot_scheduled', 'shoot_done',
  'pending_select', 'pending_edit', 'editing', 'pending_client_confirm',
  'pending_production', 'pending_delivery', 'completed', 'cancelled', 'refunded',
]

export type DeliveryStatus = 'pending' | 'in_progress' | 'delivered'

export interface Order {
  id: string
  order_number: string
  customer_id: string
  package_id: string | null
  package_name: string
  total_amount: number
  paid_amount: number
  order_status: OrderStatus
  shoot_date: string | null
  photographer_id: string | null
  makeup_artist_id: string | null
  editor_id: string | null
  dress_info: string | null
  contract_url: string | null
  contract_file_name: string | null
  edit_progress_notes: string | null
  delivery_status: DeliveryStatus
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  customer?: { full_name: string; phone: string | null } | null
  photographer?: { full_name: string } | null
  makeup_artist?: { full_name: string } | null
  editor?: { full_name: string } | null
}

export interface OrderPayment {
  id: string
  order_id: string
  amount: number
  payment_date: string
  payment_method: string | null
  payment_type: PaymentType
  payment_reference: string | null
  notes: string | null
  created_at: string
  order?: { order_number: string; customer?: { full_name: string } | null } | null
}

export interface OrderEditLog {
  id: string
  order_id: string
  stage: string
  notes: string | null
  created_at: string
  creator?: { full_name: string } | null
}

export interface Package {
  id: string
  name: string
  price: number
  discount_price: number | null
  shoot_duration: number
  outfit_count: number
  retouch_count: number
  raw_photo_count: number
  album_count: number
  frame_count: number
  description: string | null
  image_url: string | null
  is_active: boolean
  is_hot: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export const DRESS_STATUSES = ['available', 'reserved', 'rented', 'cleaning', 'maintenance', 'retired'] as const
export type DressStatus = (typeof DRESS_STATUSES)[number]

export interface Dress {
  id: string
  dress_code: string
  name: string
  dress_type: string | null
  color: string | null
  size: string | null
  image_url: string | null
  rental_price: number
  deposit: number
  status: DressStatus
  created_at: string
  updated_at: string
}

export type DressReservationStatus = 'active' | 'returned' | 'damaged'

export interface DressReservation {
  id: string
  dress_id: string
  order_id: string | null
  customer_id: string | null
  reserved_from: string
  reserved_to: string | null
  rental_fee: number
  damage_compensation: number
  status: DressReservationStatus
  notes: string | null
  returned_at: string | null
  created_by: string | null
  created_at: string
  dress?: { dress_code: string; name: string } | null
  customer?: { full_name: string } | null
  order?: { order_number: string } | null
}

export interface DressCleaningLog {
  id: string
  dress_id: string
  reservation_id: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  creator?: { full_name: string } | null
}

export type ShootTaskRole = 'photographer' | 'makeup'
export type ShootTaskStatus = 'pending' | 'in_progress' | 'completed'

export interface ShootTask {
  id: string
  order_id: string
  task_role: ShootTaskRole
  assignee_id: string | null
  shoot_date: string | null
  status: ShootTaskStatus
  raw_photos_url: string | null
  notes: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  order?: { order_number: string; package_name?: string; customer?: { full_name: string; phone?: string | null; viber?: string | null } | null } | null
  assignee?: { full_name: string } | null
}

export const SELECTION_STATUSES = ['not_uploaded', 'pending_client', 'client_selected', 'confirmed'] as const
export type SelectionStatus = (typeof SELECTION_STATUSES)[number]

export interface PhotoSelection {
  id: string
  order_id: string
  raw_photos_url: string | null
  selected_count: number
  extra_count: number
  extra_fee: number
  status: SelectionStatus
  confirmed_at: string | null
  created_at: string
  updated_at: string
  order?: { order_number: string; customer?: { full_name: string } | null } | null
}

export const EDITING_STATUSES = ['pending', 'editing', 'pending_review', 'client_revision', 'completed'] as const
export type EditingStatus = (typeof EDITING_STATUSES)[number]

export interface EditingTask {
  id: string
  order_id: string
  editor_id: string | null
  retouch_count: number
  deadline: string | null
  progress_notes: string | null
  client_feedback: string | null
  retouched_url: string | null
  status: EditingStatus
  created_at: string
  updated_at: string
  order?: { order_number: string; customer?: { full_name: string } | null } | null
  editor?: { full_name: string } | null
}

export interface Studio {
  id: string
  name: string
  location_type: 'studio' | 'outdoor'
  is_active: boolean
}

export type ScheduleStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled'

export interface Schedule {
  id: string
  customer_id: string
  order_id: string | null
  scheduled_date: string
  scheduled_time: string | null
  end_time: string | null
  photographer_id: string | null
  makeup_artist_id: string | null
  studio_id: string | null
  location_type: 'studio' | 'outdoor'
  status: ScheduleStatus
  notes: string | null
  created_at: string
  customer?: { full_name: string; phone?: string | null; viber?: string | null; whatsapp?: string | null } | null
  order?: { order_number: string } | null
  photographer?: { full_name: string } | null
  makeup_artist?: { full_name: string } | null
  studio?: { name: string } | null
}

export interface RescheduleLog {
  id: string
  schedule_id: string
  old_date: string
  old_start: string | null
  old_end: string | null
  new_date: string
  new_start: string | null
  new_end: string | null
  reason: string | null
  created_at: string
}

export interface DashboardStats {
  today_appointments: number
  today_shoots: number
  today_revenue: number
  month_revenue: number
  pending_editing: number
  pending_delivery: number
  unpaid_balance: number
}

export interface StaffPerformance {
  staff_id: string
  full_name: string
  role_code: string
  order_count: number
  total_revenue: number
}

export const DELIVERY_STATUSES = [
  'pending_production', 'in_production', 'completed',
  'client_notified', 'picked_up', 'shipped',
] as const
export type DeliveryTaskStatus = (typeof DELIVERY_STATUSES)[number]

export interface DeliveryTask {
  id: string
  order_id: string
  includes_retouched: boolean
  includes_album: boolean
  includes_frame: boolean
  includes_usb: boolean
  cloud_link: string | null
  status: DeliveryTaskStatus
  tracking_no: string | null
  notified_at: string | null
  shipped_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
  order?: { order_number: string; customer?: { full_name: string } | null } | null
}

export const PAYMENT_METHODS = ['cash', 'kbzpay', 'wavepay', 'bank_transfer', 'other'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_TYPES = ['deposit', 'balance', 'refund', 'dress_deposit', 'dress_damage', 'commission', 'other'] as const
export type PaymentType = (typeof PAYMENT_TYPES)[number]

export interface FinanceTransaction {
  id: string
  transaction_type: Exclude<PaymentType, 'deposit' | 'balance'>
  amount: number
  payment_method: PaymentMethod
  transaction_date: string
  order_id: string | null
  customer_id: string | null
  staff_id: string | null
  dress_reservation_id: string | null
  notes: string | null
  created_at: string
  order?: { order_number: string } | null
  customer?: { full_name: string } | null
  staff?: { full_name: string } | null
}

export interface FinanceReport {
  date?: string
  year?: number
  month?: number
  order_payments: number
  other_income: number
  refunds_expenses: number
  net_total: number
}

export interface DailyMethodBreakdown {
  cash: number
  transfer: number
  total: number
}

export interface Promotion {
  id: string
  title: string
  description: string | null
  discount_type: 'percent' | 'fixed'
  discount_value: number
  start_date: string | null
  end_date: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Coupon {
  id: string
  code: string
  promotion_id: string | null
  max_uses: number
  used_count: number
  expires_at: string | null
  is_active: boolean
  created_at: string
  promotion?: { title: string } | null
}

export type ReminderType = 'follow_up' | 'birthday' | 'anniversary'

export interface CustomerReminder {
  id: string
  customer_id: string
  reminder_type: ReminderType
  reminder_date: string
  notes: string | null
  is_done: boolean
  created_at: string
  customer?: { full_name: string; phone: string | null } | null
}

export interface SourceStat {
  source: string
  customer_count: number
}

export interface ShopSettings {
  id: boolean
  shop_name: string | null
  logo_url: string | null
  phone: string | null
  email: string | null
  address: string | null
  business_hours: string | null
  order_number_prefix: string | null
  order_number_format: string | null
  tax_rate: number
  enabled_payment_methods: PaymentMethod[]
  notification_templates: Record<string, string>
  updated_at: string
}
