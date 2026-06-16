import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Search, User, ClipboardList } from 'lucide-react'
import { globalSearch } from '../../lib/globalSearch'

export function GlobalSearch() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<Awaited<ReturnType<typeof globalSearch>> | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults(null)
      return
    }
    setLoading(true)
    setResults(await globalSearch(q))
    setLoading(false)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => search(query), 300)
    return () => clearTimeout(timer)
  }, [query, search])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const hasResults = results && (results.customers.length > 0 || results.orders.length > 0)
  const showPanel = open && query.trim().length >= 2

  const go = (path: string) => {
    navigate(path)
    setQuery('')
    setOpen(false)
    setResults(null)
  }

  return (
    <div ref={wrapRef} className="relative min-w-0 flex-1 max-w-md">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder={t('globalSearch.placeholder')}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
      />

      {showPanel && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {loading ? (
            <p className="px-4 py-3 text-sm text-slate-400">{t('common.loading')}</p>
          ) : !hasResults ? (
            <p className="px-4 py-3 text-sm text-slate-400">{t('globalSearch.noResults')}</p>
          ) : (
            <>
              {results!.customers.length > 0 && (
                <div className="border-b border-slate-100 px-2 py-1">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {t('nav.customers')}
                  </p>
                  {results!.customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => go(`/customers/${c.id}`)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <User className="h-4 w-4 shrink-0 text-brand" />
                      <span className="font-medium">{c.full_name}</span>
                      {c.phone && <span className="text-xs text-slate-400">{c.phone}</span>}
                    </button>
                  ))}
                </div>
              )}
              {results!.orders.length > 0 && (
                <div className="px-2 py-1">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {t('nav.orders')}
                  </p>
                  {results!.orders.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => go(`/orders/${o.id}`)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <ClipboardList className="h-4 w-4 shrink-0 text-brand" />
                      <span className="font-medium">{o.order_number}</span>
                      {o.customer_name && <span className="text-xs text-slate-400">{o.customer_name}</span>}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
