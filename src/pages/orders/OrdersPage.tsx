import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Wallet, Eye } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { PERMISSIONS } from '../../config/permissions'
import { fetchOrders, createOrder, updateOrder, addPayment, unpaidAmount } from '../../lib/orders'
import { formatMoney } from '../../lib/dashboard'
import { OrderFormModal, type OrderFormData } from '../../components/orders/OrderFormModal'
import { OrderDetailModal } from '../../components/orders/OrderDetailModal'
import { QuickPaymentModal } from '../../components/orders/QuickPaymentModal'
import { getOrderStatusLabel } from '../../i18n/helpers'
import { Pagination } from '../../components/ui/Pagination'
import {
  PageShell, PageHeader, BtnPrimary, IconBtn, SearchBar, AlertBanner,
  DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'
import { useClientPagination, PAGE_SIZE } from '../../hooks/useClientPagination'
import type { Order } from '../../types/business'

const LOCALE_MAP: Record<string, string> = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }

function toOrderInput(data: OrderFormData) {
  return {
    customer_id: data.customer_id,
    package_id: data.package_id || null,
    package_name: data.package_name.trim(),
    total_amount: Number(data.total_amount),
    order_status: data.order_status,
    shoot_date: data.shoot_date || null,
    photographer_id: data.photographer_id || null,
    makeup_artist_id: data.makeup_artist_id || null,
    editor_id: data.editor_id || null,
    dress_info: data.dress_info || null,
    notes: data.notes || null,
  }
}

export function OrdersPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editOrder, setEditOrder] = useState<Order | null>(null)
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null)
  const [detailOrder, setDetailOrder] = useState<Order | null>(null)

  const locale = LOCALE_MAP[i18n.language] ?? 'zh-CN'
  const canCreate = hasPermission(PERMISSIONS.ORDERS_CREATE)
  const canEdit = hasPermission(PERMISSIONS.ORDERS_EDIT)
  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(orders, PAGE_SIZE, search)

  const load = useCallback(async () => {
    setLoading(true)
    setOrders(await fetchOrders(search))
    setLoading(false)
  }, [search])

  useEffect(() => {
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [load])

  const notify = (msg: string) => {
    setMessage(msg)
    setTimeout(() => setMessage(''), 3000)
  }

  const handleSave = async (data: OrderFormData) => {
    const input = toOrderInput(data)
    if (editOrder) {
      await updateOrder(editOrder.id, input)
      notify(t('orders.updateSuccess'))
    } else {
      await createOrder(input)
      notify(t('orders.createSuccess'))
    }
    setEditOrder(null)
    load()
  }

  const handlePayment = async (input: Parameters<typeof addPayment>[0]) => {
    if (!paymentOrder) return
    await addPayment({ ...input, order_id: paymentOrder.id })
    notify(t('orders.paymentSuccess'))
    setPaymentOrder(null)
    load()
  }

  return (
    <PageShell>
      <PageHeader
        title={t('orders.title')}
        subtitle={t('orders.summary', { count: orders.length })}
        action={canCreate && (
          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>
            {t('orders.add')}
          </BtnPrimary>
        )}
      />

      {message && <AlertBanner variant="success">{message}</AlertBanner>}

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder={t('orders.searchPlaceholder')}
      />

      <DataPanel scroll>
        <table className="data-table min-w-[900px]">
          <thead>
            <tr>
              <th>{t('orders.orderNumber')}</th>
              <th>{t('orders.customer')}</th>
              <th>{t('orders.package')}</th>
              <th>{t('orders.totalAmount')}</th>
              <th>{t('orders.paidAmount')}</th>
              <th>{t('orders.unpaidAmount')}</th>
              <th>{t('orders.orderStatus')}</th>
              <th>{t('orders.shootDate')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoading colSpan={9} message={t('common.loading')} />
            ) : orders.length === 0 ? (
              <TableEmpty colSpan={9} message={canCreate ? t('orders.emptyCanCreate') : t('orders.empty')} />
            ) : paged.map((o) => (
              <tr key={o.id}>
                <td className="font-medium">{o.order_number}</td>
                <td>{o.customer?.full_name ?? t('common.dash')}</td>
                <td>{o.package_name}</td>
                <td>{formatMoney(Number(o.total_amount), locale)}</td>
                <td>{formatMoney(Number(o.paid_amount), locale)}</td>
                <td className="text-amber-600">{formatMoney(unpaidAmount(o), locale)}</td>
                <td>
                  <StatusPill variant="rose">{getOrderStatusLabel(t, o.order_status)}</StatusPill>
                </td>
                <td>{o.shoot_date ?? t('common.dash')}</td>
                <td>
                  <div className="flex items-center gap-1">
                    <IconBtn icon={Eye} variant="rose" title={t('orders.detail')} onClick={() => navigate(`/orders/${o.id}`)} />
                    {canEdit && (
                      <>
                        <IconBtn icon={Pencil} variant="slate" title={t('common.edit')} onClick={() => setEditOrder(o)} />
                        {unpaidAmount(o) > 0 && (
                          <IconBtn icon={Wallet} variant="emerald" title={t('orders.addPayment')} onClick={() => setPaymentOrder(o)} />
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />
      </DataPanel>

      {(showCreate || editOrder) && (
        <OrderFormModal
          order={editOrder}
          onClose={() => { setShowCreate(false); setEditOrder(null) }}
          onSave={handleSave}
        />
      )}

      {paymentOrder && (
        <QuickPaymentModal
          title={t('orders.addPayment')}
          subtitle={paymentOrder.order_number}
          onClose={() => setPaymentOrder(null)}
          onSubmit={handlePayment}
        />
      )}
      {detailOrder && (
        <OrderDetailModal
          order={detailOrder}
          onClose={() => setDetailOrder(null)}
          onUpdated={load}
        />
      )}
    </PageShell>
  )
}
