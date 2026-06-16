import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, Wallet, Receipt, Download, FileText } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { PERMISSIONS } from '../../config/permissions'
import { supabase } from '../../lib/supabase'
import {
  fetchPaymentsPage, fetchTransactionsPage, addOrderPayment, addFinanceTransaction,
  fetchDailyReport, fetchMonthlyReport, fetchDailyMethodBreakdown,
} from '../../lib/finance'
import { fetchExpenses, createExpense, type Expense } from '../../lib/expenses'
import { formatMoney } from '../../lib/dashboard'
import { formatLoadError } from '../../lib/network'
import { Pagination } from '../../components/ui/Pagination'
import { useClientPagination, PAGE_SIZE as CLIENT_PAGE_SIZE } from '../../hooks/useClientPagination'
import {
  FormModal, FormModalBody, FormField, FormFooter, inputCls, selectCls, inputDateCls, inputMonthCls,
} from '../../components/ui/FormModal'
import { getPaymentMethodLabel, getPaymentTypeLabel } from '../../i18n/helpers'
import {
  PageShell, PageHeader, BtnPrimary, AlertBanner, TabBar,
  DataPanel, TableLoading, TableEmpty, BtnSecondary, FilterBar, FilterField,
} from '../../components/ui/PageUI'
import { fetchDailyExportLines } from '../../lib/globalSearch'
import { exportDailyReportCsv, printDailyReportPdf } from '../../lib/exportDailyReport'
import { fetchShopSettings } from '../../lib/shopSettings'
import { PAYMENT_METHODS, PAYMENT_TYPES, type FinanceTransaction, type OrderPayment, type PaymentMethod, type DailyMethodBreakdown } from '../../types/business'

const PAGE_SIZE = 30

type Tab = 'records' | 'daily' | 'monthly'
export type FinanceSection = 'payments' | 'expenses'

