import { supabase } from './supabase'
import type { PhotoSelection, SelectionStatus } from '../types/business'

export type SelectionInput = {
  order_id: string
  raw_photos_url?: string | null
  selected_count?: number
  extra_count?: number
  extra_fee?: number
  status?: SelectionStatus
}

export async function fetchSelections(): Promise<PhotoSelection[]> {
  const { data, error } = await supabase
    .from('photo_selections')
    .select('*, order:orders(order_number, customer:customers(full_name))')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createSelection(input: SelectionInput): Promise<PhotoSelection> {
  const { data, error } = await supabase.from('photo_selections').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSelection(id: string, input: Partial<SelectionInput>): Promise<void> {
  const payload = { ...input }
  if (input.status === 'confirmed') {
    Object.assign(payload, { confirmed_at: new Date().toISOString() })
  }
  const { error } = await supabase.from('photo_selections').update(payload).eq('id', id)
  if (error) throw error
}
