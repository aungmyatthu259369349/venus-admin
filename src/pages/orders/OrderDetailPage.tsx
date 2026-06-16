import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { fetchOrderById } from '../../lib/orders'
import { OrderDetailModal } from '../../components/orders/OrderDetailModal'
import type { Order } from '../../types/business'
import { PageShell, PageHeader, BtnSecondary } from '../../components/ui/PageUI'

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!id) return
    setOrder(await fetchOrderById(id))
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  if (loading) {
    return (
      <PageShell>
        <p className="text-slate-400">{t('common.loading')}</p>
      </PageShell>
    )
  }

  if (!order) {
    return (
      <PageShell>
        <PageHeader
          title={t('orders.title')}
          action={
            <BtnSecondary onClick={() => navigate('/orders')}>
              <span className="inline-flex items-center gap-1">
                <ArrowLeft className="h-4 w-4" />
                {t('common.back')}
              </span>
            </BtnSecondary>
          }
        />
        <div className="card-elevated p-6">
          <p className="text-slate-400">{t('orders.notFound')}</p>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <PageHeader
        title={order.order_number}
        subtitle={order.customer?.full_name ?? t('orders.title')}
        action={
          <BtnSecondary onClick={() => navigate('/orders')}>
            <span className="inline-flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" />
              {t('orders.backToList')}
            </span>
          </BtnSecondary>
        }
      />
      <div className="card-elevated overflow-hidden">
        <OrderDetailModal order={order} onClose={() => navigate('/orders')} onUpdated={load} />
      </div>
    </PageShell>
  )
}