export function FinancePage({ section = 'payments' }: { section?: FinanceSection }) {
  const { t, i18n } = useTranslation()
  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'zh-CN'
  const { hasPermission } = useAuth()
  const [tab, setTab] = useState<Tab>('records')
  const [payments, setPayments] = useState<OrderPayment[]>([])
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([])
  const [paymentsTotal, setPaymentsTotal] = useState(0)
  const [transactionsTotal, setTransactionsTotal] = useState(0)
  const [recordsPage, setRecordsPage] = useState(1)
  const [dailyReport, setDailyReport] = useState<Awaited<ReturnType<typeof fetchDailyReport>> | null>(null)
  const [methodBreakdown, setMethodBreakdown] = useState<DailyMethodBreakdown | null>(null)
  const [monthlyReport, setMonthlyReport] = useState<Awaited<ReturnType<typeof fetchMonthlyReport>> | null>(null)
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10))
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [showAddExpense, setShowAddExpense] = useState(false)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [exporting, setExporting] = useState(false)
  const canEdit = hasPermission(PERMISSIONS.FINANCE_EDIT)
  const { page: expensePage, setPage: setExpensePage, paged: pagedExpenses, totalPages: expenseTotalPages, total: expenseTotal, pageSize: expensePageSize } = useClientPagination(expenses, CLIENT_PAGE_SIZE)

  const loadExpenses = async () => {
    setLoading(true)
    setExpenses(await fetchExpenses())
    setLoading(false)
  }

  const loadRecords = async () => {
    setLoading(true)
    setError('')
    try {
      const [p, tx] = await Promise.all([
        fetchPaymentsPage(recordsPage, PAGE_SIZE),
        fetchTransactionsPage(recordsPage, PAGE_SIZE),
      ])
      setPayments(p.data)
      setPaymentsTotal(p.total)
      setTransactions(tx.data)
      setTransactionsTotal(tx.total)
    } catch (err) {
      setError(formatLoadError(err, t))
    } finally {
      setLoading(false)
    }
  }

  const loadDaily = async () => {
    try {
      const [report, breakdown] = await Promise.all([
        fetchDailyReport(reportDate),
        fetchDailyMethodBreakdown(reportDate),
      ])
      setDailyReport(report)
      setMethodBreakdown(breakdown)
    } catch (err) {
      setError(formatLoadError(err, t))
    }
  }

  const loadMonthly = async () => {
    const [y, m] = reportMonth.split('-').map(Number)
    setMonthlyReport(await fetchMonthlyReport(y, m))
  }

  useEffect(() => {
    if (section === 'expenses') loadExpenses()
    else if (tab === 'records') loadRecords()
    else if (tab === 'daily') loadDaily()
    else loadMonthly()
  }, [section, tab, reportDate, reportMonth, recordsPage])

  const exportLabels = {
    title: t('finance.dailyReport'),
    date: t('finance.date'),
    summary: t('finance.exportSummary'),
    orderPayments: t('finance.orderPayments'),
    otherIncome: t('finance.otherIncome'),
    refundsExpenses: t('finance.refundsExpenses'),
    netTotal: t('finance.netTotal'),
    cash: t('finance.dailyCash'),
    transfer: t('finance.dailyTransfer'),
    total: t('finance.dailyTotal'),
    detailTitle: t('finance.exportDetail'),
    colType: t('finance.type'),
    colAmount: t('finance.amount'),
    colMethod: t('finance.method'),
    colReference: t('finance.reference'),
    colCustomer: t('orders.customer'),
    colNote: t('common.notes'),
  }

  const handleExportCsv = async () => {
    if (!dailyReport || !methodBreakdown) return
    setExporting(true)
    const lines = await fetchDailyExportLines(reportDate)
    exportDailyReportCsv(reportDate, dailyReport, methodBreakdown, lines, exportLabels, (n) => formatMoney(n, locale))
    setExporting(false)
  }

  const handleExportPdf = async () => {
    if (!dailyReport || !methodBreakdown) return
    setExporting(true)
    const [lines, shop] = await Promise.all([
      fetchDailyExportLines(reportDate),
      fetchShopSettings(),
    ])
    printDailyReportPdf(reportDate, dailyReport, methodBreakdown, lines, exportLabels, (n) => formatMoney(n, locale), shop.shop_name ?? undefined)
    setExporting(false)
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'records', label: t('finance.records') },
    { key: 'daily', label: t('finance.dailyReport') },
    { key: 'monthly', label: t('finance.monthlyReport') },
  ]

  const sectionNav = <FinanceSectionNav active={section} />

  if (section === 'expenses') {
    return (
      <PageShell>
        {sectionNav}
        <PageHeader
          title={t('finance.title')}
          subtitle={t('finance.expenses')}
          action={canEdit && (
            <BtnPrimary icon={Plus} onClick={() => setShowAddExpense(true)}>
              {t('finance.addExpense')}
            </BtnPrimary>
          )}
        />
        <DataPanel>
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('finance.date')}</th>
                <th>{t('finance.category')}</th>
                <th>{t('finance.amount')}</th>
                <th>{t('finance.method')}</th>
                <th>{t('finance.description')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableLoading colSpan={5} message={t('common.loading')} />
              ) : expenses.length === 0 ? (
                <TableEmpty colSpan={5} message={t('finance.emptyExpenses')} />
              ) : pagedExpenses.map((e) => (
                <tr key={e.id}>
                  <td>{e.expense_date}</td>
                  <td>{e.category}</td>
                  <td className="font-medium text-red-600">{formatMoney(Number(e.amount), locale)}</td>
                  <td>{getPaymentMethodLabel(t, e.payment_method)}</td>
                  <td>{e.description ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={expensePage} totalPages={expenseTotalPages} total={expenseTotal} pageSize={expensePageSize} onPageChange={setExpensePage} />
        </DataPanel>
        {showAddExpense && <AddExpenseModal onClose={() => setShowAddExpense(false)} onSaved={loadExpenses} />}
      </PageShell>
    )
  }

  const allRecords = [
    ...payments.map((p) => ({
      id: p.id,
      date: p.payment_date,
      type: p.payment_type ?? 'balance',
      amount: Number(p.amount),
      method: p.payment_method ?? 'cash',
      ref: p.order?.order_number ?? '—',
      customer: p.order?.customer?.full_name,
      note: p.payment_reference,
    })),
    ...transactions.map((tx) => ({
      id: tx.id,
      date: tx.transaction_date,
      type: tx.transaction_type,
      amount: Number(tx.amount),
      method: tx.payment_method,
      ref: tx.order?.order_number ?? tx.customer?.full_name ?? '—',
      customer: tx.customer?.full_name,
      note: tx.notes,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date))

  const recordsTotal = paymentsTotal + transactionsTotal
  const recordsTotalPages = Math.max(1, Math.ceil(recordsTotal / PAGE_SIZE))

  return (
    <PageShell>
      {sectionNav}
      <PageHeader
        title={t('finance.title')}
        subtitle={t('finance.paymentsSubtitle')}
        action={canEdit && tab === 'records' && (
          <BtnPrimary icon={Plus} onClick={() => setShowAdd(true)}>
            {t('finance.addRecord')}
          </BtnPrimary>
        )}
      />

      {error && tab !== 'records' && <AlertBanner variant="error">{error}</AlertBanner>}
      {tab === 'records' && error && <AlertBanner variant="error">{error}</AlertBanner>}

      <TabBar tabs={tabs} active={tab} onChange={setTab} />

      {tab === 'records' && (
        <DataPanel>
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('finance.date')}</th>
                <th>{t('finance.type')}</th>
                <th>{t('finance.amount')}</th>
                <th>{t('finance.method')}</th>
                <th>{t('finance.reference')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableLoading colSpan={5} message={t('common.loading')} />
              ) : allRecords.length === 0 ? (
                <TableEmpty colSpan={5} message={t('finance.empty')} />
              ) : allRecords.map((r) => (
                <tr key={r.id}>
                  <td>{r.date}</td>
                  <td>{getPaymentTypeLabel(t, r.type)}</td>
                  <td className={`font-medium ${r.amount < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                    {formatMoney(r.amount, locale)}
                  </td>
                  <td>{getPaymentMethodLabel(t, r.method)}</td>
                  <td>
                    {r.ref}
                    {r.customer && <span className="ml-1 text-xs text-slate-400">{r.customer}</span>}
                    {r.note && <span className="ml-1 block text-xs text-slate-400">{r.note}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={recordsPage}
            totalPages={recordsTotalPages}
            total={recordsTotal}
            pageSize={PAGE_SIZE}
            onPageChange={setRecordsPage}
          />
        </DataPanel>
      )}

      {tab === 'daily' && (
        <div className="card-elevated p-6">
          <FilterBar inline>
            <FilterField label={t('finance.date')}>
              <input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className={inputDateCls} />
            </FilterField>
            {dailyReport && methodBreakdown && (
              <>
                <BtnSecondary onClick={handleExportCsv} disabled={exporting}>
                  <span className="inline-flex items-center gap-1.5">
                    <Download className="h-4 w-4" />
                    {t('finance.exportCsv')}
                  </span>
                </BtnSecondary>
                <BtnSecondary onClick={handleExportPdf} disabled={exporting}>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-4 w-4" />
                    {t('finance.exportPdf')}
                  </span>
                </BtnSecondary>
              </>
            )}
          </FilterBar>
          {dailyReport && (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ReportCard label={t('finance.orderPayments')} value={formatMoney(dailyReport.order_payments, locale)} />
                <ReportCard label={t('finance.otherIncome')} value={formatMoney(dailyReport.other_income, locale)} />
                <ReportCard label={t('finance.refundsExpenses')} value={formatMoney(dailyReport.refunds_expenses, locale)} />
                <ReportCard label={t('finance.netTotal')} value={formatMoney(dailyReport.net_total, locale)} highlight />
              </div>
              {methodBreakdown && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-slate-600">{t('finance.dailyMethodBreakdown')}</h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-3">
                    <ReportCard label={t('finance.dailyCash')} value={formatMoney(methodBreakdown.cash, locale)} />
                    <ReportCard label={t('finance.dailyTransfer')} value={formatMoney(methodBreakdown.transfer, locale)} />
                    <ReportCard label={t('finance.dailyTotal')} value={formatMoney(methodBreakdown.total, locale)} highlight />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'monthly' && (
        <div className="card-elevated p-6">
          <FilterField label={t('finance.reportMonth')}>
            <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className={inputMonthCls} />
          </FilterField>
          {monthlyReport && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ReportCard label={t('finance.orderPayments')} value={formatMoney(monthlyReport.order_payments, locale)} />
              <ReportCard label={t('finance.otherIncome')} value={formatMoney(monthlyReport.other_income, locale)} />
              <ReportCard label={t('finance.refundsExpenses')} value={formatMoney(monthlyReport.refunds_expenses, locale)} />
              <ReportCard label={t('finance.netTotal')} value={formatMoney(monthlyReport.net_total, locale)} highlight />
            </div>
          )}
        </div>
      )}

      {showAdd && <AddRecordModal onClose={() => setShowAdd(false)} onSaved={loadRecords} />}
    </PageShell>
  )
}

function FinanceSectionNav({ active: _active }: { active: FinanceSection }) {
  const { t } = useTranslation()
  const items = [
    { key: 'payments' as const, path: '/finance/payments', label: t('finance.paymentsTab') },
    { key: 'expenses' as const, path: '/finance/expenses', label: t('finance.expensesTab') },
  ]
  return (
    <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
      {items.map((item) => (
        <NavLink
          key={item.key}
          to={item.path}
          className={({ isActive }) => (isActive ? 'tab-active' : 'tab-inactive')}
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  )
}

function ReportCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`card-elevated p-4 ${highlight ? 'border-brand-200 bg-brand-soft' : ''}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${highlight ? 'text-brand' : ''}`}>{value}</p>
    </div>
  )
}

function AddExpenseModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    category: 'other',
    amount: '',
    expense_date: new Date().toISOString().slice(0, 10),
    payment_method: 'cash' as PaymentMethod,
    description: '',
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await createExpense({
      category: form.category,
      amount: Number(form.amount),
      expense_date: form.expense_date,
      payment_method: form.payment_method,
      description: form.description || null,
    })
    onSaved()
    onClose()
  }

  return (
    <FormModal title={t('finance.addExpense')} icon={Receipt} onClose={onClose} onSubmit={submit}>
      <FormModalBody>
        <FormField label={t('finance.category')}>
          <input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className={inputCls} />
        </FormField>
        <FormField label={t('finance.amount')} required>
          <input type="number" min="0" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required className={inputCls} />
        </FormField>
        <FormField label={t('finance.date')}>
          <input type="date" value={form.expense_date} onChange={(e) => setForm((f) => ({ ...f, expense_date: e.target.value }))} className={inputCls} />
        </FormField>
        <FormField label={t('finance.method')}>
          <select value={form.payment_method} onChange={(e) => setForm((f) => ({ ...f, payment_method: e.target.value as PaymentMethod }))} className={selectCls}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{getPaymentMethodLabel(t, m)}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t('finance.description')}>
          <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputCls} rows={2} />
        </FormField>
      </FormModalBody>
      <FormFooter onClose={onClose} />
    </FormModal>
  )
}

function AddRecordModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation()
  const [orders, setOrders] = useState<{ id: string; order_number: string }[]>([])
  const [staff, setStaff] = useState<{ id: string; full_name: string }[]>([])
  const [form, setForm] = useState({
    recordKind: 'order' as 'order' | 'other',
    order_id: '',
    payment_type: 'deposit' as 'deposit' | 'balance',
    transaction_type: 'refund' as 'refund' | 'dress_deposit' | 'dress_damage' | 'commission' | 'other',
    amount: '',
    payment_method: 'cash' as PaymentMethod,
    payment_reference: '',
    staff_id: '',
    notes: '',
  })

  useEffect(() => {
    Promise.all([
      supabase.from('orders').select('id, order_number').order('created_at', { ascending: false }).limit(50),
      supabase.from('profiles').select('id, full_name').eq('is_active', true),
    ]).then(([oRes, sRes]) => {
      setOrders(oRes.data ?? [])
      setStaff(sRes.data ?? [])
    })
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.recordKind === 'order') {
      await addOrderPayment({
        order_id: form.order_id,
        amount: Number(form.amount),
        payment_type: form.payment_type,
        payment_method: form.payment_method,
        payment_reference: form.payment_reference || null,
        notes: form.notes || null,
      })
    } else {
      await addFinanceTransaction({
        transaction_type: form.transaction_type,
        amount: Number(form.amount),
        payment_method: form.payment_method,
        order_id: form.order_id || null,
        staff_id: form.transaction_type === 'commission' ? form.staff_id || null : null,
        notes: form.notes || null,
      })
    }
    onSaved()
    onClose()
  }

  return (
    <FormModal title={t('finance.addRecord')} icon={Wallet} onClose={onClose} onSubmit={submit} maxWidth="md">
      <FormModalBody>
        <FormField label={t('finance.recordKind')}>
          <select value={form.recordKind} onChange={(e) => setForm((f) => ({ ...f, recordKind: e.target.value as 'order' | 'other' }))} className={selectCls}>
            <option value="order">{t('finance.orderPayment')}</option>
            <option value="other">{t('finance.otherTransaction')}</option>
          </select>
        </FormField>
        {form.recordKind === 'order' ? (
          <>
            <FormField label={t('finance.order')} required>
              <select value={form.order_id} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} required className={selectCls}>
                <option value="">{t('common.select')}</option>
                {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}
              </select>
            </FormField>
            <FormField label={t('finance.type')}>
              <select value={form.payment_type} onChange={(e) => setForm((f) => ({ ...f, payment_type: e.target.value as 'deposit' | 'balance' }))} className={selectCls}>
                <option value="deposit">{t('finance.type_deposit')}</option>
                <option value="balance">{t('finance.type_balance')}</option>
              </select>
            </FormField>
          </>
        ) : (
          <>
            <FormField label={t('finance.type')}>
              <select value={form.transaction_type} onChange={(e) => setForm((f) => ({ ...f, transaction_type: e.target.value as typeof form.transaction_type }))} className={selectCls}>
                {PAYMENT_TYPES.filter((pt) => !['deposit', 'balance'].includes(pt)).map((pt) => (
                  <option key={pt} value={pt}>{getPaymentTypeLabel(t, pt)}</option>
                ))}
              </select>
            </FormField>
            {form.transaction_type === 'commission' && (
              <FormField label={t('finance.staff')}>
                <select value={form.staff_id} onChange={(e) => setForm((f) => ({ ...f, staff_id: e.target.value }))} className={selectCls}>
                  <option value="">{t('common.select')}</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </FormField>
            )}
          </>
        )}
        <FormField label={t('finance.amount')} required>
          <input type="number" min="0" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required className={inputCls} />
        </FormField>
        <FormField label={t('finance.method')} required>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setForm((f) => ({ ...f, payment_method: m }))}
                className={`rounded-lg border-2 py-2 text-sm font-medium ${
                  form.payment_method === m ? 'border-brand-500 bg-brand-soft text-brand' : 'border-slate-200'
                }`}
              >
                {getPaymentMethodLabel(t, m)}
              </button>
            ))}
          </div>
        </FormField>
        {form.recordKind === 'order' && form.payment_method !== 'cash' && (
          <FormField label={t('orders.transferReference')} hint={t('orders.transferReferenceHint')}>
            <input
              value={form.payment_reference}
              onChange={(e) => setForm((f) => ({ ...f, payment_reference: e.target.value }))}
              placeholder={t('orders.transferReferenceHint')}
              className={inputCls}
            />
          </FormField>
        )}
        <FormField label={t('common.notes')}>
          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} rows={2} />
        </FormField>
      </FormModalBody>
      <FormFooter onClose={onClose} />
    </FormModal>
  )
}
