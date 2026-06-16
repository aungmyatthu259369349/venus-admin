import { supabase } from './supabase'
import type { StaffPerformance } from '../types/business'

export async function updateEmployee(
  id: string,
  input: {
    full_name?: string
    phone?: string | null
    role_id?: string
    job_title?: string | null
    hire_date?: string | null
    staff_notes?: string | null
    is_active?: boolean
  }
): Promise<void> {
  const { error } = await supabase.from('profiles').update(input).eq('id', id)
  if (error) throw error
}

export async function fetchEmployeeTasks(staffId: string) {
  const [shootRes, editRes] = await Promise.all([
    supabase
      .from('shoot_tasks')
      .select('id, task_role, shoot_date, status, order:orders(order_number)')
      .eq('assignee_id', staffId)
      .order('shoot_date', { ascending: false })
      .limit(20),
    supabase
      .from('editing_tasks')
      .select('id, status, deadline, order:orders(order_number)')
      .eq('editor_id', staffId)
      .order('deadline', { ascending: true })
      .limit(20),
  ])
  return {
    shootTasks: shootRes.data ?? [],
    editingTasks: editRes.data ?? [],
  }
}

export async function fetchEmployeePerformance(staffId: string): Promise<StaffPerformance | null> {
  const { data: orders } = await supabase
    .from('orders')
    .select('total_amount, photographer_id, makeup_artist_id, editor_id')
    .neq('order_status', 'cancelled')
    .or(`photographer_id.eq.${staffId},makeup_artist_id.eq.${staffId},editor_id.eq.${staffId}`)

  if (!orders?.length) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role:roles(code)')
    .eq('id', staffId)
    .single()

  const role = profile?.role as { code: string } | { code: string }[] | null
  const roleCode = Array.isArray(role) ? role[0]?.code : role?.code

  return {
    staff_id: staffId,
    full_name: profile?.full_name ?? '—',
    role_code: roleCode ?? '',
    order_count: orders.length,
    total_revenue: orders.reduce((s, o) => s + Number(o.total_amount), 0),
  }
}
