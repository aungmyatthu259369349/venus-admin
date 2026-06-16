import { supabase } from './supabase'
import type { FinanceReport, FinanceTransaction, OrderPayment, PaymentMethod, PaymentType, DailyMethodBreakdown } from '../types/business'

export type FinanceTxInput = {
  transaction_type: 'refund' | 'dress_deposit' | 'dress_damage' | 'commission' | 'other'
  amount: number
  payment_method: PaymentMethod
  transaction_date?: string
  order_id?: string | null
  customer_id?: string | null
  staff_id?: string | null
  dress_reservation_id?: string | null
  notes?: string | null
}

export type PaymentInput = {
  order_id: string
  amount: number
  payment_type: 'deposit' | 'balance'
  payment_method: PaymentMethod
  payment_date?: string
  payment_reference?: string | null
  notes?: string | null
}

const PAGE_SIZE_DEFAULT = 30

export async function fetchAllPayments(limit = 50): Promise<OrderPayment[]> {
  const { data, error } = await supabase
    .from('order_payments')
    .select('*, order:orders(order_number, customer:customers(full_name))')
    .order('payment_date', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data ?? []
}

export async function fetchPaymentsPage(page: number, pageSize = PAGE_SIZE_DEFAULT): Promise<{ data: OrderPayment[]; total: number }> {
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data, error, count } = await supabase
    .from('order_payments')
    .select('*, order:orders(order_number, customer:customers(full_name))', { count: 'exact' })
    .order('payment_date', { ascending: false })
    .range(from, to)
  if (error) throw error
  return { data: data ?? [], total: count ?? 0 }
}

export async function fetchFinanceTransactions(limit = 50): Promise<FinanceTransaction[]> {
  const { data, error } = await supabase
    .from('finance_transactions')
    .select('*, order:orders(order_number), customer:customers(full_name), staff:profiles(full_name)')
    .order('transaction_date', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data ?? []
}

export async function fetchTransactionsPage(page: number, pageSize = PAGE_SIZE_DEFAULT): Promise<{ data: FinanceTransaction[]; total: number }> {
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data, error, count } = await supabase
    .from('finance_transactions')
    .select('*, order:orders(order_number), customer:customers(full_name), staff:profiles(full_name)', { count: 'exact' })
    .order('transaction_date', { ascending: false })
    .range(from, to)
  if (error) throw error
  return { data: data ?? [], total: count ?? 0 }
}

export async function addOrderPayment(input: PaymentInput): Promise<void> {
  const { error } = await supabase.from('order_payments').insert({
    order_id: input.order_id,
    amount: input.amount,
    payment_type: input.payment_type,
    payment_method: input.payment_method,
    payment_date: input.payment_date ?? new Date().toISOString().slice(0, 10),
    payment_reference: input.payment_reference ?? null,
    notes: input.notes ?? null,
  })
  if (error) throw error

  const { data: order } = await supabase.from('orders').select('paid_amount').eq('id', input.order_id).single()
  if (order) {
    await supabase.from('orders').update({
      paid_amount: Number(order.paid_amount) + input.amount,
    }).eq('id', input.order_id)
  }
}

export async function addFinanceTransaction(input: FinanceTxInput): Promise<void> {
  const amount = input.transaction_type === 'refund' ? -Math.abs(input.amount) : Math.abs(input.amount)
  const { error } = await supabase.from('finance_transactions').insert({
    ...input,
    amount,
    transaction_date: input.transaction_date ?? new Date().toISOString().slice(0, 10),
  })
  if (error) throw error
}

export async function fetchDailyReport(date?: string): Promise<FinanceReport> {
  const { data, error } = await supabase.rpc('get_finance_daily_report', {
    p_date: date ?? new Date().toISOString().slice(0, 10),
  })
  if (error) throw error
  return data as FinanceReport
}

export async function fetchMonthlyReport(year: number, month: number): Promise<FinanceReport> {
  const { data, error } = await supabase.rpc('get_finance_monthly_report', { p_year: year, p_month: month })
  if (error) throw error
  return data as FinanceReport
}

export async function fetchDailyMethodBreakdown(date: string): Promise<DailyMethodBreakdown> {
  const { data, error } = await supabase
    .from('order_payments')
    .select('amount, payment_method')
    .eq('payment_date', date)
  if (error) throw error

  let cash = 0
  let transfer = 0
  for (const row of data ?? []) {
    const amt = Number(row.amount)
    if (row.payment_method === 'cash') cash += amt
    else transfer += amt
  }
  return { cash, transfer, total: cash + transfer }
}

export function getPaymentTypeLabelKey(type: PaymentType): string {
  return `finance.type_${type}`
}

export function getPaymentMethodLabelKey(method: PaymentMethod | string): string {
  return `finance.method_${method}`
}
