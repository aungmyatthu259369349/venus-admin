import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ClipboardList } from 'lucide-react'
import { fetchPackages } from '../../lib/packages'
import { supabase } from '../../lib/supabase'
import { getAllOrderStatuses, getOrderStatusLabel } from '../../i18n/helpers'
import type { Order, OrderStatus } from '../../types/business'
import {
  FormModal, FormModalBody, FormError, FormSection, FormField, FormFooter,
  inputCls, selectCls,
} from '../ui/FormModal'

export interface OrderFormData {
  customer_id: string
  package_id: string
  package_name: string
  total_amount: string
  order_status: OrderStatus
  shoot_date: string
  photographer_id: string
  makeup_artist_id: string
  editor_id: string
  dress_info: string
  notes: string
}

interface OrderFormModalProps {
  order?: Order | null
  onClose: () => void
  onSave: (data: OrderFormData) => Promise<void>
}

export function OrderFormModal({ order, onClose, onSave }: OrderFormModalProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState<OrderFormData>({
    customer_id: order?.customer_id ?? '',
    package_id: order?.package_id ?? '',
    package_name: order?.package_name ?? '',
    total_amount: order ? String(order.total_amount) : '',
    order_status: order?.order_status ?? 'pending_confirm',
    shoot_date: order?.shoot_date ?? '',
    photographer_id: order?.photographer_id ?? '',
    makeup_artist_id: order?.makeup_artist_id ?? '',
    editor_id: order?.editor_id ?? '',
    dress_info: order?.dress_info ?? '',
    notes: order?.notes ?? '',
  })
  const [customers, setCustomers] = useState<Array<{ id: string; full_name: string }>>([])
  const [packages, setPackages] = useState<Array<{ id: string; name: string; price: number; discount_price: number | null }>>([])
  const [staff, setStaff] = useState<Array<{ id: string; full_name: string; role: { code: string } }>>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('customers').select('id, full_name').eq('is_active', true).order('full_name'),
      fetchPackages(),
      supabase.from('profiles').select('id, full_name, role:roles(code)').eq('is_active', true),
    ]).then(([cRes, pkgs, sRes]) => {
      setCustomers(cRes.data ?? [])
      setPackages(pkgs.filter((p) => p.is_active))
      setStaff((sRes.data ?? []).map((s) => ({
        id: s.id as string,
        full_name: s.full_name as string,
        role: { code: (Array.isArray(s.role) ? s.role[0]?.code : (s.role as { code: string } | null)?.code) ?? '' },
      })))
    })
  }, [])

  const set = (key: keyof OrderFormData, val: string) => setForm((f) => ({ ...f, [key]: val }))

  const onPackageSelect = (id: string) => {
    const pkg = packages.find((p) => p.id === id)
    if (pkg) {
      setForm((f) => ({
        ...f,
        package_id: id,
        package_name: pkg.name,
        total_amount: String(pkg.discount_price ?? pkg.price),
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customer_id || !form.package_name || !form.total_amount) {
      setError(t('errors.fillRequired'))
      return
    }
    setLoading(true)
    setError('')
    try {
      await onSave(form)
      onClose()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const staffByRole = (code: string) => staff.filter((s) => s.role?.code === code)

  return (
    <FormModal
      title={order ? t('orders.edit') : t('orders.add')}
      subtitle={t('orders.formSubtitle')}
      icon={ClipboardList}
      onClose={onClose}
      onSubmit={handleSubmit}
      maxWidth="lg"
    >
      <FormModalBody>
        <FormError error={error} />
        <FormSection title={t('orders.sectionBasic')}>
          <FormField label={t('orders.customer')} required>
            <select value={form.customer_id} onChange={(e) => set('customer_id', e.target.value)} required disabled={!!order} className={selectCls}>
              <option value="">{t('orders.selectCustomer')}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('orders.package')} required>
            <select value={form.package_id} onChange={(e) => onPackageSelect(e.target.value)} className={selectCls}>
              <option value="">{t('common.select')}</option>
              {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input value={form.package_name} onChange={(e) => set('package_name', e.target.value)} required className={`mt-2 ${inputCls}`} />
          </FormField>
          <FormField label={t('orders.totalAmount')} required>
            <input type="number" min="0" step="0.01" value={form.total_amount} onChange={(e) => set('total_amount', e.target.value)} required className={inputCls} />
          </FormField>
          <FormField label={t('orders.orderStatus')}>
            <select value={form.order_status} onChange={(e) => set('order_status', e.target.value)} className={selectCls}>
              {getAllOrderStatuses().map((s) => <option key={s} value={s}>{getOrderStatusLabel(t, s)}</option>)}
            </select>
          </FormField>
          <FormField label={t('orders.shootDate')}>
            <input type="date" value={form.shoot_date} onChange={(e) => set('shoot_date', e.target.value)} className={inputCls} />
          </FormField>
        </FormSection>
        <FormSection title={t('orders.sectionStaff')}>
          <FormField label={t('orders.photographer')}>
            <select value={form.photographer_id} onChange={(e) => set('photographer_id', e.target.value)} className={selectCls}>
              <option value="">{t('common.optional')}</option>
              {staffByRole('photographer').map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('orders.makeupArtist')}>
            <select value={form.makeup_artist_id} onChange={(e) => set('makeup_artist_id', e.target.value)} className={selectCls}>
              <option value="">{t('common.optional')}</option>
              {staffByRole('makeup').map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('orders.editor')}>
            <select value={form.editor_id} onChange={(e) => set('editor_id', e.target.value)} className={selectCls}>
              <option value="">{t('common.optional')}</option>
              {staffByRole('editor').map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('orders.dress')}>
            <input value={form.dress_info} onChange={(e) => set('dress_info', e.target.value)} className={inputCls} />
          </FormField>
          <FormField label={t('common.notes')}>
            <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} className={`${inputCls} resize-none`} />
          </FormField>
        </FormSection>
      </FormModalBody>
      <FormFooter onClose={onClose} loading={loading} />
    </FormModal>
  )
}
