import { supabase } from './supabase'
import type { EditingStatus, EditingTask } from '../types/business'

export type EditingInput = {
  order_id: string
  editor_id?: string | null
  retouch_count?: number
  deadline?: string | null
  progress_notes?: string | null
  client_feedback?: string | null
  retouched_url?: string | null
  status?: EditingStatus
}

export async function fetchEditingTasks(): Promise<EditingTask[]> {
  const { data, error } = await supabase
    .from('editing_tasks')
    .select('*, order:orders(order_number, customer:customers(full_name)), editor:profiles(full_name)')
    .order('deadline', { ascending: true, nullsFirst: false })
  if (error) throw error
  return data ?? []
}

export async function createEditingTask(input: EditingInput): Promise<EditingTask> {
  const { data, error } = await supabase.from('editing_tasks').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateEditingTask(id: string, input: Partial<EditingInput>): Promise<void> {
  const { error } = await supabase.from('editing_tasks').update(input).eq('id', id)
  if (error) throw error
}
