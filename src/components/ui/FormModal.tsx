import type { FormEvent, ReactNode } from 'react'
import { X, Plus, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export {
  inputCls,
  selectCls,
  inputDateCls,
  inputMonthCls,
  inputTimeCls,
  inputNumberCls,
  selectSmCls,
  selectMdCls,
  selectLgCls,
  labelCls,
  sectionCls,
  FormError,
  FormSection,
  FormSectionPanel,
  FormField,
} from './formFields'

type MaxWidth = 'sm' | 'md' | 'lg' | 'xl'

const MAX_W: Record<MaxWidth, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
}

interface FormModalProps {
  title: string
  subtitle?: string
  icon?: LucideIcon
  onClose: () => void
  children: ReactNode
  maxWidth?: MaxWidth
  onSubmit?: (e: FormEvent) => void
}

export function FormModal({
  title,
  subtitle,
  icon: Icon = Plus,
  onClose,
  children,
  maxWidth = 'lg',
  onSubmit,
}: FormModalProps) {
  const body = (
    <>
      <div className="form-modal-header">
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 shadow-inner backdrop-blur-sm">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">{title}</h2>
              {subtitle && <p className="text-xs text-white/80">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 transition hover:bg-white/15">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto bg-slate-50/40">{children}</div>
    </>
  )

  return (
    <div className="modal-overlay">
      <div className={`modal-panel ${MAX_W[maxWidth]}`}>
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
            {body}
          </form>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">{body}</div>
        )}
      </div>
    </div>
  )
}

export function FormModalBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`space-y-4 p-6 ${className}`}>{children}</div>
}

export function FormFooter({
  onClose,
  loading,
  saveLabel,
  submitLabel,
}: {
  onClose: () => void
  loading?: boolean
  saveLabel?: string
  submitLabel?: string
}) {
  const { t } = useTranslation()
  return (
    <div className="form-footer-bar">
      <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center py-2.5">
        {t('common.cancel')}
      </button>
      <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center py-2.5">
        {loading ? t('common.saving') : (submitLabel ?? saveLabel ?? t('common.save'))}
      </button>
    </div>
  )
}
