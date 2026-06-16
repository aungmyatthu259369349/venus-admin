import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { PageShell, PageHeader, AlertBanner, BtnPrimary, SettingsCard } from '../../components/ui/PageUI'

export function ChangePasswordPage() {
  const { t } = useTranslation()
  const { updatePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) {
      setError(t('errors.passwordMismatch'))
      return
    }
    if (password.length < 6) {
      setError(t('errors.newPasswordMinLength'))
      return
    }
    setError('')
    setLoading(true)
    const { error: err } = await updatePassword(password)
    setLoading(false)
    if (err) {
      setError(err)
      return
    }
    setSuccess(true)
    setCurrent('')
    setPassword('')
    setConfirm('')
  }

  return (
    <PageShell>
      <PageHeader title={t('auth.changePasswordTitle')} subtitle={t('auth.changePasswordHint')} />

      <div className="max-w-lg">
        <SettingsCard title={t('auth.changePasswordTitle')}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            {success && (
              <AlertBanner variant="success">{t('auth.passwordChanged')}</AlertBanner>
            )}

            <div>
              <label className="text-sm font-medium text-slate-700">{t('auth.currentPassword')}</label>
              <input
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">{t('auth.newPassword')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">{t('auth.confirmNewPassword')}</label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                className="input-field mt-1.5"
              />
            </div>

            <BtnPrimary type="submit" disabled={loading}>
              {loading ? t('common.saving') : t('auth.changePasswordTitle')}
            </BtnPrimary>
          </form>
        </SettingsCard>
      </div>
    </PageShell>
  )
}
