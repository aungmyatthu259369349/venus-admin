import { supabase } from './supabase'
import type { DashboardStats, Order, StaffPerformance } from '../types/business'

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc('get_dashboard_stats')
  if (error) throw error
  return data as DashboardStats
}

export async function fetchRecentOrders(limit = 10): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, customer:customers(full_name, phone)')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []) as Order[]
}

export async function fetchStaffPerformance(): Promise<StaffPerformance[]> {
  const { data: orders, error } = await supabase
    .from('orders')
    .select('photographer_id, makeup_artist_id, editor_id, total_amount')
    .neq('order_status', 'cancelled')

  if (error || !orders?.length) return []

  const staffIds = new Set<string>()
  for (const o of orders) {
    if (o.photographer_id) staffIds.add(o.photographer_id)
    if (o.makeup_artist_id) staffIds.add(o.makeup_artist_id)
    if (o.editor_id) staffIds.add(o.editor_id)
  }

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, role:roles(code)')
    .in('id', [...staffIds])

  const profileMap = new Map(
    (profiles ?? []).map((p) => {
      const role = p.role as { code: string } | { code: string }[] | null
      const code = Array.isArray(role) ? role[0]?.code : role?.code
      return [
        p.id as string,
        { full_name: p.full_name as string, role_code: code ?? '' },
      ]
    })
  )

  const map = new Map<string, StaffPerformance>()

  for (const o of orders) {
    for (const [id, role] of [
      [o.photographer_id, 'photographer'],
      [o.makeup_artist_id, 'makeup'],
      [o.editor_id, 'editor'],
    ] as const) {
      if (!id) continue
      const prof = profileMap.get(id)
      const existing = map.get(id) ?? {
        staff_id: id,
        full_name: prof?.full_name ?? '—',
        role_code: prof?.role_code || role,
        order_count: 0,
        total_revenue: 0,
      }
      existing.order_count++
      existing.total_revenue += Number(o.total_amount)
      map.set(id, existing)
    }
  }

  return [...map.values()].sort((a, b) => b.order_count - a.order_count)
}

export function formatMoney(amount: number, locale = 'zh-CN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}
