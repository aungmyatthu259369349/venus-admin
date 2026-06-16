import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Pencil, Megaphone, Ticket, Bell } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { supabase } from '../../lib/supabase'

import {

  fetchPromotions, createPromotion, updatePromotion,

  fetchCoupons, createCoupon,

  fetchReminders, createReminder, toggleReminderDone,

  fetchSourceStats, fetchUpcomingBirthdays,

} from '../../lib/marketing'

import { getReminderTypeLabel } from '../../i18n/helpers'

import {
  PageShell, PageHeader, BtnPrimary, TabBar, IconBtn,
  DataPanel, TableEmpty, EmptyState,
} from '../../components/ui/PageUI'

import {

  FormModal, FormModalBody, FormField, FormFooter, inputCls, selectCls,

} from '../../components/ui/FormModal'

import type { Coupon, CustomerReminder, Promotion, ReminderType } from '../../types/business'



type Tab = 'promotions' | 'coupons' | 'reminders' | 'stats'



export function MarketingPage() {

  const { t } = useTranslation()

  const { hasPermission } = useAuth()

  const [tab, setTab] = useState<Tab>('promotions')

  const [promotions, setPromotions] = useState<Promotion[]>([])

  const [coupons, setCoupons] = useState<Coupon[]>([])

  const [reminders, setReminders] = useState<CustomerReminder[]>([])

  const [sourceStats, setSourceStats] = useState<{ source: string; customer_count: number }[]>([])

  const [birthdays, setBirthdays] = useState<{ id: string; full_name: string; birthday: string }[]>([])

  const [loading, setLoading] = useState(true)

  const [showPromo, setShowPromo] = useState(false)

  const [showCoupon, setShowCoupon] = useState(false)

  const [showReminder, setShowReminder] = useState(false)

  const [editPromo, setEditPromo] = useState<Promotion | null>(null)

  const canEdit = hasPermission(PERMISSIONS.MARKETING_EDIT)



  const load = async () => {

    setLoading(true)

    if (tab === 'promotions') setPromotions(await fetchPromotions())

    else if (tab === 'coupons') setCoupons(await fetchCoupons())

    else if (tab === 'reminders') setReminders(await fetchReminders())

    else {

      const [stats, bdays] = await Promise.all([fetchSourceStats(), fetchUpcomingBirthdays()])

      setSourceStats(stats)

      setBirthdays(bdays)

    }

    setLoading(false)

  }



  useEffect(() => { load() }, [tab])



  const tabs: { key: Tab; label: string }[] = [

    { key: 'promotions', label: t('marketing.promotions') },

    { key: 'coupons', label: t('marketing.coupons') },

    { key: 'reminders', label: t('marketing.reminders') },

    { key: 'stats', label: t('marketing.stats') },

  ]



  return (

    <PageShell>

      <PageHeader

        title={t('marketing.title')}

        action={

          <>

            {canEdit && tab === 'promotions' && (

              <BtnPrimary icon={Plus} onClick={() => setShowPromo(true)}>

                {t('marketing.addPromotion')}

              </BtnPrimary>

            )}

            {canEdit && tab === 'coupons' && (

              <BtnPrimary icon={Plus} onClick={() => setShowCoupon(true)}>

                {t('marketing.addCoupon')}

              </BtnPrimary>

            )}

            {canEdit && tab === 'reminders' && (

              <BtnPrimary icon={Plus} onClick={() => setShowReminder(true)}>

                {t('marketing.addReminder')}

              </BtnPrimary>

            )}

          </>

        }

      />



      <TabBar tabs={tabs} active={tab} onChange={setTab} />



      {loading ? <p className="text-slate-400">{t('common.loading')}</p> : (

        <>

          {tab === 'promotions' && (

            <div className="grid gap-4 sm:grid-cols-2">

              {promotions.length === 0 ? <EmptyState message={t('marketing.emptyPromotions')} /> : promotions.map((p) => (

                <div key={p.id} className={`card-elevated p-4 ${!p.is_active ? 'opacity-60' : ''}`}>

                  <div className="flex justify-between">

                    <h3 className="font-semibold">{p.title}</h3>

                    {canEdit && <IconBtn icon={Pencil} variant="slate" onClick={() => setEditPromo(p)} title={t('common.edit')} />}

                  </div>

                  <p className="mt-1 text-sm text-slate-500">{p.description}</p>

                  <p className="mt-2 font-medium text-brand">

                    {p.discount_type === 'percent' ? `${p.discount_value}%` : p.discount_value}

                  </p>

                  <p className="mt-1 text-xs text-slate-400">{p.start_date ?? '—'} ~ {p.end_date ?? '—'}</p>

                </div>

              ))}

            </div>

          )}



          {tab === 'coupons' && (

            <DataPanel>

              <table className="data-table">

                <thead>

                  <tr>

                    <th>{t('marketing.couponCode')}</th>

                    <th>{t('marketing.promotion')}</th>

                    <th>{t('marketing.usedCount')}</th>

                    <th>{t('marketing.expiresAt')}</th>

                  </tr>

                </thead>

                <tbody>

                  {coupons.length === 0 ? (

                    <TableEmpty colSpan={4} message={t('marketing.emptyCoupons')} />

                  ) : coupons.map((c) => (

                    <tr key={c.id}>

                      <td className="font-mono font-medium">{c.code}</td>

                      <td>{c.promotion?.title ?? '—'}</td>

                      <td>{c.used_count}/{c.max_uses}</td>

                      <td>{c.expires_at ?? '—'}</td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </DataPanel>

          )}



          {tab === 'reminders' && (

            <div className="space-y-2">

              {reminders.length === 0 ? <EmptyState message={t('marketing.emptyReminders')} /> : reminders.map((r) => (

                <div key={r.id} className={`card flex items-center justify-between px-4 py-3 ${r.is_done ? 'opacity-50' : ''}`}>

                  <div>

                    <p className="font-medium">{r.customer?.full_name}</p>

                    <p className="text-xs text-slate-500">{getReminderTypeLabel(t, r.reminder_type)} · {r.reminder_date}</p>

                    {r.notes && <p className="text-sm text-slate-600">{r.notes}</p>}

                  </div>

                  {canEdit && (

                    <button onClick={() => toggleReminderDone(r.id, !r.is_done).then(load)} className="text-xs text-brand hover:underline">

                      {r.is_done ? t('marketing.markPending') : t('marketing.markDone')}

                    </button>

                  )}

                </div>

              ))}

            </div>

          )}



          {tab === 'stats' && (

            <div className="grid gap-6 lg:grid-cols-2">

              <div className="card-elevated p-5">

                <h3 className="font-semibold">{t('marketing.sourceStats')}</h3>

                {sourceStats.length === 0 ? <p className="mt-3 text-slate-400">{t('common.noData')}</p> : (

                  <ul className="mt-3 space-y-2 text-sm">

                    {sourceStats.map((s) => (

                      <li key={s.source} className="flex justify-between">

                        <span>{s.source === 'unknown' ? t('marketing.unknownSource') : s.source}</span>

                        <span className="font-medium">{s.customer_count}</span>

                      </li>

                    ))}

                  </ul>

                )}

              </div>

              <div className="card-elevated p-5">

                <h3 className="font-semibold">{t('marketing.birthdayThisMonth')}</h3>

                {birthdays.length === 0 ? <p className="mt-3 text-slate-400">{t('marketing.noBirthdays')}</p> : (

                  <ul className="mt-3 space-y-2 text-sm">

                    {birthdays.map((b) => (

                      <li key={b.id} className="flex justify-between">

                        <span>{b.full_name}</span>

                        <span className="text-slate-500">{b.birthday}</span>

                      </li>

                    ))}

                  </ul>

                )}

              </div>

            </div>

          )}

        </>

      )}



      {(showPromo || editPromo) && (

        <PromotionModal item={editPromo} onClose={() => { setShowPromo(false); setEditPromo(null) }} onSaved={load} />

      )}

      {showCoupon && <CouponModal onClose={() => setShowCoupon(false)} onSaved={load} promotions={promotions} />}

      {showReminder && <ReminderModal onClose={() => setShowReminder(false)} onSaved={load} />}

    </PageShell>

  )

}



function PromotionModal({ item, onClose, onSaved }: { item: Promotion | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [form, setForm] = useState({

    title: item?.title ?? '',

    description: item?.description ?? '',

    discount_type: item?.discount_type ?? 'fixed' as 'percent' | 'fixed',

    discount_value: item ? String(item.discount_value) : '0',

    start_date: item?.start_date ?? '',

    end_date: item?.end_date ?? '',

    is_active: item?.is_active ?? true,

  })



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      title: form.title,

      description: form.description || null,

      discount_type: form.discount_type,

      discount_value: Number(form.discount_value),

      start_date: form.start_date || null,

      end_date: form.end_date || null,

      is_active: form.is_active,

    }

    if (item) await updatePromotion(item.id, data)

    else await createPromotion(data)

    onSaved()

    onClose()

  }



  return (

    <FormModal

      title={item ? t('marketing.editPromotion') : t('marketing.addPromotion')}

      icon={Megaphone}

      onClose={onClose}

      onSubmit={submit}

    >

      <FormModalBody>

        <FormField label={t('marketing.promoTitle')} required>

          <input type="text" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required className={inputCls} />

        </FormField>

        <FormField label={t('marketing.description')}>

          <input type="text" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputCls} />

        </FormField>

        <div className="grid grid-cols-2 gap-3">

          <FormField label={t('marketing.discountType')}>

            <select value={form.discount_type} onChange={(e) => setForm((f) => ({ ...f, discount_type: e.target.value as 'percent' | 'fixed' }))} className={selectCls}>

              <option value="fixed">{t('marketing.fixed')}</option>

              <option value="percent">{t('marketing.percent')}</option>

            </select>

          </FormField>

          <FormField label={t('marketing.discountValue')}>

            <input type="number" value={form.discount_value} onChange={(e) => setForm((f) => ({ ...f, discount_value: e.target.value }))} className={inputCls} />

          </FormField>

        </div>

        <div className="grid grid-cols-2 gap-3">

          <FormField label={t('marketing.startDate')}>

            <input type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} className={inputCls} />

          </FormField>

          <FormField label={t('marketing.endDate')}>

            <input type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} className={inputCls} />

          </FormField>

        </div>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}



