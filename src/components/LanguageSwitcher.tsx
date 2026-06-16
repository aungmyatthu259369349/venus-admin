import { useTranslation } from 'react-i18next'
import { Globe } from 'lucide-react'
import { LANGUAGES, type LanguageCode } from '../i18n'

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark'
}

export function LanguageSwitcher({ variant = 'light' }: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation()

  const selectClass =
    variant === 'dark'
      ? 'bg-white/10 text-white border-white/20 focus:border-white/40'
      : 'bg-white text-slate-700 border-slate-200 focus:border-brand-500'

  return (
    <div className="flex items-center gap-2">
      <Globe className={`h-4 w-4 ${variant === 'dark' ? 'text-white/70' : 'text-slate-400'}`} />
      <select
        value={i18n.language}
        onChange={(e) => i18n.changeLanguage(e.target.value as LanguageCode)}
        aria-label={t('language.label')}
        className={`rounded-lg border px-2 py-1 text-xs outline-none ${selectClass}`}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  )
}
