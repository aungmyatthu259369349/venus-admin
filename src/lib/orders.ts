import { supabase } from './supabase'
import { addOrderPayment, type PaymentInput } from './finance'
import type { Order, OrderEditLog, OrderPayment, OrderStatus } from '../types/business'

export type OrderInput = {
  customer_id: string
  package_id?: string | null
  package_name: string
  total_amount: number
  paid_amount?: number
  order_status?: OrderStatus
  shoot_date?: string | null
  photographer_id?: string | null
  makeup_artist_id?: string | null
  editor_id?: string | null
  dress_info?: string | null
  contract_url?: string | null
  contract_file_name?: string | null
  edit_progress_notes?: string | null
  delivery_status?: string
  notes?: string | null
}

export async function fetchOrders(search?: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, customer:customers(full_name, phone)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return filterOrders((data ?? []) as Order[], search)
}

function filterOrders(orders: Order[], search?: string): Order[] {
  if (!search?.trim()) return orders
  const s = search.trim().toLowerCase()
  return orders.filter(
    (o) =>
      o.order_number.toLowerCase().includes(s) ||
      o.customer?.full_name?.toLowerCase().includes(s) ||
      o.package_name.toLowerCase().includes(s)
  )
}

export async function fetchOrderById(id: string): Promise<Order | null> {
  const { data } = await supabase
    .from('orders')
    .select('*, customer:customers(full_name, phone)')
    .eq('id', id)
    .single()
  return data as Order | null
}

export async function createOrder(input: OrderInput): Promise<Order> {
  const { data, error } = await supabase
    .from('orders')
    .insert({
      order_number: '',
      ...input,
      paid_amount: input.paid_amount ?? 0,
      order_status: input.order_status ?? 'pending_confirm',
      delivery_status: input.delivery_status ?? 'pending',
    })
    .select('*, customer:customers(full_name, phone)')
    .single()
  if (error) throw error
  return data as Order
}

export async function updateOrder(id: string, input: Partial<OrderInput>): Promise<void> {
  const { error } = await supabase.from('orders').update(input).eq('id', id)
  if (error) throw error
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await updateOrder(id, { order_status: status })
}

export async function addPayment(input: PaymentInput): Promise<void> {
  await addOrderPayment(input)
}

export async function fetchPayments(orderId: string): Promise<OrderPayment[]> {
  const { data } = await supabase
    .from('order_payments')
    .select('*')
    .eq('order_id', orderId)
    .order('payment_date', { ascending: false })
  return data ?? []
}

export async function fetchEditLogs(orderId: string): Promise<OrderEditLog[]> {
  const { data } = await supabase
    .from('order_edit_logs')
    .select('*, creator:profiles(full_name)')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
  return (data ?? []) as OrderEditLog[]
}

export async function addEditLog(orderId: string, stage: string, notes?: string): Promise<void> {
  const { error } = await supabase.from('order_edit_logs').insert({
    order_id: orderId,
    stage,
    notes: notes ?? null,
  })
  if (error) throw error
}

export function unpaidAmount(order: Order): number {
  return Math.max(0, Number(order.total_amount) - Number(order.paid_amount))
}
