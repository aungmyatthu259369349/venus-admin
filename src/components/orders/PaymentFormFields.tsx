import { useTranslation } from 'react-i18next'
import { getPaymentMethodLabel, getPaymentTypeLabel } from '../../i18n/helpers'
import type { PaymentMethod } from '../../types/business'

export const PAYMENT_METHOD_OPTIONS: PaymentMethod[] = ['cash', 'kbzpay', 'wavepay', 'bank_transfer']

export interface PaymentFormState {
  amount: string
  payment_type: 'deposit' | 'balance'
  payment_method: PaymentMethod
  payment_reference: string
  notes: string
}

export const emptyPaymentForm = (): PaymentFormState => ({
  amount: '',
  payment_type: 'deposit',
  payment_method: 'cash',
  payment_reference: '',
  notes: '',
})

interface PaymentFormFieldsProps {
  form: PaymentFormState
  onChange: (patch: Partial<PaymentFormState>) => void
  showType?: boolean
}

export function PaymentFormFields({ form, onChange, showType = true }: PaymentFormFieldsProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm font-medium text-slate-700">
          {t('orders.paymentAmount')} <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={form.amount}
          onChange={(e) => onChange({ amount: e.target.value })}
          required
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
        />
      </div>

      {showType && (
        <div>
          <label className="text-sm font-medium text-slate-700">{t('finance.type')} <span className="text-red-500">*</span></label>
          <div className="mt-2 flex gap-2">
            {(['deposit', 'balance'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => onChange({ payment_type: type })}
                className={`flex-1 rounded-lg border-2 py-2 text-sm font-medium transition ${
                  form.payment_type === type
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {getPaymentTypeLabel(t, type)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="text-sm font-medium text-slate-700">{t('finance.method')} <span className="text-red-500">*</span></label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PAYMENT_METHOD_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChange({ payment_method: m })}
              className={`rounded-lg border-2 py-2 text-sm font-medium transition ${
                form.payment_method === m
                  ? 'border-brand-500 bg-brand-soft text-brand'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              {getPaymentMethodLabel(t, m)}
            </button>
          ))}
        </div>
      </div>

      {form.payment_method !== 'cash' && (
        <div>
          <label className="text-sm font-medium text-slate-700">{t('orders.transferReference')}</label>
          <input
            value={form.payment_reference}
            onChange={(e) => onChange({ payment_reference: e.target.value })}
            placeholder={t('orders.transferReferenceHint')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
        </div>
      )}

      <div>
        <label className="text-sm font-medium text-slate-700">{t('common.notes')}</label>
        <input
          value={form.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
        />
      </div>
    </div>
  )
}
