import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Pencil, Image } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { supabase } from '../../lib/supabase'

import { fetchEditingTasks, createEditingTask, updateEditingTask } from '../../lib/editing'

import { getEditingStatusLabel, getAllEditingStatuses } from '../../i18n/helpers'

import { DriveLinkInput } from '../../components/ui/DriveLinkInput'

import { Pagination } from '../../components/ui/Pagination'

import { useClientPagination } from '../../hooks/useClientPagination'

import {

  FormModal, FormModalBody, FormField, FormFooter, inputCls, selectCls,

} from '../../components/ui/FormModal'

import {
  PageShell, PageHeader, BtnPrimary, IconBtn,
  DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'

import type { EditingStatus, EditingTask } from '../../types/business'



export function EditingPage() {

  const { t } = useTranslation()

  const { hasPermission } = useAuth()

  const [tasks, setTasks] = useState<EditingTask[]>([])

  const [loading, setLoading] = useState(true)

  const [showCreate, setShowCreate] = useState(false)

  const [editTask, setEditTask] = useState<EditingTask | null>(null)

  const canEdit = hasPermission(PERMISSIONS.EDITING_EDIT)

  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(tasks)



  const load = async () => {

    setLoading(true)

    setTasks(await fetchEditingTasks())

    setLoading(false)

  }



  useEffect(() => { load() }, [])



  const statusVariant: Record<EditingStatus, 'slate' | 'amber' | 'blue' | 'emerald'> = {

    pending: 'slate',

    editing: 'amber',

    pending_review: 'blue',

    client_revision: 'amber',

    completed: 'emerald',

  }



  return (

    <PageShell>

      <PageHeader

        title={t('editing.title')}

        action={canEdit && (

          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>

            {t('editing.add')}

          </BtnPrimary>

        )}

      />



      <DataPanel>

        <table className="data-table">

          <thead>

            <tr>

              <th>{t('editing.order')}</th>

              <th>{t('editing.editor')}</th>

              <th>{t('editing.retouchCount')}</th>

              <th>{t('editing.deadline')}</th>

              <th>{t('editing.status')}</th>

              <th>{t('editing.retouchedUrl')}</th>

              {canEdit && <th>{t('common.actions')}</th>}

            </tr>

          </thead>

          <tbody>

            {loading ? (

              <TableLoading colSpan={canEdit ? 7 : 6} message={t('common.loading')} />

            ) : tasks.length === 0 ? (

              <TableEmpty colSpan={canEdit ? 7 : 6} message={t('editing.empty')} />

            ) : paged.map((task) => (

              <tr key={task.id}>

                <td>

                  <div className="font-medium">{task.order?.order_number ?? '—'}</div>

                  <div className="text-xs text-slate-400">{task.order?.customer?.full_name}</div>

                </td>

                <td>{task.editor?.full_name ?? '—'}</td>

                <td>{task.retouch_count}</td>

                <td>{task.deadline ?? '—'}</td>

                <td>

                  <StatusPill variant={statusVariant[task.status]}>

                    {getEditingStatusLabel(t, task.status)}

                  </StatusPill>

                </td>

                <td>

                  {task.retouched_url ? (

                    <a href={task.retouched_url} target="_blank" rel="noreferrer" className="text-brand hover:underline">{t('common.view')}</a>

                  ) : '—'}

                </td>

                {canEdit && (

                  <td>

                    <IconBtn icon={Pencil} variant="rose" onClick={() => setEditTask(task)} title={t('common.edit')} />

                  </td>

                )}

              </tr>

            ))}

          </tbody>

        </table>

        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />

      </DataPanel>



      {(showCreate || editTask) && (

        <EditingFormModal task={editTask} onClose={() => { setShowCreate(false); setEditTask(null) }} onSaved={load} />

      )}

    </PageShell>

  )

}



function EditingFormModal({ task, onClose, onSaved }: { task: EditingTask | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [orders, setOrders] = useState<{ id: string; order_number: string }[]>([])

  const [editors, setEditors] = useState<{ id: string; full_name: string }[]>([])

  const [form, setForm] = useState({

    order_id: task?.order_id ?? '',

    editor_id: task?.editor_id ?? '',

    retouch_count: task ? String(task.retouch_count) : '0',

    deadline: task?.deadline ?? '',

    progress_notes: task?.progress_notes ?? '',

    client_feedback: task?.client_feedback ?? '',

    retouched_url: task?.retouched_url ?? '',

    status: task?.status ?? 'pending' as EditingStatus,

  })



  useEffect(() => {

    Promise.all([

      supabase.from('orders').select('id, order_number').order('created_at', { ascending: false }).limit(50),

      supabase.from('profiles').select('id, full_name, role:roles(code)').eq('is_active', true),

    ]).then(([ordersRes, staffRes]) => {

      setOrders(ordersRes.data ?? [])

      setEditors((staffRes.data ?? []).map((s) => ({

        id: s.id as string,

        full_name: s.full_name as string,

        role: { code: (Array.isArray(s.role) ? s.role[0]?.code : (s.role as { code: string } | null)?.code) ?? '' },

      })).filter((s) => s.role.code === 'editor'))

    })

  }, [])



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      order_id: form.order_id,

      editor_id: form.editor_id || null,

      retouch_count: Number(form.retouch_count),

      deadline: form.deadline || null,

      progress_notes: form.progress_notes || null,

      client_feedback: form.client_feedback || null,

      retouched_url: form.retouched_url || null,

      status: form.status,

    }

    if (task) await updateEditingTask(task.id, data)

    else await createEditingTask(data)

    onSaved()

    onClose()

  }



  return (

    <FormModal

      title={task ? t('editing.edit') : t('editing.add')}

      icon={Image}

      onClose={onClose}

      onSubmit={submit}

    >

      <FormModalBody>

        {!task && (

          <FormField label={t('editing.order')} required>

            <select value={form.order_id} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} required className={selectCls}>

              <option value="">{t('common.select')}</option>

              {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}

            </select>

          </FormField>

        )}

        <FormField label={t('editing.editor')}>

          <select value={form.editor_id} onChange={(e) => setForm((f) => ({ ...f, editor_id: e.target.value }))} className={selectCls}>

            <option value="">{t('common.select')}</option>

            {editors.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}

          </select>

        </FormField>

        <div className="grid grid-cols-2 gap-3">

          <FormField label={t('editing.retouchCount')}>

            <input type="number" min="0" value={form.retouch_count} onChange={(e) => setForm((f) => ({ ...f, retouch_count: e.target.value }))} className={inputCls} />

          </FormField>

          <FormField label={t('editing.deadline')}>

            <input type="date" value={form.deadline} onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))} className={inputCls} />

          </FormField>

        </div>

        <FormField label={t('editing.progressNotes')}>

          <textarea value={form.progress_notes} onChange={(e) => setForm((f) => ({ ...f, progress_notes: e.target.value }))} className={inputCls} rows={2} />

        </FormField>

        <FormField label={t('editing.clientFeedback')}>

          <textarea value={form.client_feedback} onChange={(e) => setForm((f) => ({ ...f, client_feedback: e.target.value }))} className={inputCls} rows={2} />

        </FormField>

        <DriveLinkInput

          value={form.retouched_url}

          onChange={(v) => setForm((f) => ({ ...f, retouched_url: v }))}

          label={t('editing.retouchedUrl')}

        />

        <FormField label={t('editing.status')}>

          <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EditingStatus }))} className={selectCls}>

            {getAllEditingStatuses().map((s) => (

              <option key={s} value={s}>{getEditingStatusLabel(t, s)}</option>

            ))}

          </select>

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}

