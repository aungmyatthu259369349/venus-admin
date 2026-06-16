import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Pencil, Package } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { supabase } from '../../lib/supabase'

import { fetchDeliveryTasks, createDeliveryTask, updateDeliveryTask } from '../../lib/delivery'

import { getDeliveryStatusLabel, getAllDeliveryStatuses } from '../../i18n/helpers'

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

import type { DeliveryTask, DeliveryTaskStatus } from '../../types/business'



export function DeliveryPage() {

  const { t } = useTranslation()

  const { hasPermission } = useAuth()

  const [tasks, setTasks] = useState<DeliveryTask[]>([])

  const [loading, setLoading] = useState(true)

  const [showCreate, setShowCreate] = useState(false)

  const [editTask, setEditTask] = useState<DeliveryTask | null>(null)

  const canEdit = hasPermission(PERMISSIONS.DELIVERY_EDIT)

  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(tasks)



  const load = async () => {

    setLoading(true)

    setTasks(await fetchDeliveryTasks())

    setLoading(false)

  }



  useEffect(() => { load() }, [])



  const statusVariant: Record<DeliveryTaskStatus, 'slate' | 'amber' | 'blue' | 'violet' | 'emerald' | 'cyan'> = {

    pending_production: 'slate',

    in_production: 'amber',

    completed: 'blue',

    client_notified: 'violet',

    picked_up: 'emerald',

    shipped: 'cyan',

  }



  const contentTags = (task: DeliveryTask) => {

    const tags: string[] = []

    if (task.includes_retouched) tags.push(t('delivery.includesRetouched'))

    if (task.includes_album) tags.push(t('delivery.includesAlbum'))

    if (task.includes_frame) tags.push(t('delivery.includesFrame'))

    if (task.includes_usb) tags.push(t('delivery.includesUsb'))

    return tags.join(' · ') || '—'

  }



  return (

    <PageShell>

      <PageHeader

        title={t('delivery.title')}

        action={canEdit && (

          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>

            {t('delivery.add')}

          </BtnPrimary>

        )}

      />



      <DataPanel>

        <table className="data-table">

          <thead>

            <tr>

              <th>{t('delivery.order')}</th>

              <th>{t('delivery.content')}</th>

              <th>{t('delivery.cloudLink')}</th>

              <th>{t('delivery.status')}</th>

              {canEdit && <th>{t('common.actions')}</th>}

            </tr>

          </thead>

          <tbody>

            {loading ? (

              <TableLoading colSpan={canEdit ? 5 : 4} message={t('common.loading')} />

            ) : tasks.length === 0 ? (

              <TableEmpty colSpan={canEdit ? 5 : 4} message={t('delivery.empty')} />

            ) : paged.map((task) => (

              <tr key={task.id}>

                <td>

                  <div className="font-medium">{task.order?.order_number ?? '—'}</div>

                  <div className="text-xs text-slate-400">{task.order?.customer?.full_name}</div>

                </td>

                <td className="text-xs">{contentTags(task)}</td>

                <td>

                  {task.cloud_link ? (

                    <a href={task.cloud_link} target="_blank" rel="noreferrer" className="text-brand hover:underline">{t('common.view')}</a>

                  ) : '—'}

                </td>

                <td>

                  <StatusPill variant={statusVariant[task.status]}>

                    {getDeliveryStatusLabel(t, task.status)}

                  </StatusPill>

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

        <DeliveryFormModal task={editTask} onClose={() => { setShowCreate(false); setEditTask(null) }} onSaved={load} />

      )}

    </PageShell>

  )

}



function DeliveryFormModal({ task, onClose, onSaved }: { task: DeliveryTask | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [orders, setOrders] = useState<{ id: string; order_number: string }[]>([])

  const [form, setForm] = useState({

    order_id: task?.order_id ?? '',

    includes_retouched: task?.includes_retouched ?? true,

    includes_album: task?.includes_album ?? false,

    includes_frame: task?.includes_frame ?? false,

    includes_usb: task?.includes_usb ?? false,

    cloud_link: task?.cloud_link ?? '',

    status: task?.status ?? 'pending_production' as DeliveryTaskStatus,

    tracking_no: task?.tracking_no ?? '',

    notes: task?.notes ?? '',

  })



  useEffect(() => {

    supabase.from('orders').select('id, order_number').order('created_at', { ascending: false }).limit(50)

      .then(({ data }) => setOrders(data ?? []))

  }, [])



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      order_id: form.order_id,

      includes_retouched: form.includes_retouched,

      includes_album: form.includes_album,

      includes_frame: form.includes_frame,

      includes_usb: form.includes_usb,

      cloud_link: form.cloud_link || null,

      status: form.status,

      tracking_no: form.tracking_no || null,

      notes: form.notes || null,

    }

    if (task) await updateDeliveryTask(task.id, data)

    else await createDeliveryTask(data)

    onSaved()

    onClose()

  }



  const toggle = (key: 'includes_retouched' | 'includes_album' | 'includes_frame' | 'includes_usb') =>

    setForm((f) => ({ ...f, [key]: !f[key] }))



  return (

    <FormModal

      title={task ? t('delivery.edit') : t('delivery.add')}

      icon={Package}

      onClose={onClose}

      onSubmit={submit}

    >

      <FormModalBody>

        {!task && (

          <FormField label={t('delivery.order')} required>

            <select value={form.order_id} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} required className={selectCls}>

              <option value="">{t('common.select')}</option>

              {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}

            </select>

          </FormField>

        )}

        <div className="flex flex-wrap gap-3 text-sm">

          {([

            ['includes_retouched', t('delivery.includesRetouched')],

            ['includes_album', t('delivery.includesAlbum')],

            ['includes_frame', t('delivery.includesFrame')],

            ['includes_usb', t('delivery.includesUsb')],

          ] as const).map(([key, label]) => (

            <label key={key} className="flex items-center gap-1.5">

              <input type="checkbox" checked={form[key]} onChange={() => toggle(key)} />

              {label}

            </label>

          ))}

        </div>

        <DriveLinkInput

          value={form.cloud_link}

          onChange={(v) => setForm((f) => ({ ...f, cloud_link: v }))}

          label={t('delivery.cloudLink')}

        />

        <FormField label={t('delivery.trackingNo')}>

          <input value={form.tracking_no} onChange={(e) => setForm((f) => ({ ...f, tracking_no: e.target.value }))} className={inputCls} />

        </FormField>

        <FormField label={t('delivery.status')}>

          <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as DeliveryTaskStatus }))} className={selectCls}>

            {getAllDeliveryStatuses().map((s) => (

              <option key={s} value={s}>{getDeliveryStatusLabel(t, s)}</option>

            ))}

          </select>

        </FormField>

        <FormField label={t('common.notes')}>

          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} rows={2} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}

