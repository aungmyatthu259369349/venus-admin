import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { KeyRound } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AlertBanner } from '../../components/ui/PageUI'

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) {
      setError(t('errors.passwordMismatch'))
      return
    }
    if (password.length < 6) {
      setError(t('errors.passwordMinLength'))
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
    navigate('/dashboard')
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('auth.resetPassword')}</h2>
          <p className="text-sm text-slate-500">{t('auth.resetHint')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner variant="error">{error}</AlertBanner>}

        <div>
          <label className="text-sm font-medium text-slate-700">{t('auth.newPassword')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="input-field mt-1.5"
            placeholder="••••••••"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">{t('auth.confirmPassword')}</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="input-field mt-1.5"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full justify-center py-3"
        >
          {loading ? t('common.saving') : t('auth.saveNewPassword')}
        </button>
      </form>
    </div>
  )
}
