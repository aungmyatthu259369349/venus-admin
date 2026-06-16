import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff, RefreshCw, Users, KeyRound, Briefcase, Shield } from 'lucide-react'
import type { Role } from '../../types/database'
import { useAuth } from '../../contexts/AuthContext'
import { createEmployee } from '../../lib/employees'
import { getRoleName } from '../../i18n/helpers'
import { BtnPrimary, BtnSecondary } from '../ui/PageUI'
import { FormError, FormField, FormSectionPanel, inputCls, selectCls, inputDateCls } from '../ui/formFields'

const JOB_PRESETS = ['photographer', 'makeup', 'sales', 'editor', 'manager'] as const

function generatePassword(len = 8) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

interface CreateEmployeeFormProps {
  roles: Role[]
  onSuccess: (email: string) => void
  onCancel?: () => void
  layout?: 'inline' | 'modal'
}

export function CreateEmployeeForm({ roles, onSuccess, onCancel, layout = 'inline' }: CreateEmployeeFormProps) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const availableRoles = roles.filter((r) => r.code !== 'boss' || profile?.role?.code === 'boss')
  const defaultRole = availableRoles.find((r) => r.code === 'sales')?.code ?? availableRoles[0]?.code ?? ''

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [hireDate, setHireDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [roleCode, setRoleCode] = useState<string>(defaultRole)
  const [staffNotes, setStaffNotes] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const roleDescKey = roleCode ? `roles.${roleCode}.description` : ''
  const roleDesc = roleCode && t(roleDescKey) !== roleDescKey ? t(roleDescKey) : ''

  const resetForm = () => {
    setFullName('')
    setEmail('')
    setPassword('')
    setPhone('')
    setJobTitle('')
    setHireDate(new Date().toISOString().slice(0, 10))
    setRoleCode(defaultRole)
    setStaffNotes('')
    setShowPassword(false)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!fullName.trim() || !email.trim() || !password || !roleCode) {
      setError(t('errors.fillRequired'))
      return
    }
    if (password.length < 6) {
      setError(t('errors.passwordMinLength'))
      return
    }
    setLoading(true)
    const result = await createEmployee({
      email: email.trim(),
      password,
      full_name: fullName.trim(),
      phone: phone.trim() || undefined,
      role_code: roleCode,
      job_title: jobTitle.trim() || undefined,
      hire_date: hireDate || undefined,
      staff_notes: staffNotes.trim() || undefined,
    })
    setLoading(false)
    if (!result.success) {
      setError(result.error ?? t('errors.createFailed'))
      return
    }
    const createdEmail = email.trim()
    resetForm()
    onSuccess(createdEmail)
  }

  const presetLabel = (code: (typeof JOB_PRESETS)[number]) => {
    const map: Record<string, string> = {
      photographer: t('roles.photographer.name'),
      makeup: t('roles.makeup.name'),
      sales: t('roles.sales.name'),
      editor: t('roles.editor.name'),
      manager: t('roles.manager.name'),
    }
    return map[code] ?? code
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormError error={error} />

      <FormSectionPanel icon={KeyRound} title={t('settingsHub.sectionAccount')} description={t('settingsHub.sectionAccountDesc')} step={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('common.name')} required>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} placeholder={t('employees.namePlaceholder')} />
          </FormField>
          <FormField label={t('common.email')} required>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="name@studio.com" />
          </FormField>
          <FormField label={t('auth.initialPassword')} required hint={t('auth.passwordChangeHint')} className="sm:col-span-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  className={`${inputCls} pr-10`}
                  placeholder={t('auth.passwordMinHint')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <BtnSecondary type="button" onClick={() => { setPassword(generatePassword()); setShowPassword(true) }}>
                <RefreshCw className="h-3.5 w-3.5" />
                {t('settingsHub.generatePassword')}
              </BtnSecondary>
            </div>
          </FormField>
        </div>
      </FormSectionPanel>

      <FormSectionPanel icon={Briefcase} title={t('settingsHub.sectionProfile')} description={t('settingsHub.sectionProfileDesc')} step={2}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('common.phone')}>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder={t('common.optional')} />
          </FormField>
          <FormField label={t('employees.hireDate')}>
            <input type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} className={inputDateCls} />
          </FormField>
          <FormField label={t('employees.jobTitle')} className="sm:col-span-2">
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className={inputCls}
              placeholder={t('employees.jobTitlePlaceholder')}
              list="job-title-presets"
            />
            <datalist id="job-title-presets">
              {JOB_PRESETS.map((code) => (
                <option key={code} value={presetLabel(code)} />
              ))}
            </datalist>
            <div className="mt-3 flex flex-wrap gap-2">
              {JOB_PRESETS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setJobTitle(presetLabel(code))}
                  className={`chip-btn ${jobTitle === presetLabel(code) ? 'chip-btn-active' : ''}`}
                >
                  {presetLabel(code)}
                </button>
              ))}
            </div>
          </FormField>
          <FormField label={t('employees.staffNotes')} className="sm:col-span-2">
            <textarea
              value={staffNotes}
              onChange={(e) => setStaffNotes(e.target.value)}
              className={`${inputCls} min-h-[80px] resize-y`}
              rows={2}
              placeholder={t('employees.staffNotesPlaceholder')}
            />
          </FormField>
        </div>
      </FormSectionPanel>

      <FormSectionPanel icon={Shield} title={t('settingsHub.sectionRole')} description={t('settingsHub.sectionRoleDesc')} step={3}>
        <div className="max-w-md">
          <FormField label={t('common.role')} required>
            <select value={roleCode} onChange={(e) => setRoleCode(e.target.value)} className={selectCls}>
              {availableRoles.map((role) => (
                <option key={role.id} value={role.code}>{getRoleName(t, role.code)}</option>
              ))}
            </select>
          </FormField>
          {roleDesc && (
            <div className="mt-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs text-slate-600">
              <span className="font-medium text-slate-700">{t('settingsHub.roleHint')}：</span>
              {roleDesc}
            </div>
          )}
        </div>
      </FormSectionPanel>

      <div className={`flex flex-wrap items-center gap-3 rounded-2xl border bg-white px-5 py-4 ${layout === 'modal' ? 'mx-6 mb-6' : ''}`} style={{ borderColor: 'var(--border-subtle)' }}>
        {onCancel && (
          <BtnSecondary type="button" onClick={onCancel} disabled={loading}>
            {t('common.cancel')}
          </BtnSecondary>
        )}
        <BtnPrimary type="submit" disabled={loading}>
          {loading ? t('employees.creating') : t('employees.confirmCreate')}
        </BtnPrimary>
        {layout === 'inline' && (
          <Link to="/staff" className="ml-auto flex items-center gap-1.5 text-sm font-medium text-brand transition hover:underline">
            <Users className="h-4 w-4" />
            {t('settingsHub.viewStaffList')}
          </Link>
        )}
      </div>
    </form>
  )
}
