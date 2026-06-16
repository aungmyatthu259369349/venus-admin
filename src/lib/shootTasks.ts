import { supabase } from './supabase'
import type { ShootTask, ShootTaskRole, ShootTaskStatus } from '../types/business'

export type ShootTaskInput = {
  order_id: string
  task_role: ShootTaskRole
  assignee_id?: string | null
  shoot_date?: string | null
  status?: ShootTaskStatus
  raw_photos_url?: string | null
  notes?: string | null
}

export async function fetchShootTasks(opts?: { today?: boolean; role?: ShootTaskRole }): Promise<ShootTask[]> {
  let q = supabase
    .from('shoot_tasks')
    .select('*, order:orders(order_number, customer:customers(full_name)), assignee:profiles(full_name)')
    .order('shoot_date', { ascending: true })
  if (opts?.today) {
    const today = new Date().toISOString().slice(0, 10)
    q = q.eq('shoot_date', today)
  }
  if (opts?.role) q = q.eq('task_role', opts.role)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

export async function fetchTodayShootTasks(assigneeId?: string): Promise<ShootTask[]> {
  const today = new Date().toISOString().slice(0, 10)
  let q = supabase
    .from('shoot_tasks')
    .select('*, order:orders(order_number, package_name, customer:customers(full_name, phone, viber)), assignee:profiles(full_name)')
    .eq('shoot_date', today)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: true })
  if (assigneeId) q = q.eq('assignee_id', assigneeId)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

export async function createShootTask(input: ShootTaskInput): Promise<ShootTask> {
  const { data, error } = await supabase.from('shoot_tasks').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateShootTask(id: string, input: Partial<ShootTaskInput>): Promise<void> {
  const payload = { ...input }
  if (input.status === 'completed') {
    Object.assign(payload, { completed_at: new Date().toISOString() })
  }
  const { error } = await supabase.from('shoot_tasks').update(payload).eq('id', id)
  if (error) throw error
}

export async function completeShootTask(id: string, rawPhotosUrl?: string, notes?: string): Promise<void> {
  await updateShootTask(id, {
    status: 'completed',
    raw_photos_url: rawPhotosUrl ?? null,
    notes: notes ?? null,
  })
}
