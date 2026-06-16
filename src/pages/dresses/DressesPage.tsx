import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Pencil, Calendar, RotateCcw, Droplets, History, Shirt } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { supabase } from '../../lib/supabase'

import {

  fetchDresses, createDress, updateDress, updateDressStatus,

  reserveDress, returnDress, fetchCleaningLogs, addCleaningLog, fetchDressReservations,

} from '../../lib/dresses'

import { formatMoney } from '../../lib/dashboard'

import { getDressStatusLabel, getAllDressStatuses } from '../../i18n/helpers'

import { Pagination } from '../../components/ui/Pagination'

import { useClientPagination } from '../../hooks/useClientPagination'

import {

  FormModal, FormModalBody, FormField, FormFooter, inputCls, selectCls,

} from '../../components/ui/FormModal'

import {
  PageShell, PageHeader, BtnPrimary, IconBtn,
  DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'

import type { Dress, DressCleaningLog, DressReservation, DressStatus } from '../../types/business'



export function DressesPage() {

  const { t, i18n } = useTranslation()

  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'zh-CN'

  const { hasPermission } = useAuth()

  const [dresses, setDresses] = useState<Dress[]>([])

  const [loading, setLoading] = useState(true)

  const [editItem, setEditItem] = useState<Dress | null>(null)

  const [showCreate, setShowCreate] = useState(false)

  const [reserveDress_, setReserveDress] = useState<Dress | null>(null)

  const [returnRes, setReturnRes] = useState<{ dress: Dress; reservation: DressReservation } | null>(null)

  const [cleanDress, setCleanDress] = useState<Dress | null>(null)

  const [historyDress, setHistoryDress] = useState<Dress | null>(null)

  const canEdit = hasPermission(PERMISSIONS.DRESSES_EDIT)

  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(dresses)



  const load = async () => {

    setLoading(true)

    setDresses(await fetchDresses())

    setLoading(false)

  }



  useEffect(() => { load() }, [])



  const statusVariant: Record<DressStatus, 'emerald' | 'violet' | 'amber' | 'cyan' | 'blue' | 'slate'> = {

    available: 'emerald',

    reserved: 'violet',

    rented: 'amber',

    cleaning: 'cyan',

    maintenance: 'blue',

    retired: 'slate',

  }



  return (

    <PageShell>

      <PageHeader

        title={t('dresses.title')}

        action={canEdit && (

          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>

            {t('dresses.add')}

          </BtnPrimary>

        )}

      />



      <DataPanel scroll>

        <table className="data-table min-w-[900px]">

          <thead>

            <tr>

              <th>{t('dresses.dressCode')}</th>

              <th>{t('dresses.name')}</th>

              <th>{t('dresses.type')}</th>

              <th>{t('dresses.rentalPrice')}</th>

              <th>{t('dresses.status')}</th>

              {canEdit && <th>{t('common.actions')}</th>}

            </tr>

          </thead>

          <tbody>

            {loading ? (

              <TableLoading colSpan={canEdit ? 6 : 5} message={t('common.loading')} />

            ) : dresses.length === 0 ? (

              <TableEmpty colSpan={canEdit ? 6 : 5} message={t('dresses.empty')} />

            ) : paged.map((d) => (

              <tr key={d.id}>

                <td className="font-medium">{d.dress_code}</td>

                <td>

                  <div className="flex items-center gap-2">

                    {d.image_url && <img src={d.image_url} alt="" className="h-8 w-8 rounded object-cover" />}

                    {d.name}

                  </div>

                </td>

                <td>{d.dress_type ?? '—'}</td>

                <td>{formatMoney(Number(d.rental_price), locale)}</td>

                <td>

                  <StatusPill variant={statusVariant[d.status]}>

                    {getDressStatusLabel(t, d.status)}

                  </StatusPill>

                </td>

                {canEdit && (

                  <td>

                    <div className="flex flex-wrap items-center gap-1">

                      <IconBtn icon={Pencil} variant="slate" onClick={() => setEditItem(d)} title={t('common.edit')} />

                      {d.status === 'available' && (

                        <IconBtn icon={Calendar} variant="default" onClick={() => setReserveDress(d)} title={t('dresses.reserve')} />

                      )}

                      {(d.status === 'reserved' || d.status === 'rented') && (

                        <ReturnButton dress={d} onReturn={setReturnRes} />

                      )}

                      {d.status === 'cleaning' && (

                        <IconBtn icon={Droplets} variant="default" onClick={() => setCleanDress(d)} title={t('dresses.addCleaning')} />

                      )}

                      <IconBtn icon={History} variant="slate" onClick={() => setHistoryDress(d)} title={t('dresses.cleaningHistory')} />

                      <select

                        value={d.status}

                        onChange={(e) => updateDressStatus(d.id, e.target.value as DressStatus).then(load)}

                        className="select-field px-1 py-0.5 text-xs"

                      >

                        {getAllDressStatuses().map((s) => (

                          <option key={s} value={s}>{getDressStatusLabel(t, s)}</option>

                        ))}

                      </select>

                    </div>

                  </td>

                )}

              </tr>

            ))}

          </tbody>

        </table>

        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />

      </DataPanel>



      {(showCreate || editItem) && (

        <DressFormModal item={editItem} onClose={() => { setShowCreate(false); setEditItem(null) }} onSaved={load} />

      )}

      {reserveDress_ && (

        <ReserveModal dress={reserveDress_} onClose={() => setReserveDress(null)} onSaved={load} />

      )}

      {returnRes && (

        <ReturnModal dress={returnRes.dress} reservation={returnRes.reservation} onClose={() => setReturnRes(null)} onSaved={load} />

      )}

      {cleanDress && (

        <CleaningModal dress={cleanDress} onClose={() => setCleanDress(null)} onSaved={load} />

      )}

      {historyDress && (

        <CleaningHistoryModal dress={historyDress} onClose={() => setHistoryDress(null)} />

      )}

    </PageShell>

  )

}



function ReturnButton({ dress, onReturn }: { dress: Dress; onReturn: (v: { dress: Dress; reservation: DressReservation }) => void }) {

  const { t } = useTranslation()

  const [loading, setLoading] = useState(false)

  const handle = async () => {

    setLoading(true)

    const reservations = await fetchDressReservations(dress.id)

    const active = reservations.find((r) => r.status === 'active')

    setLoading(false)

    if (active) onReturn({ dress, reservation: active })

    else alert(t('dresses.noActiveReservation'))

  }

  return (

    <button type="button" onClick={handle} disabled={loading} title={t('dresses.return')} className="rounded-lg p-1.5 text-amber-600 transition hover:bg-amber-50 disabled:opacity-50">

      <RotateCcw className="h-4 w-4" />

    </button>

  )

}



function DressFormModal({ item, onClose, onSaved }: { item: Dress | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [form, setForm] = useState({

    dress_code: item?.dress_code ?? '',

    name: item?.name ?? '',

    dress_type: item?.dress_type ?? '',

    color: item?.color ?? '',

    size: item?.size ?? '',

    image_url: item?.image_url ?? '',

    rental_price: item ? String(item.rental_price) : '0',

    deposit: item ? String(item.deposit) : '0',

    status: item?.status ?? 'available' as DressStatus,

  })



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      dress_code: form.dress_code,

      name: form.name,

      dress_type: form.dress_type || null,

      color: form.color || null,

      size: form.size || null,

      image_url: form.image_url || null,

      rental_price: Number(form.rental_price),

      deposit: Number(form.deposit),

      status: form.status,

    }

    if (item) await updateDress(item.id, data)

    else await createDress(data)

    onSaved()

    onClose()

  }



  const fields = [

    ['dress_code', t('dresses.dressCode'), true],

    ['name', t('dresses.name'), true],

    ['dress_type', t('dresses.type'), false],

    ['color', t('dresses.color'), false],

    ['size', t('dresses.size'), false],

    ['rental_price', t('dresses.rentalPrice'), false],

    ['deposit', t('dresses.deposit'), false],

    ['image_url', t('dresses.imageUrl'), false],

  ] as const



  return (

    <FormModal

      title={item ? t('dresses.edit') : t('dresses.add')}

      icon={Shirt}

      onClose={onClose}

      onSubmit={submit}

    >

      <FormModalBody>

        {fields.map(([key, label, required]) => (

          <FormField key={key} label={label} required={required}>

            <input

              value={form[key as keyof typeof form] as string}

              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}

              className={inputCls}

            />

          </FormField>

        ))}

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}



