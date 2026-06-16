import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export const inputCls = 'input-field'
export const selectCls = 'select-field'
export const inputDateCls = 'input-field field-date'
export const inputMonthCls = 'input-field field-month'
export const inputTimeCls = 'input-field field-time'
export const inputNumberCls = 'input-field field-number'
export const selectSmCls = 'select-field field-select-sm'
export const selectMdCls = 'select-field field-select-md'
export const selectLgCls = 'select-field field-select-lg'
export const labelCls = 'text-sm font-medium text-slate-700'
export const sectionCls = 'text-xs font-semibold uppercase tracking-wider text-slate-400'

export function FormError({ error }: { error?: string }) {
  if (!error) return null
  return <div className="alert-banner alert-error">{error}</div>
}

export function FormSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h3 className={`${sectionCls} mb-3`}>{title}</h3>}
      <div className="space-y-3">{children}</div>
    </section>
  )
}

export function FormSectionPanel({
  icon: Icon,
  title,
  description,
  step,
  children,
}: {
  icon: LucideIcon
  title: string
  description?: string
  step?: number
  children: ReactNode
}) {
  return (
    <div className="form-section-panel">
      <div className="form-section-head">
        <div className="form-section-icon relative">
          <Icon className="h-5 w-5" />
          {step != null && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] font-bold text-brand shadow-sm">
              {step}
            </span>
          )}
        </div>
        <div>
          <p className="form-section-title">{title}</p>
          {description && <p className="form-section-desc">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

export function FormField({
  label,
  required,
  hint,
  children,
  className,
}: {
  label: string
  required?: boolean
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className={labelCls}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {hint && <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  )
}