function CouponModal({ onClose, onSaved, promotions }: { onClose: () => void; onSaved: () => void; promotions: Promotion[] }) {

  const { t } = useTranslation()

  const [form, setForm] = useState({ code: '', promotion_id: '', max_uses: '1', expires_at: '' })



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    await createCoupon({

      code: form.code.toUpperCase(),

      promotion_id: form.promotion_id || null,

      max_uses: Number(form.max_uses),

      expires_at: form.expires_at || null,

    })

    onSaved()

    onClose()

  }



  return (

    <FormModal title={t('marketing.addCoupon')} icon={Ticket} onClose={onClose} onSubmit={submit}>

      <FormModalBody>

        <FormField label={t('marketing.couponCode')} required>

          <input type="text" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} required className={inputCls} />

        </FormField>

        <FormField label={t('marketing.promotion')}>

          <select value={form.promotion_id} onChange={(e) => setForm((f) => ({ ...f, promotion_id: e.target.value }))} className={selectCls}>

            <option value="">{t('common.select')}</option>

            {promotions.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}

          </select>

        </FormField>

        <FormField label={t('marketing.maxUses')}>

          <input type="number" value={form.max_uses} onChange={(e) => setForm((f) => ({ ...f, max_uses: e.target.value }))} className={inputCls} />

        </FormField>

        <FormField label={t('marketing.expiresAt')}>

          <input type="date" value={form.expires_at} onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))} className={inputCls} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}



function ReminderModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [customers, setCustomers] = useState<{ id: string; full_name: string }[]>([])

  const [form, setForm] = useState({ customer_id: '', reminder_type: 'follow_up' as ReminderType, reminder_date: new Date().toISOString().slice(0, 10), notes: '' })



  useEffect(() => {

    supabase.from('customers').select('id, full_name').eq('is_active', true).order('full_name')

      .then(({ data }) => setCustomers(data ?? []))

  }, [])



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    await createReminder({ ...form, notes: form.notes || null })

    onSaved()

    onClose()

  }



  return (

    <FormModal title={t('marketing.addReminder')} icon={Bell} onClose={onClose} onSubmit={submit}>

      <FormModalBody>

        <FormField label={t('marketing.customer')} required>

          <select value={form.customer_id} onChange={(e) => setForm((f) => ({ ...f, customer_id: e.target.value }))} required className={selectCls}>

            <option value="">{t('common.select')}</option>

            {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}

          </select>

        </FormField>

        <FormField label={t('marketing.reminderType')}>

          <select value={form.reminder_type} onChange={(e) => setForm((f) => ({ ...f, reminder_type: e.target.value as ReminderType }))} className={selectCls}>

            <option value="follow_up">{t('marketing.reminder_follow_up')}</option>

            <option value="birthday">{t('marketing.reminder_birthday')}</option>

            <option value="anniversary">{t('marketing.reminder_anniversary')}</option>

          </select>

        </FormField>

        <FormField label={t('marketing.reminderDate')}>

          <input type="date" value={form.reminder_date} onChange={(e) => setForm((f) => ({ ...f, reminder_date: e.target.value }))} className={inputCls} />

        </FormField>

        <FormField label={t('common.notes')}>

          <input type="text" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} />

        </FormField>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}

