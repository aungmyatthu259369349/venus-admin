import { Outlet, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Aperture } from 'lucide-react'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { ThemeSwitcher } from '../components/ThemeSwitcher'

export function AuthLayout() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen">
      <div className="auth-panel-left relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
        <div className="absolute bottom-0 left-0 h-48 w-full bg-gradient-to-t from-black/20 to-transparent" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: 'var(--accent-glow)' }}>
              <Aperture className="h-6 w-6" style={{ color: 'var(--accent-300)' }} />
            </div>
            <span className="text-xl font-bold tracking-tight">{t('brand.name')}</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher variant="dark" />
          </div>
        </div>
        <div className="relative max-w-md">
          <p className="mb-3 text-sm tracking-widest uppercase" style={{ color: 'var(--accent-300)' }}>
            Studio Pro
          </p>
          <h1 className="whitespace-pre-line text-4xl font-bold leading-[1.15] tracking-tight">
            {t('brand.tagline')}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-300">{t('brand.features')}</p>
        </div>
        <p className="relative text-sm text-slate-500">{t('common.copyright')}</p>
      </div>

      <div className="flex flex-1 items-center justify-center p-6" style={{ background: 'var(--content-bg)' }}>
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: 'linear-gradient(135deg, var(--accent-600), var(--accent-500))' }}>
                <Aperture className="h-5 w-5" />
              </div>
              <span className="font-bold text-slate-900">{t('brand.name')}</span>
            </div>
            <div className="flex gap-2">
              <ThemeSwitcher />
              <LanguageSwitcher />
            </div>
          </div>
          <div className="card-elevated p-8">
            <Outlet />
          </div>
          <p className="mt-6 text-center text-sm text-slate-400">
            <Link to="/login" className="link-brand">{t('auth.login')}</Link>
            <span className="mx-2">·</span>
            <Link to="/forgot-password" className="link-brand">{t('auth.forgotPassword')}</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
