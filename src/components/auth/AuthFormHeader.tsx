import type { LucideIcon } from 'lucide-react'

export function AuthFormHeader({
  icon: Icon,
  title,
  hint,
}: {
  icon: LucideIcon
  title: string
  hint?: string
}) {
  return (
    <div className="auth-form-head">
      <div className="auth-form-icon">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="auth-form-title">{title}</h2>
        {hint && <p className="auth-form-hint">{hint}</p>}
      </div>
    </div>
  )
}
