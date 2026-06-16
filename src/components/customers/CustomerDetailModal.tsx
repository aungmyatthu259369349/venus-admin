import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import {
  fetchCustomerOrders,
  fetchFollowUps,
  addFollowUp,
} from '../../lib/customers'
import { ContactActions } from '../ui/ContactActions'
import { getOrderStatusLabel, getContactChannelLabel, getCustomerSourceLabel } from '../../i18n/helpers'
import type { Customer, CustomerFollowUp, ContactChannel } from '../../types/business'
import { CONTACT_CHANNELS } from '../../types/business'

interface CustomerDetailModalProps {
  customer: Customer
  onClose: () => void
}

export function CustomerDetailModal({ customer, onClose }: CustomerDetailModalProps) {
  const { t } = useTranslation()
  const [followUps, setFollowUps] = useState<CustomerFollowUp[]>([])
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([])
  const [newFollowUp, setNewFollowUp] = useState('')
  const [contactChannel, setContactChannel] = useState<ContactChannel>('viber')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const [fu, ord] = await Promise.all([
      fetchFollowUps(customer.id),
      fetchCustomerOrders(customer.id),
    ])
    setFollowUps(fu)
    setOrders(ord)
    setLoading(false)
  }

  useEffect(() => { load() }, [customer.id])

  const handleAddFollowUp = async () => {
    if (!newFollowUp.trim()) return
    await addFollowUp(customer.id, newFollowUp.trim(), contactChannel)
    setNewFollowUp('')
    setFollowUps(await fetchFollowUps(customer.id))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 md:static md:inset-auto md:block md:bg-transparent">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl md:max-h-none md:shadow-none md:rounded-xl md:border">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4">
          <h2 className="text-lg font-semibold">{customer.full_name}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">{t('customers.contactInfo')}</p>
            <ContactActions phone={customer.phone} viber={customer.viber ?? customer.phone} />
            {customer.wechat && (
              <p className="mt-2 text-sm"><span className="text-slate-400">{t('customers.wechat')}:</span> {customer.wechat}</p>
            )}
            {customer.facebook && (
              <p className="mt-1 text-sm"><span className="text-slate-400">{t('customers.facebook')}:</span> {customer.facebook}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-slate-400">{t('customers.source')}</span><p>{getCustomerSourceLabel(t, customer.source)}</p></div>
            <div><span className="text-slate-400">{t('common.createdAt')}</span><p>{new Date(customer.created_at).toLocaleDateString()}</p></div>
          </div>

          <div>
            <h3 className="font-medium text-slate-800">{t('customers.customerOrders')}</h3>
            {loading ? (
              <p className="mt-2 text-sm text-slate-400">{t('common.loading')}</p>
            ) : orders.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">{t('customers.noOrders')}</p>
            ) : (
              <div className="mt-2 space-y-2">
                {orders.map((o) => (
                  <div key={o.id as string} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span>{o.order_number as string} · {o.package_name as string}</span>
                    <span className="text-brand">{getOrderStatusLabel(t, o.order_status as string)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-medium text-slate-800">{t('customers.followUps')}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {CONTACT_CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setContactChannel(ch)}
                  className={`rounded-lg border-2 px-3 py-1.5 text-xs font-medium ${
                    contactChannel === ch ? 'border-brand-500 bg-brand-soft text-brand' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {getContactChannelLabel(t, ch)}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={newFollowUp}
                onChange={(e) => setNewFollowUp(e.target.value)}
                placeholder={t('customers.followUpContent')}
                className="flex-1 rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleAddFollowUp}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white"
              >
                {t('customers.addFollowUp')}
              </button>
            </div>
            {followUps.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">{t('customers.noFollowUps')}</p>
            ) : (
              <div className="mt-3 space-y-2">
                {followUps.map((fu) => (
                  <div key={fu.id} className="rounded-lg border border-slate-100 p-3 text-sm">
                    {fu.contact_channel && (
                      <span className="mb-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {getContactChannelLabel(t, fu.contact_channel)}
                      </span>
                    )}
                    <p>{fu.content}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {fu.creator?.full_name} · {new Date(fu.follow_up_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
