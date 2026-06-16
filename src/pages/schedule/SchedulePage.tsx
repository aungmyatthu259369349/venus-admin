import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, ChevronLeft, ChevronRight, Calendar, Send } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { PERMISSIONS } from '../../config/permissions'
import {
  fetchSchedules, fetchStudios, createSchedule, updateSchedule,
  filterSchedules, type ScheduleInput,
} from '../../lib/schedules'
import { getScheduleStatusLabel } from '../../i18n/helpers'
import { Pagination } from '../../components/ui/Pagination'
import { useClientPagination, PAGE_SIZE } from '../../hooks/useClientPagination'
import {
  FormModal, FormModalBody, FormError, FormField, FormFooter,
  inputCls, selectCls, inputDateCls, inputTimeCls, selectMdCls,
} from '../../components/ui/FormModal'
import {
  PageShell, PageHeader, BtnPrimary, AlertBanner, StatusPill, DataPanel, EmptyState, TabBar, IconBtn,
  FilterBar, FilterField, BtnSecondary,
} from '../../components/ui/PageUI'
import { SendNotificationModal } from '../../components/notifications/SendNotificationModal'
import type { Schedule, Studio } from '../../types/business'
import { supabase } from '../../lib/supabase'

function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function SchedulePage() {
  const { t } = useTranslation()
  const { hasPermission } = useAuth()
  const [month, setMonth] = useState(currentMonth())
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [studios, setStudios] = useState<Studio[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editItem, setEditItem] = useState<Schedule | null>(null)
  const [message, setMessage] = useState('')
  const [filters, setFilters] = useState({ photographerId: '', makeupId: '', studioId: '', date: '' })
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list')
  const [notifySchedule, setNotifySchedule] = useState<Schedule | null>(null)

  const canCreate = hasPermission(PERMISSIONS.APPOINTMENTS_VIEW)
  const canEdit = hasPermission(PERMISSIONS.APPOINTMENTS_VIEW)

  const load = useCallback(async () => {
    setLoading(true)
    const [s, st] = await Promise.all([fetchSchedules(month), fetchStudios()])
    setSchedules(s)
    setStudios(st)
    setLoading(false)
  }, [month])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const apply = () => setViewMode(mq.matches ? 'list' : 'calendar')
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  const weekdayLabels = t('schedule.weekdays', { returnObjects: true }) as string[]

  const filtered = useMemo(() => filterSchedules(schedules, {
    photographerId: filters.photographerId || undefined,
    makeupId: filters.makeupId || undefined,
    studioId: filters.studioId || undefined,
    date: filters.date || undefined,
  }), [schedules, filters])

  const filterKey = `${filters.photographerId}|${filters.makeupId}|${filters.studioId}|${filters.date}`
  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(filtered, PAGE_SIZE, filterKey)

  const todayCount = schedules.filter((s) => s.scheduled_date === new Date().toISOString().slice(0, 10) && s.status !== 'cancelled').length

  const calendarDays = useMemo(() => {
    const [y, m] = month.split('-').map(Number)
    const first = new Date(y, m - 1, 1)
    const last = new Date(y, m, 0).getDate()
    const startPad = first.getDay()
    const days: Array<{ date: string; day: number } | null> = []
    for (let i = 0; i < startPad; i++) days.push(null)
    for (let d = 1; d <= last; d++) {
      days.push({ date: `${month}-${String(d).padStart(2, '0')}`, day: d })
    }
    return days
  }, [month])

  const shiftMonth = (delta: number) => {
    const [y, m] = month.split('-').map(Number)
    const d = new Date(y, m - 1 + delta, 1)
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  return (
    <PageShell>
      <PageHeader
        title={t('schedule.title')}
        subtitle={t('schedule.reminderHint', { count: todayCount })}
        action={canCreate && (
          <BtnPrimary icon={Plus} onClick={() => { setEditItem(null); setShowForm(true) }}>
            {t('schedule.add')}
          </BtnPrimary>
        )}
      />

      {message && <AlertBanner variant="success">{message}</AlertBanner>}

      <div className="md:hidden">
        <TabBar
          tabs={[
            { key: 'list' as const, label: t('schedule.viewList') },
            { key: 'calendar' as const, label: t('schedule.viewCalendar') },
          ]}
          active={viewMode}
          onChange={setViewMode}
        />
      </div>

      <FilterBar>
        <FilterField label={t('schedule.filterDate')}>
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
            className={inputDateCls}
          />
        </FilterField>
        <FilterField label={t('schedule.filterStudio')}>
          <select
            value={filters.studioId}
            onChange={(e) => setFilters((f) => ({ ...f, studioId: e.target.value }))}
            className={selectMdCls}
          >
            <option value="">{t('schedule.filterStudio')}</option>
            {studios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </FilterField>
        {(filters.date || filters.studioId) && (
          <BtnSecondary onClick={() => setFilters({ photographerId: '', makeupId: '', studioId: '', date: '' })}>
            {t('common.clear')}
          </BtnSecondary>
        )}
      </FilterBar>

      <div className={`card-elevated p-4 ${viewMode === 'list' ? 'hidden md:block' : ''}`}>
        <div className="mb-4 flex items-center justify-between">
          <button type="button" onClick={() => shiftMonth(-1)} className="rounded-lg p-1 hover:bg-slate-100"><ChevronLeft className="h-5 w-5" /></button>
          <h2 className="font-semibold">{month}</h2>
          <button type="button" onClick={() => shiftMonth(1)} className="rounded-lg p-1 hover:bg-slate-100"><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
          {weekdayLabels.map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {calendarDays.map((cell, i) => {
            if (!cell) return <div key={`e-${i}`} />
            const daySchedules = filtered.filter((s) => s.scheduled_date === cell.date)
            const isToday = cell.date === new Date().toISOString().slice(0, 10)
            const isSelected = filters.date === cell.date
            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, date: cell.date }))}
                className={`min-h-14 rounded-lg border p-1 text-left text-xs transition md:min-h-16 ${
                  isSelected ? 'border-brand-400 bg-brand-soft ring-1 ring-brand-200' : isToday ? 'border-brand-300 bg-brand-soft/50' : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <span className="font-medium">{cell.day}</span>
                {daySchedules.slice(0, 2).map((s) => (
                  <p key={s.id} className="truncate text-brand">{s.customer?.full_name}</p>
                ))}
                {daySchedules.length > 2 && <p className="text-slate-400">+{daySchedules.length - 2}</p>}
              </button>
            )
          })}
        </div>
      </div>

      <DataPanel className={viewMode === 'calendar' ? 'hidden md:block' : ''}>
        <h3 className="border-b px-4 py-3 font-medium">{t('schedule.calendar')} {filters.date && `— ${filters.date}`}</h3>
        {loading ? (
          <p className="p-4 text-slate-400">{t('common.loading')}</p>
        ) : filtered.length === 0 ? (
          <EmptyState message={t('schedule.empty')} />
        ) : (
          <div className="divide-y">
            {paged.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{s.customer?.full_name} · {s.scheduled_time?.slice(0, 5)}</p>
                  <p className="text-xs text-slate-400">
                    {s.scheduled_date} · {s.photographer?.full_name ?? '—'} · {s.studio?.name ?? (s.location_type === 'outdoor' ? t('schedule.locationOutdoor') : t('schedule.locationStudio'))}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <IconBtn icon={Send} variant="rose" onClick={() => setNotifySchedule(s)} title={t('notifications.send')} />
                  <StatusPill variant="slate">{getScheduleStatusLabel(t, s.status)}</StatusPill>
                  {canEdit && (
                    <button type="button" onClick={() => { setEditItem(s); setShowForm(true) }} className="text-sm text-brand hover:underline">
                      {t('common.edit')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />
      </DataPanel>

      {notifySchedule && notifySchedule.customer_id && (
        <SendNotificationModal
          customerId={notifySchedule.customer_id}
          customerName={notifySchedule.customer?.full_name ?? '—'}
          phone={notifySchedule.customer?.phone}
          viber={notifySchedule.customer?.viber}
          whatsapp={notifySchedule.customer?.whatsapp}
          orderId={notifySchedule.order_id}
          orderNumber={notifySchedule.order?.order_number}
          scheduledDate={notifySchedule.scheduled_date}
          scheduledTime={notifySchedule.scheduled_time}
          defaultTemplate="shoot_reminder"
          onClose={() => setNotifySchedule(null)}
          onSent={() => { setMessage(t('notifications.sentSuccess')); setTimeout(() => setMessage(''), 3000) }}
        />
      )}

      {showForm && (
        <ScheduleFormModal
          item={editItem}
          studios={studios}
          onClose={() => { setShowForm(false); setEditItem(null) }}
          onSaved={(msg) => { setMessage(msg); load(); setShowForm(false); setEditItem(null) }}
        />
      )}
    </PageShell>
  )
}

function ScheduleFormModal({ item, studios, onClose, onSaved }: {
  item: Schedule | null
  studios: Studio[]
  onClose: () => void
  onSaved: (msg: string) => void
}) {
  const { t } = useTranslation()
  const [form, setForm] = useState<ScheduleInput>({
    customer_id: item?.customer_id ?? '',
    order_id: item?.order_id ?? null,
    scheduled_date: item?.scheduled_date ?? new Date().toISOString().slice(0, 10),
    scheduled_time: item?.scheduled_time?.slice(0, 5) ?? '09:00',
    end_time: item?.end_time?.slice(0, 5) ?? '11:00',
    photographer_id: item?.photographer_id ?? null,
    makeup_artist_id: item?.makeup_artist_id ?? null,
    studio_id: item?.studio_id ?? null,
    location_type: item?.location_type ?? 'studio',
    status: item?.status ?? 'scheduled',
    notes: item?.notes ?? null,
  })
  const [reason, setReason] = useState('')
  const [customers, setCustomers] = useState<Array<{ id: string; full_name: string }>>([])
  const [staff, setStaff] = useState<Array<{ id: string; full_name: string; role: { code: string } }>>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('customers').select('id, full_name').eq('is_active', true),
      supabase.from('profiles').select('id, full_name, role:roles(code)').eq('is_active', true),
    ]).then(([c, s]) => {
      setCustomers(c.data ?? [])
      setStaff((s.data ?? []).map((x) => ({
        id: x.id as string,
        full_name: x.full_name as string,
        role: { code: (Array.isArray(x.role) ? x.role[0]?.code : (x.role as { code: string } | null)?.code) ?? '' },
      })))
    })
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (item) {
        await updateSchedule(item.id, form, reason || undefined)
        onSaved(t('schedule.updateSuccess'))
      } else {
        await createSchedule(form)
        onSaved(t('schedule.createSuccess'))
      }
    } catch (err) {
      setError((err as Error).message === 'schedule_conflict' ? t('schedule.conflict') : (err as Error).message)
    }
  }

  return (
    <FormModal
      title={item ? t('schedule.edit') : t('schedule.add')}
      icon={Calendar}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormModalBody>
        <FormError error={error} />
        <FormField label={t('orders.selectCustomer')} required>
          <select value={form.customer_id} onChange={(e) => setForm((f) => ({ ...f, customer_id: e.target.value }))} required className={selectCls}>
            <option value="">{t('orders.selectCustomer')}</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </FormField>
        <FormField label={t('schedule.filterDate')} required>
          <input type="date" value={form.scheduled_date} onChange={(e) => setForm((f) => ({ ...f, scheduled_date: e.target.value }))} required className={inputDateCls} />
        </FormField>
        <div className="flex flex-wrap gap-4">
          <FormField label={t('schedule.startTime')}>
            <input type="time" value={form.scheduled_time ?? ''} onChange={(e) => setForm((f) => ({ ...f, scheduled_time: e.target.value }))} required className={inputTimeCls} />
          </FormField>
          <FormField label={t('schedule.endTime')}>
            <input type="time" value={form.end_time ?? ''} onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} className={inputTimeCls} />
          </FormField>
        </div>
        <div className="form-grid-2">
          <FormField label={t('schedule.filterPhotographer')}>
            <select value={form.photographer_id ?? ''} onChange={(e) => setForm((f) => ({ ...f, photographer_id: e.target.value || null }))} className={selectCls}>
              <option value="">{t('schedule.filterPhotographer')}</option>
              {staff.filter((s) => s.role.code === 'photographer').map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('schedule.filterMakeup')}>
            <select value={form.makeup_artist_id ?? ''} onChange={(e) => setForm((f) => ({ ...f, makeup_artist_id: e.target.value || null }))} className={selectCls}>
              <option value="">{t('schedule.filterMakeup')}</option>
              {staff.filter((s) => s.role.code === 'makeup').map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </FormField>
        </div>
        <FormField label={t('schedule.filterStudio')}>
          <select value={form.studio_id ?? ''} onChange={(e) => setForm((f) => ({ ...f, studio_id: e.target.value || null }))} className={selectMdCls}>
            <option value="">{t('schedule.filterStudio')}</option>
            {studios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </FormField>
        {item && (
          <FormField label={t('schedule.rescheduleReason')}>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('schedule.rescheduleReason')} className={inputCls} />
          </FormField>
        )}
      </FormModalBody>
      <FormFooter onClose={onClose} />
    </FormModal>
  )
}