function ReserveModal({ dress, onClose, onSaved }: { dress: Dress; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [orders, setOrders] = useState<{ id: string; order_number: string; customer_id: string }[]>([])

  const [form, setForm] = useState({ order_id: '', reserved_from: new Date().toISOString().slice(0, 10), reserved_to: '', notes: '' })



  useEffect(() => {

    supabase.from('orders').select('id, order_number, customer_id').order('created_at', { ascending: false }).limit(50)

      .then(({ data }) => setOrders(data ?? []))

  }, [])



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const order = orders.find((o) => o.id === form.order_id)

    await reserveDress({

      dress_id: dress.id,

      order_id: form.order_id || null,

      customer_id: order?.customer_id ?? null,

      reserved_from: form.reserved_from,

      reserved_to: form.reserved_to || null,

      rental_fee: Number(dress.rental_price),

      notes: form.notes || null,

    })

    onSaved()

    onClose()

  }



  return (

    <FormModal title={t('dresses.reserve')} icon={Calendar} onClose={onClose} onSubmit={submit}>

      <FormModalBody>

        <p className="text-sm text-slate-600">{dress.dress_code} — {dress.name}</p>

        <FormField label={t('dresses.linkOrder')}>

          <select value={form.order_id} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} className={selectCls}>

            <option value="">{t('dresses.noOrder')}</option>

            {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}

          </select>

        </FormField>

        <FormField label={t('dresses.reservedFrom')} required>

          <input type="date" value={form.reserved_from} onChange={(e) => setForm((f) => ({ ...f, reserved_from: e.target.value }))} required className={inputCls} />

        </FormField>

        <FormField label={t('dresses.reservedTo')}>

          <input type="date" value={form.reserved_to} onChange={(e) => setForm((f) => ({ ...f, reserved_to: e.target.value }))} className={inputCls} />

        </FormField>

        <FormField label={t('common.notes')}>

          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} rows={2} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}



