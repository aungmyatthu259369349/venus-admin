import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Search, Inbox, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function PageShell({ children }: { children: ReactNode }) {
  return <div className="page-shell">{children}</div>
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="page-header-bar flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function BtnPrimary({
  onClick,
  icon: Icon,
  children,
  disabled,
  type = 'button',
}: {
  onClick?: () => void
  icon?: LucideIcon
  children: ReactNode
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className="btn-primary">
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  )
}

export function BtnSecondary({
  onClick,
  children,
  disabled,
  type = 'button',
}: {
  onClick?: () => void
  children: ReactNode
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className="btn-secondary">
      {children}
    </button>
  )
}

export function IconBtn({
  onClick,
  icon: Icon,
  title,
  variant = 'default',
}: {
  onClick?: () => void
  icon: LucideIcon
  title?: string
  variant?: 'default' | 'brand' | 'rose' | 'emerald' | 'slate' | 'amber'
}) {
  const colors = {
    default: 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
    brand: 'text-brand hover:bg-brand-soft',
    rose: 'text-brand hover:bg-brand-soft',
    emerald: 'text-emerald-600 hover:bg-emerald-50',
    slate: 'text-slate-600 hover:bg-slate-100',
    amber: 'text-amber-600 hover:bg-amber-50',
  }
  return (
    <button type="button" onClick={onClick} title={title} className={`rounded-xl p-2 transition ${colors[variant]}`}>
      <Icon className="h-4 w-4" />
    </button>
  )
}

export function FilterBar({ children, className, inline }: { children: ReactNode; className?: string; inline?: boolean }) {
  return <div className={`${inline ? 'flex flex-wrap items-end gap-3' : 'filter-bar'} ${className ?? ''}`}>{children}</div>
}

export function FilterField({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="filter-field">
      {label && <span className="filter-field-label">{label}</span>}
      {children}
    </div>
  )
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={`relative w-full max-w-md ${className ?? ''}`}>
      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input-field pl-10" />
    </div>
  )
}

export function AlertBanner({
  variant = 'success',
  children,
}: {
  variant?: 'success' | 'error' | 'warning'
  children: ReactNode
}) {
  const styles = { success: 'alert-success', error: 'alert-error', warning: 'alert-warning' }
  return <div className={`alert-banner ${styles[variant]}`}>{children}</div>
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string }[]
  active: T
  onChange: (key: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button key={tab.key} type="button" onClick={() => onChange(tab.key)} className={active === tab.key ? 'tab-active' : 'tab-inactive'}>
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function DataPanel({ children, scroll, className = '' }: { children: ReactNode; scroll?: boolean; className?: string }) {
  return <div className={`data-panel ${scroll ? 'data-panel-scroll' : ''} ${className}`}>{children}</div>
}

export function TableLoading({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center">
        <div className="spinner-brand mx-auto" />
        <p className="mt-3 text-sm text-slate-400">{message}</p>
      </td>
    </tr>
  )
}

export function TableEmpty({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center">
        <Inbox className="mx-auto h-8 w-8 text-slate-300" />
        <p className="mt-2 text-sm text-slate-400">{message}</p>
      </td>
    </tr>
  )
}

export function EmptyState({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <Inbox className="h-10 w-10 text-slate-300" />
      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

export function StatusPill({
  children,
  variant = 'brand',
}: {
  children: ReactNode
  variant?: 'brand' | 'rose' | 'emerald' | 'amber' | 'slate' | 'violet' | 'blue' | 'cyan'
}) {
  const cls = variant === 'rose' ? 'badge-brand' : `badge-${variant}`
  return <span className={`badge ${cls}`}>{children}</span>
}

export function SettingsCard({
  title,
  subtitle,
  icon: Icon,
  featured,
  children,
}: {
  title: string
  subtitle?: string
  icon?: LucideIcon
  featured?: boolean
  children: ReactNode
}) {
  return (
    <div className={`settings-card ${featured ? 'settings-card-featured' : ''}`}>
      <div className="settings-card-accent" />
      <div className="settings-card-header">
        {Icon && (
          <div className="form-section-icon">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  )
}

export function NavTile({
  to,
  icon: Icon,
  title,
  subtitle,
  featured,
}: {
  to: string
  icon: LucideIcon
  title: string
  subtitle?: string
  featured?: boolean
}) {
  return (
    <Link to={to} className={`nav-tile group ${featured ? 'border-brand-200 bg-brand-soft/30' : ''}`}>
      <div className="nav-tile-icon">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900">{title}</span>
        {subtitle && <span className="mt-0.5 block text-xs text-slate-500">{subtitle}</span>}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand" />
    </Link>
  )
}
