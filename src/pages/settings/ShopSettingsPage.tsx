import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { PERMISSIONS } from '../../config/permissions'
import { fetchShopSettings, updateShopSettings } from '../../lib/shopSettings'
import { getPaymentMethodLabel } from '../../i18n/helpers'
import { PAYMENT_METHODS, type PaymentMethod, type ShopSettings } from '../../types/business'
import { PageShell, PageHeader, AlertBanner, BtnPrimary, SettingsCard } from '../../components/ui/PageUI'

export function ShopSettingsPage() {
  const { t } = useTranslation()
  const { hasPermission } = useAuth()
  const [form, setForm] = useState<ShopSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const canEdit = hasPermission(PERMISSIONS.SETTINGS_SHOP_EDIT)

  useEffect(() => {
    fetchShopSettings().then((s) => { setForm(s); setLoading(false) })
  }, [])

  const set = <K extends keyof ShopSettings>(key: K, val: ShopSettings[K]) =>
    setForm((f) => f ? { ...f, [key]: val } : f)

  const togglePayment = (method: PaymentMethod) => {
    if (!form) return
    const methods = form.enabled_payment_methods.includes(method)
      ? form.enabled_payment_methods.filter((m) => m !== method)
      : [...form.enabled_payment_methods, method]
    set('enabled_payment_methods', methods)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form || !canEdit) return
    setSaving(true)
    await updateShopSettings(form)
    setSaving(false)
    setMessage(t('shopSettings.saveSuccess'))
    setTimeout(() => setMessage(''), 3000)
  }

  if (loading || !form) {
    return (
      <PageShell>
        <PageHeader title={t('shopSettings.title')} subtitle={t('shopSettings.subtitle')} />
        <p className="text-slate-400">{t('common.loading')}</p>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <PageHeader title={t('shopSettings.title')} subtitle={t('shopSettings.subtitle')} />

      {message && <AlertBanner variant="success">{message}</AlertBanner>}

      <form onSubmit={submit} className="max-w-2xl space-y-6">
        <SettingsCard title={t('shopSettings.basicInfo')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={t('shopSettings.shopName')} value={form.shop_name ?? ''} onChange={(v) => set('shop_name', v || null)} disabled={!canEdit} />
            <Input label={t('shopSettings.logoUrl')} value={form.logo_url ?? ''} onChange={(v) => set('logo_url', v || null)} disabled={!canEdit} />
            <Input label={t('common.phone')} value={form.phone ?? ''} onChange={(v) => set('phone', v || null)} disabled={!canEdit} />
            <Input label={t('common.email')} value={form.email ?? ''} onChange={(v) => set('email', v || null)} disabled={!canEdit} />
            <Input label={t('shopSettings.address')} value={form.address ?? ''} onChange={(v) => set('address', v || null)} disabled={!canEdit} className="sm:col-span-2" />
            <Input label={t('shopSettings.businessHours')} value={form.business_hours ?? ''} onChange={(v) => set('business_hours', v || null)} disabled={!canEdit} className="sm:col-span-2" />
          </div>
        </SettingsCard>

        <SettingsCard title={t('shopSettings.orderRules')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={t('shopSettings.orderPrefix')} value={form.order_number_prefix ?? ''} onChange={(v) => set('order_number_prefix', v || null)} disabled={!canEdit} />
            <Input label={t('shopSettings.orderFormat')} value={form.order_number_format ?? ''} onChange={(v) => set('order_number_format', v || null)} disabled={!canEdit} />
            <Input label={t('shopSettings.taxRate')} value={String(form.tax_rate)} onChange={(v) => set('tax_rate', Number(v))} type="number" disabled={!canEdit} />
          </div>
        </SettingsCard>

        <SettingsCard title={t('shopSettings.paymentMethods')}>
          <div className="flex flex-wrap gap-3">
            {PAYMENT_METHODS.map((m) => (
              <label key={m} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.enabled_payment_methods.includes(m)} onChange={() => togglePayment(m)} disabled={!canEdit} />
                {getPaymentMethodLabel(t, m)}
              </label>
            ))}
          </div>
        </SettingsCard>

        <SettingsCard title={t('shopSettings.notificationTemplates')} subtitle={t('notifications.variablesHint')}>
          <div className="space-y-3">
            {['booking_confirm', 'shoot_reminder', 'delivery_ready'].map((key) => (
              <div key={key}>
                <label className="text-sm font-medium">{t(`shopSettings.template_${key}`)}</label>
                <textarea
                  value={form.notification_templates[key] ?? ''}
                  onChange={(e) => set('notification_templates', { ...form.notification_templates, [key]: e.target.value })}
                  disabled={!canEdit}
                  rows={2}
                  className="input-field mt-1.5"
                />
              </div>
            ))}
          </div>
        </SettingsCard>

        {canEdit && (
          <BtnPrimary type="submit" disabled={saving}>
            {saving ? t('common.saving') : t('common.save')}
          </BtnPrimary>
        )}
      </form>
    </PageShell>
  )
}

function Input({ label, value, onChange, type = 'text', disabled, className }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; disabled?: boolean; className?: string
}) {
  return (
    <div className={className}>
      <label className="text-sm font-medium">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className="input-field mt-1.5 disabled:bg-slate-50" />
    </div>
  )
}
