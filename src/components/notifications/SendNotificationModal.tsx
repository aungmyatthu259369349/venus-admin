import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, Copy, Check, MessageCircle } from 'lucide-react'
import {
  FormModal, FormModalBody, FormField, FormFooter, selectCls, inputCls,
} from '../ui/FormModal'
import {
  type NotificationTemplateKey,
  renderNotificationTemplate,
  getTemplateBody,
  logNotification,
  openViberChat,
  openWhatsAppChat,
  copyToClipboard,
} from '../../lib/notifications'
import { fetchShopSettings } from '../../lib/shopSettings'

interface SendNotificationModalProps {
  customerId: string
  customerName: string
  phone?: string | null
  viber?: string | null
  whatsapp?: string | null
  orderId?: string | null
  orderNumber?: string | null
  scheduledDate?: string | null
  scheduledTime?: string | null
  defaultTemplate?: NotificationTemplateKey
  onClose: () => void
  onSent?: () => void
}

const TEMPLATE_KEYS: NotificationTemplateKey[] = ['booking_confirm', 'shoot_reminder', 'delivery_ready']

export function SendNotificationModal({
  customerId,
  customerName,
  phone,
  viber,
  whatsapp,
  orderId,
  orderNumber,
  scheduledDate,
  scheduledTime,
  defaultTemplate = 'shoot_reminder',
  onClose,
  onSent,
}: SendNotificationModalProps) {
  const { t } = useTranslation()
  const [templateKey, setTemplateKey] = useState<NotificationTemplateKey>(defaultTemplate)
  const [body, setBody] = useState('')
  const [shopName, setShopName] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchShopSettings().then((s) => setShopName(s.shop_name ?? ''))
  }, [])

  useEffect(() => {
    getTemplateBody(templateKey).then((tpl) => {
      setBody(renderNotificationTemplate(tpl, {
        customer_name: customerName,
        order_number: orderNumber ?? '',
        date: scheduledDate ?? '',
        time: scheduledTime?.slice(0, 5) ?? '',
        shop_name: shopName,
      }))
    })
  }, [templateKey, customerName, orderNumber, scheduledDate, scheduledTime, shopName])

  const contact = viber || whatsapp || phone || ''

  const handleCopy = async () => {
    if (await copyToClipboard(body)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleLogSent = async () => {
    setLoading(true)
    setError('')
    try {
      await logNotification({
        customer_id: customerId,
        order_id: orderId,
        title: t(`shopSettings.template_${templateKey}`),
        body,
      })
      onSent?.()
      onClose()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <FormModal
      title={t('notifications.sendTitle')}
      subtitle={customerName}
      icon={Send}
      onClose={onClose}
      onSubmit={(e) => { e.preventDefault(); handleLogSent() }}
      maxWidth="md"
    >
      <FormModalBody>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <FormField label={t('notifications.template')}>
          <select
            value={templateKey}
            onChange={(e) => setTemplateKey(e.target.value as NotificationTemplateKey)}
            className={selectCls}
          >
            {TEMPLATE_KEYS.map((k) => (
              <option key={k} value={k}>{t(`shopSettings.template_${k}`)}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t('notifications.preview')} hint={t('notifications.variablesHint')}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} className={inputCls} />
        </FormField>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {t('notifications.copy')}
          </button>
          {contact && (
            <>
              <button type="button" onClick={() => openViberChat(contact)} className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-700 hover:bg-violet-100">
                <MessageCircle className="h-4 w-4" />
                Viber
              </button>
              <button type="button" onClick={() => openWhatsAppChat(contact, body)} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-100">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </button>
            </>
          )}
        </div>
        {!contact && <p className="text-xs text-amber-600">{t('notifications.noContact')}</p>}
      </FormModalBody>
      <FormFooter onClose={onClose} loading={loading} submitLabel={t('notifications.markSent')} />
    </FormModal>
  )
}
