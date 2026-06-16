import { supabase } from './supabase'
import type { Coupon, CustomerReminder, Promotion, ReminderType, SourceStat } from '../types/business'

export async function fetchPromotions(): Promise<Promotion[]> {
  const { data, error } = await supabase.from('promotions').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createPromotion(input: Partial<Promotion>): Promise<Promotion> {
  const { data, error } = await supabase.from('promotions').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updatePromotion(id: string, input: Partial<Promotion>): Promise<void> {
  const { error } = await supabase.from('promotions').update(input).eq('id', id)
  if (error) throw error
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const { data, error } = await supabase
    .from('coupons')
    .select('*, promotion:promotions(title)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createCoupon(input: Partial<Coupon>): Promise<Coupon> {
  const { data, error } = await supabase.from('coupons').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateCoupon(id: string, input: Partial<Coupon>): Promise<void> {
  const { error } = await supabase.from('coupons').update(input).eq('id', id)
  if (error) throw error
}

export async function fetchReminders(): Promise<CustomerReminder[]> {
  const { data, error } = await supabase
    .from('customer_reminders')
    .select('*, customer:customers(full_name, phone)')
    .order('reminder_date', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function createReminder(input: {
  customer_id: string
  reminder_type: ReminderType
  reminder_date: string
  notes?: string | null
}): Promise<void> {
  const { error } = await supabase.from('customer_reminders').insert(input)
  if (error) throw error
}

export async function toggleReminderDone(id: string, isDone: boolean): Promise<void> {
  const { error } = await supabase.from('customer_reminders').update({ is_done: isDone }).eq('id', id)
  if (error) throw error
}

export async function fetchSourceStats(): Promise<SourceStat[]> {
  const { data, error } = await supabase.rpc('get_customer_source_stats')
  if (error) throw error
  return (data ?? []).map((r: { source: string; customer_count: number }) => ({
    source: r.source,
    customer_count: Number(r.customer_count),
  }))
}

export async function fetchUpcomingBirthdays(): Promise<{ id: string; full_name: string; birthday: string }[]> {
  const { data } = await supabase
    .from('customers')
    .select('id, full_name, birthday')
    .eq('is_active', true)
    .not('birthday', 'is', null)
  const today = new Date()
  return (data ?? []).filter((c) => {
    if (!c.birthday) return false
    const b = new Date(c.birthday)
    return b.getMonth() === today.getMonth()
  }) as { id: string; full_name: string; birthday: string }[]
}
