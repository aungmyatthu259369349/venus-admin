import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Pencil, Images } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { supabase } from '../../lib/supabase'

import { fetchSelections, createSelection, updateSelection } from '../../lib/selection'

import { formatMoney } from '../../lib/dashboard'

import { getSelectionStatusLabel, getAllSelectionStatuses } from '../../i18n/helpers'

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

import type { PhotoSelection, SelectionStatus } from '../../types/business'



export function PhotoSelectionPage() {

  const { t, i18n } = useTranslation()

  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'zh-CN'

  const { hasPermission } = useAuth()

  const [items, setItems] = useState<PhotoSelection[]>([])

  const [loading, setLoading] = useState(true)

  const [showCreate, setShowCreate] = useState(false)

  const [editItem, setEditItem] = useState<PhotoSelection | null>(null)

  const canEdit = hasPermission(PERMISSIONS.SELECTION_EDIT)

  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(items)



  const load = async () => {

    setLoading(true)

    setItems(await fetchSelections())

    setLoading(false)

  }



  useEffect(() => { load() }, [])



  const statusVariant: Record<SelectionStatus, 'slate' | 'amber' | 'blue' | 'emerald'> = {

    not_uploaded: 'slate',

    pending_client: 'amber',

    client_selected: 'blue',

    confirmed: 'emerald',

  }



  return (

    <PageShell>

      <PageHeader

        title={t('selection.title')}

        action={canEdit && (

          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>

            {t('selection.add')}

          </BtnPrimary>

        )}

      />



      <DataPanel>

        <table className="data-table">

          <thead>

            <tr>

              <th>{t('selection.order')}</th>

              <th>{t('selection.rawPhotosUrl')}</th>

              <th>{t('selection.selectedCount')}</th>

              <th>{t('selection.extraCount')}</th>

              <th>{t('selection.extraFee')}</th>

              <th>{t('selection.status')}</th>

              {canEdit && <th>{t('common.actions')}</th>}

            </tr>

          </thead>

          <tbody>

            {loading ? (

              <TableLoading colSpan={canEdit ? 7 : 6} message={t('common.loading')} />

            ) : items.length === 0 ? (

              <TableEmpty colSpan={canEdit ? 7 : 6} message={t('selection.empty')} />

            ) : paged.map((item) => (

              <tr key={item.id}>

                <td>

                  <div className="font-medium">{item.order?.order_number ?? '—'}</div>

                  <div className="text-xs text-slate-400">{item.order?.customer?.full_name}</div>

                </td>

                <td>

                  {item.raw_photos_url ? (

                    <a href={item.raw_photos_url} target="_blank" rel="noreferrer" className="text-brand hover:underline">{t('common.view')}</a>

                  ) : '—'}

                </td>

                <td>{item.selected_count}</td>

                <td>{item.extra_count}</td>

                <td>{formatMoney(Number(item.extra_fee), locale)}</td>

                <td>

                  <StatusPill variant={statusVariant[item.status]}>

                    {getSelectionStatusLabel(t, item.status)}

                  </StatusPill>

                </td>

                {canEdit && (

                  <td>

                    <IconBtn icon={Pencil} variant="rose" onClick={() => setEditItem(item)} title={t('common.edit')} />

                  </td>

                )}

              </tr>

            ))}

          </tbody>

        </table>

        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />

      </DataPanel>



      {(showCreate || editItem) && (

        <SelectionFormModal item={editItem} onClose={() => { setShowCreate(false); setEditItem(null) }} onSaved={load} />

      )}

    </PageShell>

  )

}



function SelectionFormModal({ item, onClose, onSaved }: { item: PhotoSelection | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [orders, setOrders] = useState<{ id: string; order_number: string }[]>([])

  const [form, setForm] = useState({

    order_id: item?.order_id ?? '',

    raw_photos_url: item?.raw_photos_url ?? '',

    selected_count: item ? String(item.selected_count) : '0',

    extra_count: item ? String(item.extra_count) : '0',

    extra_fee: item ? String(item.extra_fee) : '0',

    status: item?.status ?? 'not_uploaded' as SelectionStatus,

  })



  useEffect(() => {

    supabase.from('orders').select('id, order_number').order('created_at', { ascending: false }).limit(50)

      .then(({ data }) => setOrders(data ?? []))

  }, [])



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      order_id: form.order_id,

      raw_photos_url: form.raw_photos_url || null,

      selected_count: Number(form.selected_count),

      extra_count: Number(form.extra_count),

      extra_fee: Number(form.extra_fee),

      status: form.status,

    }

    if (item) await updateSelection(item.id, data)

    else await createSelection(data)

    onSaved()

    onClose()

  }



  return (

    <FormModal

      title={item ? t('selection.edit') : t('selection.add')}

      icon={Images}

      onClose={onClose}

      onSubmit={submit}

    >

      <FormModalBody>

        {!item && (

          <FormField label={t('selection.order')} required>

            <select value={form.order_id} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} required className={selectCls}>

              <option value="">{t('common.select')}</option>

              {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}

            </select>

          </FormField>

        )}

        <DriveLinkInput

          value={form.raw_photos_url}

          onChange={(v) => setForm((f) => ({ ...f, raw_photos_url: v }))}

          label={t('selection.rawPhotosUrl')}

        />

        <div className="grid grid-cols-2 gap-3">

          <FormField label={t('selection.selectedCount')}>

            <input type="number" min="0" value={form.selected_count} onChange={(e) => setForm((f) => ({ ...f, selected_count: e.target.value }))} className={inputCls} />

          </FormField>

          <FormField label={t('selection.extraCount')}>

            <input type="number" min="0" value={form.extra_count} onChange={(e) => setForm((f) => ({ ...f, extra_count: e.target.value }))} className={inputCls} />

          </FormField>

        </div>

        <FormField label={t('selection.extraFee')}>

          <input type="number" min="0" value={form.extra_fee} onChange={(e) => setForm((f) => ({ ...f, extra_fee: e.target.value }))} className={inputCls} />

        </FormField>

        <FormField label={t('selection.status')}>

          <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as SelectionStatus }))} className={selectCls}>

            {getAllSelectionStatuses().map((s) => (

              <option key={s} value={s}>{getSelectionStatusLabel(t, s)}</option>

            ))}

          </select>

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}

