import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Aperture } from 'lucide-react'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { ThemeSwitcher } from '../components/ThemeSwitcher'

export function AuthLayout() {
  const { t } = useTranslation()

  return (
    <div className="auth-shell">
      <div className="auth-bg" aria-hidden />

      <header className="auth-topbar">
        <div className="flex items-center gap-3">
          <div className="auth-logo-badge">
            <Aperture className="h-5 w-5" />
          </div>
          <span className="text-sm font-semibold tracking-wide text-white/95 md:text-base">
            {t('brand.name')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <LanguageSwitcher variant="dark" />
        </div>
      </header>

      <div className="auth-body">
        <section className="auth-hero hidden lg:flex">
          <div className="auth-hero-content">
            <p className="auth-studio-name">{t('brand.studioName')}</p>
            <h1 className="auth-hero-title">{t('brand.tagline')}</h1>
            <p className="auth-hero-features">{t('brand.features')}</p>
          </div>
          <p className="auth-hero-copy">{t('brand.copyright')}</p>
        </section>

        <section className="auth-panel">
          <div className="auth-mobile-brand lg:hidden">
            <div className="auth-logo-badge">
              <Aperture className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-white/70">
                {t('brand.studioName')}
              </p>
              <p className="text-sm font-semibold text-white">{t('brand.name')}</p>
            </div>
          </div>

          <div className="auth-glass-card">
            <Outlet />
          </div>
        </section>
      </div>
    </div>
  )
}
