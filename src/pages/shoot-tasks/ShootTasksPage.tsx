import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Check, Pencil, Camera } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { supabase } from '../../lib/supabase'

import { fetchShootTasks, createShootTask, updateShootTask, completeShootTask } from '../../lib/shootTasks'

import { getShootTaskRoleLabel, getShootTaskStatusLabel } from '../../i18n/helpers'

import { DriveLinkInput } from '../../components/ui/DriveLinkInput'

import { Pagination } from '../../components/ui/Pagination'

import { useClientPagination, PAGE_SIZE } from '../../hooks/useClientPagination'

import {

  FormModal, FormModalBody, FormField, FormFooter, inputCls, selectCls,

} from '../../components/ui/FormModal'

import {
  PageShell, PageHeader, BtnPrimary, TabBar, IconBtn,
  DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'

import type { ShootTask, ShootTaskRole } from '../../types/business'



type Tab = 'today' | 'photographer' | 'makeup'



export function ShootTasksPage() {

  const { t } = useTranslation()

  const { hasPermission } = useAuth()

  const [tab, setTab] = useState<Tab>('today')

  const [tasks, setTasks] = useState<ShootTask[]>([])

  const [loading, setLoading] = useState(true)

  const [showCreate, setShowCreate] = useState(false)

  const [editTask, setEditTask] = useState<ShootTask | null>(null)

  const canEdit = hasPermission(PERMISSIONS.SHOOT_TASKS_EDIT)

  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(tasks, PAGE_SIZE, tab)



  const load = async () => {

    setLoading(true)

    const opts = tab === 'today' ? { today: true } : { role: tab as ShootTaskRole }

    setTasks(await fetchShootTasks(opts))

    setLoading(false)

  }



  useEffect(() => { load() }, [tab])



  const tabs: { key: Tab; label: string }[] = [

    { key: 'today', label: t('shootTasks.todayList') },

    { key: 'photographer', label: t('shootTasks.photographerTasks') },

    { key: 'makeup', label: t('shootTasks.makeupTasks') },

  ]



  const statusVariant: Record<string, 'slate' | 'amber' | 'emerald'> = {

    pending: 'slate',

    in_progress: 'amber',

    completed: 'emerald',

  }



  return (

    <PageShell>

      <PageHeader

        title={t('shootTasks.title')}

        action={canEdit && (

          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>

            {t('shootTasks.add')}

          </BtnPrimary>

        )}

      />



      <TabBar tabs={tabs} active={tab} onChange={setTab} />



      <DataPanel>

        <table className="data-table">

          <thead>

            <tr>

              <th>{t('shootTasks.order')}</th>

              <th>{t('shootTasks.role')}</th>

              <th>{t('shootTasks.assignee')}</th>

              <th>{t('shootTasks.shootDate')}</th>

              <th>{t('shootTasks.status')}</th>

              <th>{t('shootTasks.rawPhotosUrl')}</th>

              {canEdit && <th>{t('common.actions')}</th>}

            </tr>

          </thead>

          <tbody>

            {loading ? (

              <TableLoading colSpan={canEdit ? 7 : 6} message={t('common.loading')} />

            ) : tasks.length === 0 ? (

              <TableEmpty colSpan={canEdit ? 7 : 6} message={t('shootTasks.empty')} />

            ) : paged.map((task) => (

              <tr key={task.id}>

                <td>

                  <div className="font-medium">{task.order?.order_number ?? '—'}</div>

                  <div className="text-xs text-slate-400">{task.order?.customer?.full_name}</div>

                </td>

                <td>{getShootTaskRoleLabel(t, task.task_role)}</td>

                <td>{task.assignee?.full_name ?? '—'}</td>

                <td>{task.shoot_date ?? '—'}</td>

                <td>

                  <StatusPill variant={statusVariant[task.status] ?? 'slate'}>

                    {getShootTaskStatusLabel(t, task.status)}

                  </StatusPill>

                </td>

                <td className="max-w-[120px] truncate">

                  {task.raw_photos_url ? (

                    <a href={task.raw_photos_url} target="_blank" rel="noreferrer" className="text-brand hover:underline">{t('common.view')}</a>

                  ) : '—'}

                </td>

                {canEdit && (

                  <td>

                    <div className="flex gap-1">

                      <IconBtn icon={Pencil} variant="slate" onClick={() => setEditTask(task)} title={t('common.edit')} />

                      {task.status !== 'completed' && (

                        <IconBtn

                          icon={Check}

                          variant="emerald"

                          onClick={() => completeShootTask(task.id).then(load)}

                          title={t('shootTasks.confirmComplete')}

                        />

                      )}

                    </div>

                  </td>

                )}

              </tr>

            ))}

          </tbody>

        </table>

        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />

      </DataPanel>



      {(showCreate || editTask) && (

        <TaskFormModal task={editTask} onClose={() => { setShowCreate(false); setEditTask(null) }} onSaved={load} />

      )}

    </PageShell>

  )

}



function TaskFormModal({ task, onClose, onSaved }: { task: ShootTask | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [orders, setOrders] = useState<{ id: string; order_number: string }[]>([])

  const [staff, setStaff] = useState<{ id: string; full_name: string; role?: { code: string } }[]>([])

  const [form, setForm] = useState({

    order_id: task?.order_id ?? '',

    task_role: task?.task_role ?? 'photographer' as ShootTaskRole,

    assignee_id: task?.assignee_id ?? '',

    shoot_date: task?.shoot_date ?? new Date().toISOString().slice(0, 10),

    status: task?.status ?? 'pending',

    raw_photos_url: task?.raw_photos_url ?? '',

    notes: task?.notes ?? '',

  })



  useEffect(() => {

    Promise.all([

      supabase.from('orders').select('id, order_number').order('created_at', { ascending: false }).limit(50),

      supabase.from('profiles').select('id, full_name, role:roles(code)').eq('is_active', true),

    ]).then(([ordersRes, staffRes]) => {

      setOrders(ordersRes.data ?? [])

      setStaff((staffRes.data ?? []).map((s) => ({

        id: s.id as string,

        full_name: s.full_name as string,

        role: { code: (Array.isArray(s.role) ? s.role[0]?.code : (s.role as { code: string } | null)?.code) ?? '' },

      })))

    })

  }, [])



  const filteredStaff = staff.filter((s) =>

    form.task_role === 'photographer' ? s.role?.code === 'photographer' : s.role?.code === 'makeup'

  )



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      order_id: form.order_id,

      task_role: form.task_role,

      assignee_id: form.assignee_id || null,

      shoot_date: form.shoot_date || null,

      status: form.status as ShootTask['status'],

      raw_photos_url: form.raw_photos_url || null,

      notes: form.notes || null,

    }

    if (task) await updateShootTask(task.id, data)

    else await createShootTask(data)

    onSaved()

    onClose()

  }



  return (

    <FormModal

      title={task ? t('shootTasks.edit') : t('shootTasks.add')}

      icon={Camera}

      onClose={onClose}

      onSubmit={submit}

    >

      <FormModalBody>

        <FormField label={t('shootTasks.order')} required>

          <select value={form.order_id} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} required className={selectCls}>

            <option value="">{t('common.select')}</option>

            {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}

          </select>

        </FormField>

        <FormField label={t('shootTasks.role')}>

          <select value={form.task_role} onChange={(e) => setForm((f) => ({ ...f, task_role: e.target.value as ShootTaskRole, assignee_id: '' }))} className={selectCls}>

            <option value="photographer">{t('shootTasks.role_photographer')}</option>

            <option value="makeup">{t('shootTasks.role_makeup')}</option>

          </select>

        </FormField>

        <FormField label={t('shootTasks.assignee')}>

          <select value={form.assignee_id} onChange={(e) => setForm((f) => ({ ...f, assignee_id: e.target.value }))} className={selectCls}>

            <option value="">{t('common.select')}</option>

            {filteredStaff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}

          </select>

        </FormField>

        <FormField label={t('shootTasks.shootDate')}>

          <input type="date" value={form.shoot_date} onChange={(e) => setForm((f) => ({ ...f, shoot_date: e.target.value }))} className={inputCls} />

        </FormField>

        <DriveLinkInput

          value={form.raw_photos_url}

          onChange={(v) => setForm((f) => ({ ...f, raw_photos_url: v }))}

          label={t('shootTasks.rawPhotosUrl')}

        />

        <FormField label={t('common.notes')}>

          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} rows={3} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}

