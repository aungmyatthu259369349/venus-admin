import { supabase } from './supabase'
import { formatMoney } from './dashboard'

export interface KpiCard {
  key: string
  value: number | string
  change: number
  trend: 'up' | 'down' | 'flat'
}

export interface TrendPoint {
  label: string
  orders: number
  revenue: number
}

export interface PackageSlice {
  name: string
  value: number
  percent: number
}

export interface TodoItem {
  key: string
  count: number
  color: string
  to: string
}

function localDateStr(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() - offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dayRange(ds: string) {
  return { start: `${ds}T00:00:00`, end: `${ds}T23:59:59` }
}

function calcChange(current: number, previous: number): { change: number; trend: 'up' | 'down' | 'flat' } {
  if (current === previous) return { change: 0, trend: 'flat' }
  if (previous === 0) return { change: 100, trend: 'up' }
  const pct = Math.round(((current - previous) / previous) * 1000) / 10
  if (pct > 0) return { change: pct, trend: 'up' }
  return { change: Math.abs(pct), trend: 'down' }
}

async function countOrdersOnDate(ds: string): Promise<number> {
  const { start, end } = dayRange(ds)
  const { count } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', start)
    .lte('created_at', end)
  return count ?? 0
}

async function sumPaymentsOnDate(ds: string): Promise<number> {
  const { data } = await supabase.from('order_payments').select('amount').eq('payment_date', ds)
  return (data ?? []).reduce((s, r) => s + Number(r.amount), 0)
}

async function countShootsOnDate(ds: string): Promise<number> {
  const { count } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('scheduled_date', ds)
    .neq('status', 'cancelled')
  return count ?? 0
}

/** 今日选片：当天完成或确认选片的记录数 */
async function countSelectionsOnDate(ds: string): Promise<number> {
  const { start, end } = dayRange(ds)
  const [confirmed, selected] = await Promise.all([
    supabase
      .from('photo_selections')
      .select('id', { count: 'exact', head: true })
      .gte('confirmed_at', start)
      .lte('confirmed_at', end),
    supabase
      .from('photo_selections')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'client_selected')
      .is('confirmed_at', null)
      .gte('updated_at', start)
      .lte('updated_at', end),
  ])
  return (confirmed.count ?? 0) + (selected.count ?? 0)
}

/** 今日取件：当天标记为已领取的交付任务数 */
async function countPickupsOnDate(ds: string): Promise<number> {
  const { start, end } = dayRange(ds)
  const { count } = await supabase
    .from('delivery_tasks')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'picked_up')
    .gte('updated_at', start)
    .lte('updated_at', end)
  return count ?? 0
}

export async function fetchKpiCards(locale: string): Promise<KpiCard[]> {
  const today = localDateStr(0)
  const yesterday = localDateStr(1)

  const [
    ordersToday, ordersYesterday,
    salesToday, salesYesterday,
    shootsToday, shootsYesterday,
    selectionsToday, selectionsYesterday,
    pickupsToday, pickupsYesterday,
  ] = await Promise.all([
    countOrdersOnDate(today), countOrdersOnDate(yesterday),
    sumPaymentsOnDate(today), sumPaymentsOnDate(yesterday),
    countShootsOnDate(today), countShootsOnDate(yesterday),
    countSelectionsOnDate(today), countSelectionsOnDate(yesterday),
    countPickupsOnDate(today), countPickupsOnDate(yesterday),
  ])

  const metrics = [
    { key: 'todayOrders', value: ordersToday, current: ordersToday, previous: ordersYesterday },
    { key: 'todaySales', value: formatMoney(salesToday, locale), current: salesToday, previous: salesYesterday },
    { key: 'todayShoots', value: shootsToday, current: shootsToday, previous: shootsYesterday },
    { key: 'todaySelections', value: selectionsToday, current: selectionsToday, previous: selectionsYesterday },
    { key: 'todayPickups', value: pickupsToday, current: pickupsToday, previous: pickupsYesterday },
  ]

  return metrics.map(({ key, value, current, previous }) => {
    const { change, trend } = calcChange(current, previous)
    return { key, value, change, trend }
  })
}

