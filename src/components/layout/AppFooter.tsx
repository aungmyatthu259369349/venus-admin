import { useTranslation } from 'react-i18next'

export function AppFooter() {
  const { t } = useTranslation()
  return (
    <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
      <span>{t('footer.copyright')}</span>
      <span>{t('footer.version')}</span>
    </footer>
  )
}
