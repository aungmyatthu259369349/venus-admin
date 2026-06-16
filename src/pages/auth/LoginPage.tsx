import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogIn } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AlertBanner } from '../../components/ui/PageUI'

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
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <LogIn className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('auth.employeeLogin')}</h2>
          <p className="text-sm text-slate-500">{t('auth.loginHint')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner variant="error">{error}</AlertBanner>}

        <div>
          <label className="text-sm font-medium text-slate-700">{t('common.email')}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input-field mt-1.5"
            placeholder="name@studio.com"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">{t('common.password')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="input-field mt-1.5"
            placeholder="••••••••"
          />
        </div>

        <div className="text-right">
          <Link to="/forgot-password" className="text-sm font-medium text-brand hover:underline">
            {t('auth.forgotPasswordQuestion')}
          </Link>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
          {loading ? t('auth.loggingIn') : t('auth.login')}
        </button>
      </form>
    </div>
  )
}
