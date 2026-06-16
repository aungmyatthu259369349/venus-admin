import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogIn } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AuthFormHeader } from '../../components/auth/AuthFormHeader'

export function LoginPage() {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: err } = await signIn(email, password)
    setLoading(false)
    if (err) {
      setError(
        err === 'account_disabled'
          ? t('errors.accountDisabled')
          : err === 'Invalid login credentials'
            ? t('errors.invalidCredentials')
            : err
      )
      return
    }
    navigate('/dashboard')
  }

  return (
    <div>
      <AuthFormHeader
        icon={LogIn}
        title={t('auth.employeeLogin')}
        hint={t('auth.loginHint')}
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

        <div>
          <label className="auth-label">{t('common.password')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="auth-input"
            placeholder="••••••••"
          />
        </div>

        <div className="text-right">
          <Link to="/forgot-password" className="auth-link">
            {t('auth.forgotPasswordQuestion')}
          </Link>
        </div>

        <button type="submit" disabled={loading} className="auth-btn-submit">
          {loading ? t('auth.loggingIn') : t('auth.login')}
        </button>
      </form>
    </div>
  )
}
