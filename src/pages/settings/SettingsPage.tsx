import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { UserCircle, KeyRound, Store, UserPlus, Check, Palette } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { PERMISSIONS } from '../../config/permissions'
import { CreateEmployeeForm } from '../../components/employees/CreateEmployeeForm'
import { PageShell, PageHeader, AlertBanner, SettingsCard, NavTile } from '../../components/ui/PageUI'
import type { Role } from '../../types/database'

const LINK_ITEMS = [
  { path: '/settings/profile', icon: UserCircle, labelKey: 'nav.profile', permission: PERMISSIONS.SETTINGS_PROFILE },
  { path: '/settings/password', icon: KeyRound, labelKey: 'nav.changePassword', permission: PERMISSIONS.SETTINGS_PASSWORD },
  { path: '/settings/shop', icon: Store, labelKey: 'nav.shopSettings', permission: PERMISSIONS.SETTINGS_SHOP },
] as const

const ADMIN_ROLES = new Set(['boss', 'manager'])

export function SettingsPage() {
  const { t } = useTranslation()
  const { hasPermission, profile } = useAuth()
  const location = useLocation()
  const [roles, setRoles] = useState<Role[]>([])
  const [rolesLoading, setRolesLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [createdEmail, setCreatedEmail] = useState('')

  const roleCode = profile?.role?.code
  const canCreateEmployee =
    hasPermission(PERMISSIONS.EMPLOYEES_CREATE) ||
    (roleCode != null && ADMIN_ROLES.has(roleCode))

  const { theme, setTheme, presets } = useTheme()

  useEffect(() => {
    setRolesLoading(true)
    supabase.from('roles').select('*').order('name').then(({ data }) => {
      setRoles(data ?? [])
      setRolesLoading(false)
    })
  }, [])

  useEffect(() => {
    if (location.hash === '#create-employee') {
      document.getElementById('create-employee')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash, rolesLoading])

  const notify = (email: string) => {
    setCreatedEmail(email)
    setMessage(t('settingsHub.createSuccess', { email }))
    setTimeout(() => setMessage(''), 5000)
  }

  return (
    <PageShell>
      <PageHeader title={t('settingsHub.title')} subtitle={t('settingsHub.subtitle')} />

      {message && <AlertBanner variant="success">{message}</AlertBanner>}

      <div id="create-employee" className="scroll-mt-6">
        <SettingsCard
          featured
          icon={UserPlus}
          title={t('settingsHub.createEmployee')}
          subtitle={t('settingsHub.createEmployeeDesc')}
        >
          <div className="settings-tip mb-5">
            <UserPlus className="h-5 w-5 shrink-0" />
            <p>{t('settingsHub.createEmployeeTip')}</p>
          </div>

          {!canCreateEmployee ? (
            <AlertBanner variant="warning">
              {t('settingsHub.noCreatePermission')}
              {hasPermission(PERMISSIONS.EMPLOYEES_VIEW) && (
                <>
                  {' '}
                  <Link to="/staff" className="font-medium underline">{t('settingsHub.goToStaff')}</Link>
                </>
              )}
            </AlertBanner>
          ) : rolesLoading ? (
            <div className="flex items-center gap-3 py-8">
              <div className="spinner-brand" />
              <p className="text-sm text-slate-500">{t('common.loading')}</p>
            </div>
          ) : roles.length === 0 ? (
            <AlertBanner variant="warning">{t('settingsHub.noRolesError')}</AlertBanner>
          ) : (
            <CreateEmployeeForm roles={roles} onSuccess={notify} layout="inline" />
          )}

          {createdEmail && (
            <p className="mt-4 text-xs text-slate-500">
              {t('settingsHub.lastCreated', { email: createdEmail })}
              {' · '}
              <Link to="/staff" className="text-brand hover:underline">{t('settingsHub.viewStaffList')}</Link>
            </p>
          )}
        </SettingsCard>
      </div>

      <SettingsCard icon={Palette} title={t('theme.label')} subtitle={t('theme.pick')}>
        <div className="flex flex-wrap gap-3">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setTheme(p.id)}
              className={`theme-swatch ${theme === p.id ? 'theme-swatch-active' : 'hover:border-slate-300'}`}
            >
              <span className="h-5 w-5 rounded-full ring-2 ring-white" style={{ background: p.swatch, boxShadow: '0 0 0 1px rgb(15 23 42 / 0.1)' }} />
              {t(p.labelKey)}
              {theme === p.id && <Check className="h-4 w-4" />}
            </button>
          ))}
        </div>
      </SettingsCard>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-700">{t('settingsHub.quickLinks')}</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NavTile
            featured
            to="/settings#create-employee"
            icon={UserPlus}
            title={t('settingsHub.createEmployee')}
            subtitle={t('settingsHub.createEmployeeHint')}
          />
          {LINK_ITEMS.filter((item) => hasPermission(item.permission)).map((item) => (
            <NavTile key={item.path} to={item.path} icon={item.icon} title={t(item.labelKey)} />
          ))}
        </div>
      </div>
    </PageShell>
  )
}
