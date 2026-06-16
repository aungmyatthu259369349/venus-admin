import { supabase } from './supabase'
import type { DeliveryTask, DeliveryTaskStatus } from '../types/business'

export type DeliveryInput = {
  order_id: string
  includes_retouched?: boolean
  includes_album?: boolean
  includes_frame?: boolean
  includes_usb?: boolean
  cloud_link?: string | null
  status?: DeliveryTaskStatus
  tracking_no?: string | null
  notes?: string | null
}

export async function fetchDeliveryTasks(): Promise<DeliveryTask[]> {
  const { data, error } = await supabase
    .from('delivery_tasks')
    .select('*, order:orders(order_number, customer:customers(full_name))')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createDeliveryTask(input: DeliveryInput): Promise<DeliveryTask> {
  const { data, error } = await supabase.from('delivery_tasks').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateDeliveryTask(id: string, input: Partial<DeliveryInput>): Promise<void> {
  const payload: Record<string, unknown> = { ...input }
  if (input.status === 'client_notified') payload.notified_at = new Date().toISOString()
  if (input.status === 'shipped') payload.shipped_at = new Date().toISOString()
  const { error } = await supabase.from('delivery_tasks').update(payload).eq('id', id)
  if (error) throw error
}
