import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { UserPlus, MessageCircle } from 'lucide-react'
import type { Customer, Gender, IntentLevel } from '../../types/business'
import {
  CUSTOMER_SOURCE_KEYS,
  resolveSourceKey,
  type CustomerSourceKey,
} from '../../constants/customers'
import {
  FormModal, FormModalBody, FormError, FormSection, FormField, FormFooter,
  inputCls, selectCls, labelCls,
} from '../ui/FormModal'

export interface CustomerFormData {
  full_name: string
  phone: string
  wechat: string
  whatsapp: string
  viber: string
  facebook: string
  address: string
  gender: Gender | ''
  birthday: string
  source: string
  intent_level: IntentLevel | ''
  notes: string
}

const emptyForm = (): CustomerFormData => ({
  full_name: '', phone: '', wechat: '', whatsapp: '', viber: '', facebook: '',
  address: '', gender: '', birthday: '', source: '', intent_level: '', notes: '',
})

function fromCustomer(customer: Customer): CustomerFormData {
  return {
    full_name: customer.full_name,
    phone: customer.phone ?? '',
    wechat: customer.wechat ?? '',
    whatsapp: customer.whatsapp ?? '',
    viber: customer.viber ?? '',
    facebook: customer.facebook ?? '',
    address: customer.address ?? '',
    gender: customer.gender ?? '',
    birthday: customer.birthday ?? '',
    source: resolveSourceKey(customer.source) || customer.source || '',
    intent_level: customer.intent_level ?? '',
    notes: customer.notes ?? '',
  }
}

export function hasCustomerContact(form: CustomerFormData): boolean {
  return !!(form.phone.trim() || form.viber.trim() || form.wechat.trim() || form.whatsapp.trim() || form.facebook.trim())
}

export function expandSocialFields(form: CustomerFormData): Pick<CustomerFormData, 'wechat' | 'whatsapp' | 'viber' | 'facebook'> {
  return {
    wechat: form.wechat.trim(),
    viber: form.viber.trim(),
    facebook: form.facebook.trim(),
    whatsapp: form.whatsapp.trim(),
  }
}

interface CustomerFormModalProps {
  customer?: Customer | null
  onClose: () => void
  onSave: (data: CustomerFormData) => Promise<void>
}

export function CustomerFormModal({ customer, onClose, onSave }: CustomerFormModalProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState<CustomerFormData>(customer ? fromCustomer(customer) : emptyForm())
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = <K extends keyof CustomerFormData>(key: K, val: CustomerFormData[K]) =>
    setForm((f) => ({ ...f, [key]: val }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.full_name.trim()) { setError(t('errors.fillRequired')); return }
    if (!customer && !hasCustomerContact(form)) {
      setError(t('customers.phoneOrContactRequired')); return
    }
    setLoading(true)
    setError('')
    try {
      await onSave({ ...form, ...expandSocialFields(form) })
      onClose()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const sourceValue = (CUSTOMER_SOURCE_KEYS as readonly string[]).includes(form.source) ? form.source : ''

  return (
    <FormModal
      title={customer ? t('customers.edit') : t('customers.add')}
      subtitle={t('customers.formSubtitle')}
      icon={UserPlus}
      onClose={onClose}
      onSubmit={handleSubmit}
      maxWidth="lg"
    >
      <FormModalBody>
        <FormError error={error} />
        <FormSection title={t('customers.sectionBasic')}>
          <FormField label={t('customers.fullName')} required>
            <input value={form.full_name} onChange={(e) => set('full_name', e.target.value)} required placeholder={t('customers.fullNamePlaceholder')} className={inputCls} />
          </FormField>
          <FormField label={t('common.phone')}>
            <input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="09xxxxxxxxx" className={inputCls} />
          </FormField>
          <FormField label={t('customers.source')}>
            <select value={sourceValue} onChange={(e) => set('source', e.target.value as CustomerSourceKey | '')} className={selectCls}>
              <option value="">{t('common.select')}</option>
              {CUSTOMER_SOURCE_KEYS.map((key) => (
                <option key={key} value={key}>{t(`customers.source_${key}`)}</option>
              ))}
            </select>
          </FormField>
        </FormSection>

        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <p className={`${labelCls} flex items-center gap-1.5`}>
            <MessageCircle className="h-4 w-4 text-brand" />
            {t('customers.socialContact')}
          </p>
          <p className="mb-3 text-xs text-slate-500">{t('customers.multiSocialHint')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Viber">
              <input value={form.viber} onChange={(e) => set('viber', e.target.value)} placeholder="09xxxxxxxxx" className={inputCls} />
            </FormField>
            <FormField label={t('customers.wechat')}>
              <input value={form.wechat} onChange={(e) => set('wechat', e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="WhatsApp">
              <input value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Facebook">
              <input value={form.facebook} onChange={(e) => set('facebook', e.target.value)} className={inputCls} />
            </FormField>
          </div>
        </div>

        <FormSection title={t('customers.sectionExtra')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t('customers.gender')}>
              <select value={form.gender} onChange={(e) => set('gender', e.target.value as Gender | '')} className={selectCls}>
                <option value="">{t('common.optional')}</option>
                <option value="male">{t('customers.genderMale')}</option>
                <option value="female">{t('customers.genderFemale')}</option>
                <option value="other">{t('customers.genderOther')}</option>
              </select>
            </FormField>
            <FormField label={t('customers.intentLevel')}>
              <select value={form.intent_level} onChange={(e) => set('intent_level', e.target.value as IntentLevel | '')} className={selectCls}>
                <option value="">{t('common.optional')}</option>
                <option value="high">{t('customers.intentHigh')}</option>
                <option value="medium">{t('customers.intentMedium')}</option>
                <option value="low">{t('customers.intentLow')}</option>
              </select>
            </FormField>
            <FormField label={t('customers.birthday')}>
              <input type="date" value={form.birthday} onChange={(e) => set('birthday', e.target.value)} className={inputCls} />
            </FormField>
            <FormField label={t('customers.address')}>
              <input value={form.address} onChange={(e) => set('address', e.target.value)} className={inputCls} />
            </FormField>
          </div>
          <FormField label={t('common.notes')}>
            <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} className={`${inputCls} resize-none`} />
          </FormField>
        </FormSection>
      </FormModalBody>
      <FormFooter onClose={onClose} loading={loading} />
    </FormModal>
  )
}