function ReturnModal({ dress, reservation, onClose, onSaved }: { dress: Dress; reservation: DressReservation; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [damage, setDamage] = useState('0')

  const [notes, setNotes] = useState('')

  const [isDamaged, setIsDamaged] = useState(false)



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    await returnDress(reservation.id, dress.id, {

      status: isDamaged ? 'damaged' : 'returned',

      damage_compensation: Number(damage),

      notes: notes || undefined,

    })

    onSaved()

    onClose()

  }



  return (

    <FormModal title={t('dresses.return')} icon={RotateCcw} onClose={onClose} onSubmit={submit}>

      <FormModalBody>

        <p className="text-sm text-slate-600">{dress.dress_code} — {dress.name}</p>

        <label className="flex items-center gap-2 text-sm">

          <input type="checkbox" checked={isDamaged} onChange={(e) => setIsDamaged(e.target.checked)} />

          {t('dresses.hasDamage')}

        </label>

        {isDamaged && (

          <FormField label={t('dresses.damageCompensation')}>

            <input type="number" min="0" value={damage} onChange={(e) => setDamage(e.target.value)} className={inputCls} />

          </FormField>

        )}

        <FormField label={t('common.notes')}>

          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} rows={2} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}



function CleaningModal({ dress, onClose, onSaved }: { dress: Dress; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [notes, setNotes] = useState('')



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    await addCleaningLog({ dress_id: dress.id, notes: notes || null })

    onSaved()

    onClose()

  }



  return (

    <FormModal title={t('dresses.addCleaning')} icon={Droplets} onClose={onClose} onSubmit={submit}>

      <FormModalBody>

        <p className="text-sm text-slate-600">{dress.dress_code} — {dress.name}</p>

        <FormField label={t('dresses.cleaningNotes')}>

          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} rows={3} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}



function CleaningHistoryModal({ dress, onClose }: { dress: Dress; onClose: () => void }) {

  const { t } = useTranslation()

  const [logs, setLogs] = useState<DressCleaningLog[]>([])

  const [loading, setLoading] = useState(true)



  useEffect(() => {

    fetchCleaningLogs(dress.id).then((data) => { setLogs(data); setLoading(false) })

  }, [dress.id])



  return (

    <FormModal title={t('dresses.cleaningHistory')} icon={History} onClose={onClose}>

      <FormModalBody>

        <p className="text-sm text-slate-600">{dress.dress_code} — {dress.name}</p>

        {loading ? <p className="text-slate-400">{t('common.loading')}</p> : logs.length === 0 ? (

          <p className="text-slate-400">{t('dresses.noCleaningLogs')}</p>

        ) : (

          <ul className="max-h-64 space-y-2 overflow-y-auto text-sm">

            {logs.map((log) => (

              <li key={log.id} className="rounded-lg border px-3 py-2">

                <p className="text-xs text-slate-400">{new Date(log.created_at).toLocaleString()}</p>

                <p>{log.notes || '—'}</p>

                {log.creator?.full_name && <p className="text-xs text-slate-500">{log.creator.full_name}</p>}

              </li>

            ))}

          </ul>

        )}

        <button type="button" onClick={onClose} className="mt-2 w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">

          {t('common.close')}

        </button>

      </FormModalBody>

    </FormModal>

  )

}

