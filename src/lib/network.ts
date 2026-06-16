export function isNetworkError(err: unknown): boolean {
  if (!err) return false
  const msg = (err as Error).message?.toLowerCase() ?? ''
  return (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('load failed') ||
    (err as { code?: string }).code === 'PGRST301'
  )
}

export function formatLoadError(err: unknown, t: (key: string) => string): string {
  if (isNetworkError(err)) return t('errors.network')
  return (err as Error).message || t('errors.loadFailed')
}
