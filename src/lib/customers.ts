import { supabase } from './supabase'
import type { Customer, CustomerFollowUp, ContactChannel } from '../types/business'

export type CustomerInput = Omit<Customer, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'is_active'> & {
  is_active?: boolean
}

export async function fetchCustomers(search?: string): Promise<Customer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  const list = data ?? []
  if (!search?.trim()) return list
  const s = search.trim().toLowerCase()
  return list.filter(
    (c) =>
      c.full_name.toLowerCase().includes(s) ||
      (c.phone?.toLowerCase().includes(s) ?? false) ||
      (c.wechat?.toLowerCase().includes(s) ?? false) ||
      (c.whatsapp?.toLowerCase().includes(s) ?? false) ||
      (c.viber?.toLowerCase().includes(s) ?? false)
  )
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .insert({ ...input, is_active: input.is_active ?? true })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function fetchCustomerById(id: string): Promise<Customer | null> {
  const { data, error } = await supabase.from('customers').select('*').eq('id', id).single()
  if (error) return null
  return data
}

export async function updateCustomer(id: string, input: Partial<CustomerInput>): Promise<void> {
  const { error } = await supabase.from('customers').update(input).eq('id', id)
  if (error) throw error
}

export async function toggleCustomerActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.from('customers').update({ is_active: isActive }).eq('id', id)
  if (error) throw error
}

export async function deleteCustomer(id: string): Promise<void> {
  const { error } = await supabase.from('customers').delete().eq('id', id)
  if (error) throw error
}

export async function fetchCustomerOrders(customerId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, package_name, total_amount, paid_amount, order_status, shoot_date, created_at')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function fetchFollowUps(customerId: string): Promise<CustomerFollowUp[]> {
  const { data, error } = await supabase
    .from('customer_follow_ups')
    .select('*, creator:profiles(full_name)')
    .eq('customer_id', customerId)
    .order('follow_up_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as CustomerFollowUp[]
}

export async function addFollowUp(customerId: string, content: string, contactChannel?: ContactChannel): Promise<void> {
  const { error } = await supabase.from('customer_follow_ups').insert({
    customer_id: customerId,
    content,
    contact_channel: contactChannel ?? null,
  })
  if (error) throw error
}
