import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { getRoleName } from '../../i18n/helpers'
import { PageShell, PageHeader, AlertBanner, BtnPrimary, SettingsCard } from '../../components/ui/PageUI'

export function ProfilePage() {
  const { t } = useTranslation()
  const { profile, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setLoading(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('id', profile.id)
    setLoading(false)
    if (error) {
      setMessage(t('errors.saveFailed', { message: error.message }))
      return
    }
    setMessage(t('profile.saveSuccess'))
    await refreshProfile()
  }

  return (
    <PageShell>
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')} />

      <div className="max-w-lg">
        <SettingsCard title={t('profile.title')}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {message && (
              <AlertBanner variant={message === t('profile.saveSuccess') ? 'success' : 'error'}>
                {message}
              </AlertBanner>
            )}

            <div>
              <label className="text-sm font-medium text-slate-700">{t('common.email')}</label>
              <input
                type="email"
                value={profile?.email ?? ''}
                disabled
                className="input-field mt-1.5 bg-slate-50 text-slate-500"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">{t('common.name')}</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">{t('common.phone')}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700">{t('common.role')}</label>
              <input
                type="text"
                value={profile?.role?.code ? getRoleName(t, profile.role.code) : ''}
                disabled
                className="input-field mt-1.5 bg-slate-50 text-slate-500"
              />
            </div>

            <BtnPrimary type="submit" disabled={loading}>
              {loading ? t('common.saving') : t('common.save')}
            </BtnPrimary>
          </form>
        </SettingsCard>
      </div>
    </PageShell>
  )
}
