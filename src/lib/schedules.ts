import { supabase } from './supabase'
import type { RescheduleLog, Schedule, Studio } from '../types/business'

export type ScheduleInput = {
  customer_id: string
  order_id?: string | null
  scheduled_date: string
  scheduled_time?: string | null
  end_time?: string | null
  photographer_id?: string | null
  makeup_artist_id?: string | null
  studio_id?: string | null
  location_type?: 'studio' | 'outdoor'
  status?: string
  notes?: string | null
}

const SELECT = `*, customer:customers(full_name, phone, viber, whatsapp), order:orders(order_number),
  photographer:profiles!appointments_photographer_id_fkey(full_name),
  makeup_artist:profiles!appointments_makeup_artist_id_fkey(full_name),
  studio:studios(name)`

export async function fetchSchedules(month: string): Promise<Schedule[]> {
  const start = `${month}-01`
  const end = monthEnd(month)
  const { data, error } = await supabase
    .from('appointments')
    .select(SELECT)
    .gte('scheduled_date', start)
    .lte('scheduled_date', end)
    .order('scheduled_date')
  if (error) {
    const { data: fb, error: e2 } = await supabase
      .from('appointments')
      .select('*, customer:customers(full_name, phone, viber, whatsapp), order:orders(order_number), studio:studios(name)')
      .gte('scheduled_date', start)
      .lte('scheduled_date', end)
    if (e2) throw e2
    return (fb ?? []) as Schedule[]
  }
  return (data ?? []) as Schedule[]
}

function monthEnd(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return `${ym}-${String(last).padStart(2, '0')}`
}

export async function fetchStudios(): Promise<Studio[]> {
  const { data } = await supabase.from('studios').select('*').eq('is_active', true)
  return data ?? []
}

export async function createSchedule(input: ScheduleInput): Promise<void> {
  const conflict = await checkConflict(input)
  if (conflict) throw new Error('schedule_conflict')
  const { error } = await supabase.from('appointments').insert({
    ...input,
    status: input.status ?? 'scheduled',
  })
  if (error) throw error
}

export async function updateSchedule(id: string, input: ScheduleInput, logReason?: string): Promise<void> {
  const { data: existing } = await supabase.from('appointments').select('*').eq('id', id).single()
  const conflict = await checkConflict(input, id)
  if (conflict) throw new Error('schedule_conflict')

  if (existing && logReason && (existing.scheduled_date !== input.scheduled_date || existing.scheduled_time !== input.scheduled_time)) {
    await supabase.from('schedule_reschedule_logs').insert({
      schedule_id: id,
      old_date: existing.scheduled_date,
      old_start: existing.scheduled_time,
      old_end: existing.end_time,
      new_date: input.scheduled_date,
      new_start: input.scheduled_time ?? null,
      new_end: input.end_time ?? null,
      reason: logReason,
    })
  }

  const { error } = await supabase.from('appointments').update(input).eq('id', id)
  if (error) throw error
}

async function checkConflict(input: ScheduleInput, excludeId?: string): Promise<boolean> {
  if (!input.scheduled_time) return false
  const { data, error } = await supabase.rpc('check_schedule_conflict', {
    p_date: input.scheduled_date,
    p_start: input.scheduled_time,
    p_end: input.end_time ?? input.scheduled_time,
    p_photographer_id: input.photographer_id ?? null,
    p_makeup_id: input.makeup_artist_id ?? null,
    p_studio_id: input.studio_id ?? null,
    p_exclude_id: excludeId ?? null,
  })
  if (error) return false
  return !!data
}

export async function fetchRescheduleLogs(scheduleId: string): Promise<RescheduleLog[]> {
  const { data } = await supabase
    .from('schedule_reschedule_logs')
    .select('*')
    .eq('schedule_id', scheduleId)
    .order('created_at', { ascending: false })
  return data ?? []
}

export function filterSchedules(
  schedules: Schedule[],
  filters: { photographerId?: string; makeupId?: string; studioId?: string; date?: string }
): Schedule[] {
  return schedules.filter((s) => {
    if (filters.date && s.scheduled_date !== filters.date) return false
    if (filters.photographerId && s.photographer_id !== filters.photographerId) return false
    if (filters.makeupId && s.makeup_artist_id !== filters.makeupId) return false
    if (filters.studioId && s.studio_id !== filters.studioId) return false
    return true
  })
}
