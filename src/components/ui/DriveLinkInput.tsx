import { Link2, ClipboardPaste } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface DriveLinkInputProps {
  value: string
  onChange: (v: string) => void
  label?: string
  placeholder?: string
}

export function DriveLinkInput({ value, onChange, label, placeholder }: DriveLinkInputProps) {
  const { t } = useTranslation()

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) onChange(text.trim())
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/50 p-4">
      <div className="flex items-center gap-2 text-violet-700">
        <Link2 className="h-5 w-5" />
        <span className="text-sm font-medium">{label ?? t('driveLink.title')}</span>
      </div>
      <p className="mt-1 text-xs text-violet-600/80">{t('driveLink.hint')}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? t('driveLink.placeholder')}
          className="flex-1 rounded-lg border border-violet-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400"
        />
        <button
          type="button"
          onClick={paste}
          className="flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
        >
          <ClipboardPaste className="h-4 w-4" />
          {t('driveLink.paste')}
        </button>
      </div>
      {value && (
        <a href={value} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-violet-700 underline">
          {t('driveLink.open')}
        </a>
      )}
    </div>
  )
}
