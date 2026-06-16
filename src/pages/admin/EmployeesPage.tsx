import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, ListTodo, BarChart3 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { PERMISSIONS } from '../../config/permissions'
import { CreateEmployeeModal } from '../../components/employees/CreateEmployeeModal'
import { Pagination } from '../../components/ui/Pagination'
import { useClientPagination } from '../../hooks/useClientPagination'
import { updateEmployee, fetchEmployeeTasks, fetchEmployeePerformance } from '../../lib/staff'
import { formatMoney } from '../../lib/dashboard'
import { getRoleName } from '../../i18n/helpers'
import {
  PageShell, PageHeader, BtnPrimary, IconBtn, AlertBanner,
  DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'
import type { Profile, Role } from '../../types/database'
import type { StaffPerformance } from '../../types/business'

export function EmployeesPage() {
  const { t, i18n } = useTranslation()
  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'zh-CN'
  const { hasPermission, profile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [employees, setEmployees] = useState<(Profile & { role: Role })[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editEmp, setEditEmp] = useState<(Profile & { role: Role }) | null>(null)
  const [tasksEmp, setTasksEmp] = useState<(Profile & { role: Role }) | null>(null)
  const [perfEmp, setPerfEmp] = useState<(Profile & { role: Role }) | null>(null)
  const [message, setMessage] = useState('')

  const canCreate = hasPermission(PERMISSIONS.EMPLOYEES_CREATE) || profile?.role?.code === 'boss' || profile?.role?.code === 'manager'
  const canEdit = hasPermission(PERMISSIONS.EMPLOYEES_EDIT)
  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(employees)

  const loadData = useCallback(async () => {
    const [empRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*, role:roles(*)').order('created_at'),
      supabase.from('roles').select('*').order('name'),
    ])
    setEmployees((empRes.data as (Profile & { role: Role })[]) ?? [])
    setRoles(roleRes.data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    const focusId = searchParams.get('focus')
    if (!focusId || employees.length === 0) return
    const emp = employees.find((e) => e.id === focusId)
    if (!emp) return
    if (searchParams.get('perf') === '1') setPerfEmp(emp)
    setSearchParams({}, { replace: true })
  }, [employees, searchParams, setSearchParams])

  const toggleActive = async (emp: Profile) => {
    if (!canEdit) return
    await updateEmployee(emp.id, { is_active: !emp.is_active })
    setEmployees((prev) => prev.map((e) => (e.id === emp.id ? { ...e, is_active: !e.is_active } : e)))
    setMessage(emp.is_active ? t('employees.deactivated') : t('employees.activated'))
    setTimeout(() => setMessage(''), 3000)
  }

  return (
    <PageShell>
      <PageHeader
        title={t('employees.title')}
        subtitle={t('employees.summary', { count: employees.length, roles: roles.length })}
        action={canCreate && (
          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>
            {t('employees.add')}
          </BtnPrimary>
        )}
      />

      {message && <AlertBanner variant="success">{message}</AlertBanner>}

      <DataPanel scroll>
        <table className="data-table min-w-[900px]">
          <thead>
            <tr>
              <th>{t('common.name')}</th>
              <th>{t('employees.jobTitle')}</th>
              <th>{t('common.phone')}</th>
              <th>{t('employees.loginAccount')}</th>
              <th>{t('common.role')}</th>
              <th>{t('employees.hireDate')}</th>
              <th>{t('common.status')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoading colSpan={8} message={t('common.loading')} />
            ) : employees.length === 0 ? (
              <TableEmpty colSpan={8} message={canCreate ? t('employees.emptyCanCreate') : t('employees.empty')} />
            ) : paged.map((emp) => (
              <tr key={emp.id}>
                <td className="font-medium">{emp.full_name}</td>
                <td className="text-slate-500">{emp.job_title ?? t('common.dash')}</td>
                <td className="text-slate-500">{emp.phone ?? t('common.dash')}</td>
                <td>{emp.email}</td>
                <td>
                  <StatusPill variant="slate">{emp.role?.code ? getRoleName(t, emp.role.code) : ''}</StatusPill>
                </td>
                <td className="text-slate-500">{emp.hire_date ?? t('common.dash')}</td>
                <td>
                  <StatusPill variant={emp.is_active ? 'emerald' : 'rose'}>
                    {emp.is_active ? t('employees.active') : t('employees.inactive')}
                  </StatusPill>
                </td>
                <td>
                  <div className="flex flex-wrap items-center gap-1">
                    <IconBtn icon={ListTodo} variant="slate" onClick={() => setTasksEmp(emp)} title={t('employees.viewTasks')} />
                    <IconBtn icon={BarChart3} variant="slate" onClick={() => setPerfEmp(emp)} title={t('employees.viewPerformance')} />
                    {canEdit && (
                      <>
                        <IconBtn icon={Pencil} variant="slate" onClick={() => setEditEmp(emp)} title={t('common.edit')} />
                        <button onClick={() => toggleActive(emp)} className="text-xs text-brand hover:underline">
                          {emp.is_active ? t('employees.deactivate') : t('employees.activate')}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />
      </DataPanel>

      {showCreate && <CreateEmployeeModal roles={roles} onClose={() => setShowCreate(false)} onSuccess={() => { setMessage(t('employees.createSuccess')); loadData(); setTimeout(() => setMessage(''), 3000) }} />}
      {editEmp && <EditEmployeeModal employee={editEmp} roles={roles} onClose={() => setEditEmp(null)} onSaved={loadData} />}
      {tasksEmp && <TasksModal employee={tasksEmp} onClose={() => setTasksEmp(null)} />}
      {perfEmp && <PerformanceModal employee={perfEmp} locale={locale} onClose={() => setPerfEmp(null)} />}
    </PageShell>
  )
}

function EditEmployeeModal({ employee, roles, onClose, onSaved }: { employee: Profile & { role: Role }; roles: Role[]; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    full_name: employee.full_name,
    phone: employee.phone ?? '',
    role_id: employee.role_id,
    job_title: employee.job_title ?? '',
    hire_date: employee.hire_date ?? '',
    staff_notes: employee.staff_notes ?? '',
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateEmployee(employee.id, {
      full_name: form.full_name,
      phone: form.phone || null,
      role_id: form.role_id,
      job_title: form.job_title || null,
      hire_date: form.hire_date || null,
      staff_notes: form.staff_notes || null,
    })
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={submit} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">{t('employees.edit')}</h2>
        <div className="mt-4 space-y-3">
          <Field label={t('common.name')} value={form.full_name} onChange={(v) => setForm((f) => ({ ...f, full_name: v }))} required />
          <Field label={t('employees.jobTitle')} value={form.job_title} onChange={(v) => setForm((f) => ({ ...f, job_title: v }))} />
          <Field label={t('common.phone')} value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
          <Field label={t('employees.loginAccount')} value={employee.email} onChange={() => {}} disabled />
          <div>
            <label className="text-sm font-medium">{t('common.role')}</label>
            <select value={form.role_id} onChange={(e) => setForm((f) => ({ ...f, role_id: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm">
              {roles.map((r) => <option key={r.id} value={r.id}>{getRoleName(t, r.code)}</option>)}
            </select>
          </div>
          <Field label={t('employees.hireDate')} value={form.hire_date} onChange={(v) => setForm((f) => ({ ...f, hire_date: v }))} type="date" />
          <div>
            <label className="text-sm font-medium">{t('common.notes')}</label>
            <textarea value={form.staff_notes} onChange={(e) => setForm((f) => ({ ...f, staff_notes: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" rows={3} />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border py-2 text-sm">{t('common.cancel')}</button>
          <button type="submit" className="flex-1 rounded-lg bg-brand-600 py-2 text-sm text-white">{t('common.save')}</button>
        </div>
      </form>
    </div>
  )
}

function TasksModal({ employee, onClose }: { employee: Profile; onClose: () => void }) {
  const { t } = useTranslation()
  const [tasks, setTasks] = useState<Awaited<ReturnType<typeof fetchEmployeeTasks>> | null>(null)

  useEffect(() => { fetchEmployeeTasks(employee.id).then(setTasks) }, [employee.id])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">{t('employees.tasksTitle', { name: employee.full_name })}</h2>
        {!tasks ? <p className="mt-4 text-slate-400">{t('common.loading')}</p> : (
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <h3 className="font-medium">{t('employees.shootTasks')}</h3>
              {tasks.shootTasks.length === 0 ? <p className="text-slate-400">{t('common.noRecords')}</p> : (
                <ul className="mt-2 space-y-1">
                  {tasks.shootTasks.map((task) => (
                    <li key={task.id} className="rounded border px-3 py-2">
                      {(task.order as { order_number?: string } | null)?.order_number} · {task.shoot_date} · {task.status}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="font-medium">{t('employees.editingTasks')}</h3>
              {tasks.editingTasks.length === 0 ? <p className="text-slate-400">{t('common.noRecords')}</p> : (
                <ul className="mt-2 space-y-1">
                  {tasks.editingTasks.map((task) => (
                    <li key={task.id} className="rounded border px-3 py-2">
                      {(task.order as { order_number?: string } | null)?.order_number} · {task.deadline ?? '—'} · {task.status}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-lg border py-2 text-sm">{t('common.close')}</button>
      </div>
    </div>
  )
}

function PerformanceModal({ employee, locale, onClose }: { employee: Profile; locale: string; onClose: () => void }) {
  const { t } = useTranslation()
  const [perf, setPerf] = useState<StaffPerformance | null | undefined>(undefined)

  useEffect(() => { fetchEmployeePerformance(employee.id).then(setPerf) }, [employee.id])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">{t('employees.performanceTitle', { name: employee.full_name })}</h2>
        {perf === undefined ? <p className="mt-4 text-slate-400">{t('common.loading')}</p> : !perf ? (
          <p className="mt-4 text-slate-400">{t('employees.noPerformance')}</p>
        ) : (
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span>{t('employees.orderCount')}</span><span className="font-bold">{perf.order_count}</span></div>
            <div className="flex justify-between"><span>{t('employees.totalRevenue')}</span><span className="font-bold text-brand">{formatMoney(perf.total_revenue, locale)}</span></div>
          </div>
        )}
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-lg border py-2 text-sm">{t('common.close')}</button>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, type = 'text', required, disabled }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; disabled?: boolean
}) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} disabled={disabled} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm disabled:bg-slate-50" />
    </div>
  )
}
