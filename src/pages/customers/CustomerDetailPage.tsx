import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { fetchCustomerById } from '../../lib/customers'
import { CustomerDetailModal } from '../../components/customers/CustomerDetailModal'
import type { Customer } from '../../types/business'
import { PageShell, PageHeader, BtnSecondary } from '../../components/ui/PageUI'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    fetchCustomerById(id).then((c) => { setCustomer(c); setLoading(false) })
  }, [id])

  if (loading) {
    return (
      <PageShell>
        <p className="text-slate-400">{t('common.loading')}</p>
      </PageShell>
    )
  }

  if (!customer) {
    return (
      <PageShell>
        <PageHeader
          title={t('customers.title')}
          action={
            <BtnSecondary onClick={() => navigate('/customers')}>
              <span className="inline-flex items-center gap-1">
                <ArrowLeft className="h-4 w-4" />
                {t('common.back')}
              </span>
            </BtnSecondary>
          }
        />
        <div className="card-elevated p-6">
          <p className="text-slate-400">{t('customers.notFound')}</p>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <PageHeader
        title={customer.full_name}
        subtitle={t('customers.title')}
        action={
          <BtnSecondary onClick={() => navigate('/customers')}>
            <span className="inline-flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" />
              {t('customers.backToList')}
            </span>
          </BtnSecondary>
        }
      />
      <div className="card-elevated overflow-hidden">
        <CustomerDetailModal customer={customer} onClose={() => navigate('/customers')} />
      </div>
    </PageShell>
  )
}
