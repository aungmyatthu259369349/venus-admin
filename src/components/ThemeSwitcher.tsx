import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Palette, Check } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'

export function ThemeSwitcher() {
  const { t } = useTranslation()
  const { theme, setTheme, presets } = useTheme()
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
        title={t('theme.label')}
      >
        <Palette className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{t('theme.label')}</span>
        <span
          className="h-3.5 w-3.5 rounded-full ring-1 ring-slate-200"
          style={{ background: presets.find((p) => p.id === theme)?.swatch }}
        />
      </button>

      {open && (
        <>
          <button type="button" className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
            <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {t('theme.pick')}
            </p>
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => { setTheme(p.id); setOpen(false) }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <span className="h-4 w-4 rounded-full ring-1 ring-slate-200" style={{ background: p.swatch }} />
                <span className="flex-1 text-left">{t(p.labelKey)}</span>
                {theme === p.id && <Check className="h-4 w-4 text-brand-600" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