export async function fetchOrderTrend(days = 7): Promise<TrendPoint[]> {
  const points: TrendPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const ds = localDateStr(i)
    const d = new Date()
    d.setDate(d.getDate() - i)
    const label = `${d.getMonth() + 1}/${d.getDate()}`
    const [orders, revenue] = await Promise.all([countOrdersOnDate(ds), sumPaymentsOnDate(ds)])
    points.push({ label, orders, revenue })
  }
  return points
}

export async function fetchPackageMix(): Promise<{ slices: PackageSlice[]; total: number }> {
  const { data } = await supabase.from('orders').select('package_name, total_amount').neq('order_status', 'cancelled').limit(200)
  const map = new Map<string, number>()
  for (const o of data ?? []) {
    const name = o.package_name || 'Other'
    map.set(name, (map.get(name) ?? 0) + Number(o.total_amount))
  }
  const total = [...map.values()].reduce((a, b) => a + b, 0) || 1
  const slices = [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, value]) => ({ name, value, percent: Math.round((value / total) * 1000) / 10 }))
  return { slices, total }
}

export async function fetchTodoCounts(): Promise<Record<string, number>> {
  const [confirm, schedule, select, edit, pickup] = await Promise.all([
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'pending_confirm'),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'deposit_paid'),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'pending_select'),
    supabase.from('orders').select('id', { count: 'exact', head: true }).in('order_status', ['pending_edit', 'editing']),
    supabase.from('delivery_tasks').select('id', { count: 'exact', head: true }).in('status', ['completed', 'client_notified']),
  ])
  return {
    pendingConfirm: confirm.count ?? 0,
    pendingSchedule: schedule.count ?? 0,
    pendingSelect: select.count ?? 0,
    pendingEdit: edit.count ?? 0,
    pendingPickup: pickup.count ?? 0,
  }
}

const TODO_CONFIG: { key: string; color: string; to: string }[] = [
  { key: 'pendingConfirm', color: 'bg-amber-500', to: '/orders' },
  { key: 'pendingSchedule', color: 'bg-blue-500', to: '/appointments' },
  { key: 'pendingSelect', color: 'bg-violet-500', to: '/photo-selection' },
  { key: 'pendingEdit', color: 'bg-orange-500', to: '/editing' },
  { key: 'pendingPickup', color: 'bg-emerald-500', to: '/delivery' },
]

export async function fetchTodoItems(): Promise<TodoItem[]> {
  const counts = await fetchTodoCounts()
  return TODO_CONFIG.map((item) => ({
    ...item,
    count: counts[item.key] ?? 0,
  }))
}

export async function fetchTodayShootTimeline(): Promise<Array<{
  appointment_id: string
  order_id: string | null
  customer?: { full_name: string } | null
  package_name: string
  order_status: string
  scheduled_time?: string | null
}>> {
  const ds = localDateStr(0)
  const { data } = await supabase
    .from('appointments')
    .select('id, order_id, scheduled_time, customer:customers(full_name), order:orders(id, package_name, order_status)')
    .eq('scheduled_date', ds)
    .neq('status', 'cancelled')
    .order('scheduled_time')
    .limit(8)

  return (data ?? []).map((row) => {
    const customer = row.customer as unknown as { full_name: string } | null
    const order = row.order as unknown as { id?: string; package_name?: string; order_status?: string } | null
    return {
      appointment_id: row.id,
      order_id: row.order_id ?? order?.id ?? null,
      customer,
      package_name: order?.package_name ?? '—',
      order_status: order?.order_status ?? 'shoot_scheduled',
      scheduled_time: row.scheduled_time,
    }
  })
}
