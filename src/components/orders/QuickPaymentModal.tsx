import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Wallet } from 'lucide-react'
import { PaymentFormFields, emptyPaymentForm, type PaymentFormState } from './PaymentFormFields'
import type { PaymentInput } from '../../lib/finance'
import { FormModal, FormModalBody, FormError, FormFooter } from '../ui/FormModal'

interface QuickPaymentModalProps {
  title: string
  subtitle?: string
  onClose: () => void
  onSubmit: (input: PaymentInput) => Promise<void>
}

export function QuickPaymentModal({ title, subtitle, onClose, onSubmit }: QuickPaymentModalProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState<PaymentFormState>(emptyPaymentForm())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.amount || Number(form.amount) <= 0) {
      setError(t('errors.fillRequired'))
      return
    }
    setLoading(true)
    setError('')
    try {
      await onSubmit({
        order_id: '',
        amount: Number(form.amount),
        payment_type: form.payment_type,
        payment_method: form.payment_method,
        payment_reference: form.payment_reference || null,
        notes: form.notes || null,
      })
      onClose()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <FormModal title={title} subtitle={subtitle} icon={Wallet} onClose={onClose} onSubmit={handleSubmit} maxWidth="md">
      <FormModalBody>
        <FormError error={error} />
        <PaymentFormFields form={form} onChange={(p) => setForm((f) => ({ ...f, ...p }))} />
      </FormModalBody>
      <FormFooter onClose={onClose} loading={loading} submitLabel={t('orders.addPayment')} />
    </FormModal>
  )
}
