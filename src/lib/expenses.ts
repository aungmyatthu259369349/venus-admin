import { supabase } from './supabase'
import type { PaymentMethod } from '../types/business'

export interface Expense {
  id: string
  category: string
  amount: number
  expense_date: string
  payment_method: PaymentMethod
  description: string | null
  created_by: string | null
  created_at: string
}

export type ExpenseInput = {
  category?: string
  amount: number
  expense_date?: string
  payment_method: PaymentMethod
  description?: string | null
}

export async function fetchExpenses(): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('expense_date', { ascending: false })
    .limit(200)
  if (error) throw error
  return data ?? []
}

export async function createExpense(input: ExpenseInput): Promise<Expense> {
  const { data, error } = await supabase.from('expenses').insert(input).select().single()
  if (error) throw error
  return data
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) throw error
}
