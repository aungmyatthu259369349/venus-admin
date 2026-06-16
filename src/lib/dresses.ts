import { supabase } from './supabase'
import type { Dress, DressCleaningLog, DressReservation, DressStatus } from '../types/business'

export type DressInput = Omit<Dress, 'id' | 'created_at' | 'updated_at'>

export async function fetchDresses(): Promise<Dress[]> {
  const { data, error } = await supabase.from('dresses').select('*').order('dress_code')
  if (error) throw error
  return data ?? []
}

export async function createDress(input: Partial<DressInput>): Promise<Dress> {
  const { data, error } = await supabase.from('dresses').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateDress(id: string, input: Partial<DressInput>): Promise<void> {
  const { error } = await supabase.from('dresses').update(input).eq('id', id)
  if (error) throw error
}

export async function updateDressStatus(id: string, status: DressStatus): Promise<void> {
  await updateDress(id, { status })
}

export async function fetchDressReservations(dressId?: string): Promise<DressReservation[]> {
  let q = supabase
    .from('dress_reservations')
    .select('*, dress:dresses(dress_code, name), customer:customers(full_name), order:orders(order_number)')
    .order('created_at', { ascending: false })
  if (dressId) q = q.eq('dress_id', dressId)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

export async function reserveDress(input: {
  dress_id: string
  order_id?: string | null
  customer_id?: string | null
  reserved_from: string
  reserved_to?: string | null
  rental_fee?: number
  notes?: string | null
}): Promise<DressReservation> {
  const { data, error } = await supabase
    .from('dress_reservations')
    .insert({ ...input, status: 'active' })
    .select()
    .single()
  if (error) throw error
  await updateDressStatus(input.dress_id, 'reserved')
  return data
}

export async function returnDress(
  reservationId: string,
  dressId: string,
  opts: { status: 'returned' | 'damaged'; damage_compensation?: number; notes?: string }
): Promise<void> {
  const { error } = await supabase
    .from('dress_reservations')
    .update({
      status: opts.status,
      damage_compensation: opts.damage_compensation ?? 0,
      notes: opts.notes ?? null,
    })
    .eq('id', reservationId)
  if (error) throw error
  if (opts.status === 'damaged') {
    await updateDressStatus(dressId, 'maintenance')
  }
}

export async function fetchCleaningLogs(dressId: string): Promise<DressCleaningLog[]> {
  const { data, error } = await supabase
    .from('dress_cleaning_logs')
    .select('*, creator:profiles(full_name)')
    .eq('dress_id', dressId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function addCleaningLog(input: {
  dress_id: string
  reservation_id?: string | null
  notes?: string | null
}): Promise<void> {
  const { error } = await supabase.from('dress_cleaning_logs').insert(input)
  if (error) throw error
  await updateDressStatus(input.dress_id, 'available')
}
