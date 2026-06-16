import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { KeyRound } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AuthFormHeader } from '../../components/auth/AuthFormHeader'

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
      <AuthFormHeader
        icon={KeyRound}
        title={t('auth.resetPassword')}
        hint={t('auth.resetHint')}
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <div className="auth-alert-error">{error}</div>}

        <div>
          <label className="auth-label">{t('auth.newPassword')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="auth-input"
            placeholder="••••••••"
          />
        </div>

        <div>
          <label className="auth-label">{t('auth.confirmPassword')}</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="auth-input"
            placeholder="••••••••"
          />
        </div>

        <button type="submit" disabled={loading} className="auth-btn-submit">
          {loading ? t('common.saving') : t('auth.saveNewPassword')}
        </button>
      </form>
    </div>
  )
}
