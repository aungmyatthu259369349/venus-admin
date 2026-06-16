import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../lib/supabase'
import type { LoginLog } from '../../types/database'
import {
  PageShell, PageHeader, DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'

const LOCALE_MAP: Record<string, string> = {
  zh: 'zh-CN',
  en: 'en-US',
  my: 'my-MM',
}

export function LoginLogsPage() {
  const { t, i18n } = useTranslation()
  const [logs, setLogs] = useState<LoginLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('login_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => {
        setLogs(data ?? [])
        setLoading(false)
      })
  }, [])

  const dateLocale = LOCALE_MAP[i18n.language] ?? 'zh-CN'

  return (
    <PageShell>
      <PageHeader title={t('loginLogs.title')} subtitle={t('loginLogs.subtitle')} />

      <DataPanel>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('loginLogs.time')}</th>
              <th>{t('common.email')}</th>
              <th>{t('common.status')}</th>
              <th>{t('loginLogs.device')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoading colSpan={4} message={t('common.loading')} />
            ) : logs.length === 0 ? (
              <TableEmpty colSpan={4} message={t('common.noRecords')} />
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="text-slate-600">
                    {new Date(log.created_at).toLocaleString(dateLocale)}
                  </td>
                  <td>{log.email}</td>
                  <td>
                    <StatusPill variant={log.success ? 'emerald' : 'rose'}>
                      {log.success ? t('common.success') : t('common.failed')}
                    </StatusPill>
                  </td>
                  <td className="max-w-xs truncate text-slate-400">
                    {log.user_agent ?? t('common.dash')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </DataPanel>
    </PageShell>
  )
}
