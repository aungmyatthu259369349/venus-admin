import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Trans } from 'react-i18next'
import { KeyRound } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AuthFormHeader } from '../../components/auth/AuthFormHeader'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: err } = await resetPassword(email)
    setLoading(false)
    if (err) {
      setError(err)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="text-center">
        <AuthFormHeader icon={KeyRound} title={t('auth.emailSent')} />
        <p className="auth-form-hint">
          <Trans i18nKey="auth.emailSentHint" values={{ email }} components={{ strong: <strong className="text-white" /> }} />
        </p>
        <Link to="/login" className="auth-link mt-6 inline-block">
          {t('auth.backToLogin')}
        </Link>
      </div>
    )
  }

  return (
    <div>
      <AuthFormHeader
        icon={KeyRound}
        title={t('auth.forgotPassword')}
        hint={t('auth.forgotHint')}
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <div className="auth-alert-error">{error}</div>}

        <div>
          <label className="auth-label">{t('common.email')}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="auth-input"
            placeholder={t('auth.emailPlaceholder')}
          />
        </div>

        <button type="submit" disabled={loading} className="auth-btn-submit">
          {loading ? t('auth.sending') : t('auth.sendResetLink')}
        </button>

        <Link to="/login" className="auth-link block text-center">
          {t('auth.backToLogin')}
        </Link>
      </form>
    </div>
  )
}
