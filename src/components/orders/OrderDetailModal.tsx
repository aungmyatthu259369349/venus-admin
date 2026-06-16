import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X, Printer, Package } from 'lucide-react'
import {
  fetchPayments, fetchEditLogs, addPayment, addEditLog, updateOrder, unpaidAmount,
} from '../../lib/orders'
import { formatMoney } from '../../lib/dashboard'
import { printOrderReceipt } from '../../lib/printReceipt'
import { printPickupSlip } from '../../lib/printPickup'
import { fetchDeliveryTasks } from '../../lib/delivery'
import { getAllOrderStatuses, getOrderStatusLabel, getPaymentMethodLabel, getPaymentTypeLabel } from '../../i18n/helpers'
import { PaymentFormFields, emptyPaymentForm, type PaymentFormState } from './PaymentFormFields'
import type { Order, OrderEditLog, OrderPayment, OrderStatus } from '../../types/business'

interface OrderDetailModalProps {
  order: Order
  onClose: () => void
  onUpdated: () => void
}

export function OrderDetailModal({ order, onClose, onUpdated }: OrderDetailModalProps) {
  const { t, i18n } = useTranslation()
  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'my-MM'
  const [payments, setPayments] = useState<OrderPayment[]>([])
  const [editLogs, setEditLogs] = useState<OrderEditLog[]>([])
  const [status, setStatus] = useState<OrderStatus>(order.order_status)
  const [contractUrl, setContractUrl] = useState(order.contract_url ?? '')
  const [contractName, setContractName] = useState(order.contract_file_name ?? '')
  const [editNote, setEditNote] = useState('')
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>(emptyPaymentForm())
  const [deliveryStatus, setDeliveryStatus] = useState(order.delivery_status ?? 'pending')
  const [showPaymentForm, setShowPaymentForm] = useState(false)

  const load = async () => {
    setPayments(await fetchPayments(order.id))
    setEditLogs(await fetchEditLogs(order.id))
  }

  useEffect(() => { load() }, [order.id])

  const depositPaid = payments
    .filter((p) => p.payment_type === 'deposit')
    .reduce((s, p) => s + Number(p.amount), 0)
  const lastPayment = payments[0]

  const saveContract = async () => {
    await updateOrder(order.id, { contract_url: contractUrl || null, contract_file_name: contractName || null })
    onUpdated()
  }

  const saveStatus = async () => {
    await updateOrder(order.id, { order_status: status, delivery_status: deliveryStatus })
    onUpdated()
  }

  const handlePayment = async () => {
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) return
    await addPayment({
      order_id: order.id,
      amount: Number(paymentForm.amount),
      payment_type: paymentForm.payment_type,
      payment_method: paymentForm.payment_method,
      payment_reference: paymentForm.payment_reference || null,
      notes: paymentForm.notes || null,
    })
    setPaymentForm(emptyPaymentForm())
    setShowPaymentForm(false)
    load()
    onUpdated()
  }

  const handleEditLog = async () => {
    if (!editNote.trim()) return
    await addEditLog(order.id, getOrderStatusLabel(t, status), editNote.trim())
    await updateOrder(order.id, { edit_progress_notes: editNote.trim() })
    setEditNote('')
    load()
    onUpdated()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{order.order_number}</h2>
            <p className="text-sm text-slate-500">{order.customer?.full_name} · {order.package_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printOrderReceipt(order, payments, t, locale)}
              className="rounded-lg border px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              title={t('print.receipt')}
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={async () => {
                const tasks = await fetchDeliveryTasks()
                printPickupSlip(order, tasks.find((d) => d.order_id === order.id) ?? null, t, locale)
              }}
              className="rounded-lg border px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              title={t('print.pickupSlip')}
            >
              <Package className="h-4 w-4" />
            </button>
            <button type="button" onClick={onClose}><X className="h-5 w-5" /></button>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-xs text-slate-400">{t('orders.totalAmount')}</span>
              <p className="font-semibold">{formatMoney(Number(order.total_amount), locale)}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3">
              <span className="text-xs text-emerald-600">{t('orders.depositPaid')}</span>
              <p className="font-semibold text-emerald-700">{formatMoney(depositPaid, locale)}</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-3">
              <span className="text-xs text-amber-600">{t('orders.unpaidAmount')}</span>
              <p className="font-semibold text-amber-700">{formatMoney(unpaidAmount(order), locale)}</p>
            </div>
            <div className="rounded-lg bg-brand-soft p-3">
              <span className="text-xs text-brand">{t('orders.lastPaymentMethod')}</span>
              <p className="font-semibold text-brand">
                {lastPayment ? getPaymentMethodLabel(t, lastPayment.payment_method ?? 'cash') : t('common.dash')}
              </p>
            </div>
          </div>

          <div className="rounded-xl border p-4">
            <h3 className="font-medium">{t('orders.changeStatus')}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="rounded-lg border px-3 py-2 text-sm">
                {getAllOrderStatuses().map((s) => <option key={s} value={s}>{getOrderStatusLabel(t, s)}</option>)}
              </select>
              <select value={deliveryStatus} onChange={(e) => setDeliveryStatus(e.target.value as Order['delivery_status'])} className="rounded-lg border px-3 py-2 text-sm">
                <option value="pending">{t('orders.deliveryPending')}</option>
                <option value="in_progress">{t('orders.deliveryInProgress')}</option>
                <option value="delivered">{t('orders.deliveryDone')}</option>
              </select>
              <button type="button" onClick={saveStatus} className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white">{t('common.save')}</button>
            </div>
          </div>

          <div className="rounded-xl border-2 border-emerald-100 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-emerald-800">{t('orders.payments')}</h3>
              <button
                type="button"
                onClick={() => setShowPaymentForm(!showPaymentForm)}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white"
              >
                {t('orders.addPayment')}
              </button>
            </div>
            {showPaymentForm && (
              <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50/30 p-4">
                <PaymentFormFields form={paymentForm} onChange={(p) => setPaymentForm((f) => ({ ...f, ...p }))} />
                <button type="button" onClick={handlePayment} className="mt-3 w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white">
                  {t('common.confirm')}
                </button>
              </div>
            )}
            <div className="mt-3 space-y-2">
              {payments.length === 0 ? (
                <p className="text-sm text-slate-400">{t('common.noRecords')}</p>
              ) : payments.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <div>
                    <span className="font-medium">{formatMoney(Number(p.amount), locale)}</span>
                    <span className="ml-2 text-xs text-slate-500">{getPaymentTypeLabel(t, p.payment_type)}</span>
                    <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-xs text-brand">
                      {getPaymentMethodLabel(t, p.payment_method ?? 'cash')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {p.payment_date}
                    {p.payment_reference && <span className="ml-2">· {p.payment_reference}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border p-4">
            <h3 className="font-medium">{t('orders.contract')}</h3>
            <p className="mt-1 text-xs text-slate-500">{t('driveLink.uploadOnlyHint')}</p>
            <input value={contractName} onChange={(e) => setContractName(e.target.value)} placeholder={t('orders.contractFileName')} className="mt-2 w-full rounded-lg border px-3 py-2 text-sm" />
            <input value={contractUrl} onChange={(e) => setContractUrl(e.target.value)} placeholder={t('orders.contractUrl')} className="mt-2 w-full rounded-lg border px-3 py-2 text-sm" />
            {contractUrl && <a href={contractUrl} target="_blank" rel="noreferrer" className="mt-1 block text-sm text-brand hover:underline">{t('common.view')}</a>}
            <button type="button" onClick={saveContract} className="mt-2 rounded-lg border px-4 py-2 text-sm">{t('orders.uploadContract')}</button>
          </div>

          <div className="rounded-xl border p-4">
            <h3 className="font-medium">{t('orders.editProgress')}</h3>
            {order.edit_progress_notes && <p className="mt-1 text-sm text-slate-600">{order.edit_progress_notes}</p>}
            <div className="mt-2 flex gap-2">
              <input value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder={t('orders.addEditLog')} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button type="button" onClick={handleEditLog} className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white">{t('common.add')}</button>
            </div>
            <div className="mt-3 space-y-2">
              {editLogs.map((log) => (
                <div key={log.id} className="rounded bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-medium">{log.stage}</span> — {log.notes}
                  <p className="text-xs text-slate-400">{new Date(log.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
