import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Trans } from 'react-i18next'
import { KeyRound } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AlertBanner } from '../../components/ui/PageUI'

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
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <KeyRound className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">{t('auth.emailSent')}</h2>
        </div>
        <p className="text-sm text-slate-500">
          <Trans i18nKey="auth.emailSentHint" values={{ email }} components={{ strong: <strong /> }} />
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block text-sm font-medium text-brand hover:underline"
        >
          {t('auth.backToLogin')}
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('auth.forgotPassword')}</h2>
          <p className="text-sm text-slate-500">{t('auth.forgotHint')}</p>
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

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full justify-center py-3"
        >
          {loading ? t('auth.sending') : t('auth.sendResetLink')}
        </button>

        <Link to="/login" className="block text-center text-sm font-medium text-brand hover:underline">
          {t('auth.backToLogin')}
        </Link>
      </form>
    </div>
  )
}
