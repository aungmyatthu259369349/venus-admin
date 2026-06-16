import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../lib/supabase'
import type { Permission, Role } from '../../types/database'
import { getModuleName, getPermissionName, getRoleDescription, getRoleName } from '../../i18n/helpers'
import { PageShell, PageHeader, StatusPill } from '../../components/ui/PageUI'

export function RolesPage() {
  const { t } = useTranslation()
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [rolePerms, setRolePerms] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase.from('roles').select('*').order('name'),
      supabase.from('permissions').select('*').order('module'),
      supabase.from('role_permissions').select('role_id, permissions(code)'),
    ]).then(([rolesRes, permsRes, rpRes]) => {
      setRoles(rolesRes.data ?? [])
      setPermissions(permsRes.data ?? [])

      const map: Record<string, string[]> = {}
      for (const row of rpRes.data ?? []) {
        const roleId = row.role_id as string
        const perm = row.permissions as { code: string } | { code: string }[] | null
        const code = Array.isArray(perm) ? perm[0]?.code : perm?.code
        if (!map[roleId]) map[roleId] = []
        if (code) map[roleId].push(code)
      }
      setRolePerms(map)
      setLoading(false)
    })
  }, [])

  const modules = [...new Set(permissions.map((p) => p.module))]

  return (
    <PageShell>
      <PageHeader title={t('roles.title')} subtitle={t('roles.subtitle')} />

      {loading ? (
        <p className="text-slate-400">{t('common.loading')}</p>
      ) : (
        <div className="space-y-4">
          {roles.map((role) => (
            <div key={role.id} className="card-elevated p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-semibold text-slate-800">{getRoleName(t, role.code)}</h3>
                <StatusPill variant="slate">{role.code}</StatusPill>
                <span className="text-xs text-slate-400">
                  {getRoleDescription(t, role.code)}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(rolePerms[role.id] ?? []).map((code) => (
                  <StatusPill key={code} variant="rose">
                    {getPermissionName(t, code)}
                  </StatusPill>
                ))}
              </div>
            </div>
          ))}

          <div className="card border-dashed p-5">
            <h3 className="text-sm font-medium text-slate-600">{t('roles.moduleOverview')}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {modules.map((mod) => (
                <StatusPill key={mod} variant="slate">
                  {getModuleName(t, mod)}
                </StatusPill>
              ))}
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
