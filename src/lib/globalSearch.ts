import { supabase } from './supabase'

export interface GlobalSearchResult {
  customers: { id: string; full_name: string; phone: string | null }[]
  orders: { id: string; order_number: string; customer_name: string | null }[]
}

export async function globalSearch(query: string): Promise<GlobalSearchResult> {
  const q = query.trim()
  if (q.length < 2) return { customers: [], orders: [] }

  const pattern = `%${q}%`

  const [custRes, orderRes] = await Promise.all([
    supabase
      .from('customers')
      .select('id, full_name, phone')
      .or(`full_name.ilike.${pattern},phone.ilike.${pattern},viber.ilike.${pattern},wechat.ilike.${pattern}`)
      .eq('is_active', true)
      .limit(6),
    supabase
      .from('orders')
      .select('id, order_number, customer:customers(full_name)')
      .ilike('order_number', pattern)
      .limit(6),
  ])

  return {
    customers: custRes.data ?? [],
    orders: (orderRes.data ?? []).map((o) => ({
      id: o.id,
      order_number: o.order_number,
      customer_name: (o.customer as { full_name?: string } | null)?.full_name ?? null,
    })),
  }
}

export interface DailyExportLine {
  kind: 'payment' | 'transaction'
  date: string
  type: string
  amount: number
  method: string
  reference: string
  customer: string
  note: string
}

export async function fetchDailyExportLines(date: string): Promise<DailyExportLine[]> {
  const [payments, transactions] = await Promise.all([
    supabase
      .from('order_payments')
      .select('payment_date, payment_type, amount, payment_method, payment_reference, notes, order:orders(order_number, customer:customers(full_name))')
      .eq('payment_date', date)
      .order('created_at'),
    supabase
      .from('finance_transactions')
      .select('transaction_date, transaction_type, amount, payment_method, notes, order:orders(order_number), customer:customers(full_name)')
      .eq('transaction_date', date)
      .order('created_at'),
  ])

  const lines: DailyExportLine[] = [
    ...(payments.data ?? []).map((p) => ({
      kind: 'payment' as const,
      date: p.payment_date,
      type: p.payment_type ?? 'balance',
      amount: Number(p.amount),
      method: p.payment_method ?? 'cash',
      reference: (p.order as { order_number?: string } | null)?.order_number ?? '—',
      customer: (p.order as { customer?: { full_name?: string } } | null)?.customer?.full_name ?? '—',
      note: [p.payment_reference, p.notes].filter(Boolean).join(' · ') || '—',
    })),
    ...(transactions.data ?? []).map((tx) => ({
      kind: 'transaction' as const,
      date: tx.transaction_date,
      type: tx.transaction_type,
      amount: Number(tx.amount),
      method: tx.payment_method,
      reference: (tx.order as { order_number?: string } | null)?.order_number ?? '—',
      customer: (tx.customer as { full_name?: string } | null)?.full_name ?? '—',
      note: tx.notes ?? '—',
    })),
  ]

  return lines.sort((a, b) => b.date.localeCompare(a.date))
}
