export type ThemeId = 'vision' | 'champagne' | 'ocean' | 'ink' | 'forest'

export interface ThemePreset {
  id: ThemeId
  labelKey: string
  swatch: string
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'vision', labelKey: 'theme.vision', swatch: '#3b82f6' },
  { id: 'champagne', labelKey: 'theme.champagne', swatch: '#b8956b' },
  { id: 'ocean', labelKey: 'theme.ocean', swatch: '#0d9488' },
  { id: 'ink', labelKey: 'theme.ink', swatch: '#6366f1' },
  { id: 'forest', labelKey: 'theme.forest', swatch: '#059669' },
]

const STORAGE_KEY = 'studio-admin-theme'

export function getStoredTheme(): ThemeId {
  const v = localStorage.getItem(STORAGE_KEY) as ThemeId | null
  return THEME_PRESETS.some((p) => p.id === v) ? v! : 'vision'
}

export function storeTheme(id: ThemeId) {
  localStorage.setItem(STORAGE_KEY, id)
}

export function applyTheme(id: ThemeId) {
  document.documentElement.setAttribute('data-theme', id)
}
