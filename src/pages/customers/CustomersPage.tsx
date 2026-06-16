import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, Eye, Pencil } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { PERMISSIONS } from '../../config/permissions'
import {
  fetchCustomers,
  createCustomer,
  updateCustomer,
  toggleCustomerActive,
  deleteCustomer,
} from '../../lib/customers'
import { CustomerFormModal, expandSocialFields, type CustomerFormData } from '../../components/customers/CustomerFormModal'
import { getCustomerSourceLabel } from '../../i18n/helpers'
import { CustomerDetailModal } from '../../components/customers/CustomerDetailModal'
import { ContactActions } from '../../components/ui/ContactActions'
import { Pagination } from '../../components/ui/Pagination'
import {
  PageShell, PageHeader, BtnPrimary, IconBtn, SearchBar, AlertBanner,
  DataPanel, TableLoading, TableEmpty, StatusPill,
} from '../../components/ui/PageUI'
import { formatLoadError } from '../../lib/network'
import type { Customer } from '../../types/business'

const PAGE_SIZE = 30

function toInput(data: CustomerFormData) {
  const social = expandSocialFields(data)
  return {
    full_name: data.full_name.trim(),
    phone: data.phone || null,
    wechat: social.wechat || null,
    whatsapp: social.whatsapp || null,
    viber: social.viber || null,
    facebook: social.facebook || null,
    address: data.address || null,
    gender: data.gender || null,
    birthday: data.birthday || null,
    source: data.source || null,
    intent_level: data.intent_level || null,
    notes: data.notes || null,
  }
}

export function CustomersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')

  const canCreate = hasPermission(PERMISSIONS.CUSTOMERS_CREATE)
  const canEdit = hasPermission(PERMISSIONS.CUSTOMERS_EDIT)
  const canDelete = hasPermission(PERMISSIONS.CUSTOMERS_DELETE)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setCustomers(await fetchCustomers(search))
    } catch (err) {
      setError(formatLoadError(err, t))
      setCustomers([])
    } finally {
      setLoading(false)
    }
  }, [search, t])

  useEffect(() => {
    setPage(1)
  }, [search])

  useEffect(() => {
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [load])

  const notify = (msg: string) => {
    setMessage(msg)
    setTimeout(() => setMessage(''), 3000)
  }

  const handleSave = async (data: CustomerFormData) => {
    const input = toInput(data)
    if (editCustomer) {
      await updateCustomer(editCustomer.id, input)
      notify(t('customers.updateSuccess'))
    } else {
      await createCustomer(input)
      notify(t('customers.createSuccess'))
    }
    setEditCustomer(null)
    load()
  }

  const handleToggle = async (c: Customer) => {
    await toggleCustomerActive(c.id, !c.is_active)
    notify(c.is_active ? t('customers.disabled') : t('customers.enabled'))
    load()
  }

  const handleDelete = async (c: Customer) => {
    if (!confirm(t('customers.deleteConfirm'))) return
    await deleteCustomer(c.id)
    load()
  }

  const intentLabel = (level: string | null) => {
    if (level === 'high') return t('customers.intentHigh')
    if (level === 'medium') return t('customers.intentMedium')
    if (level === 'low') return t('customers.intentLow')
    return t('common.dash')
  }

  const totalPages = Math.max(1, Math.ceil(customers.length / PAGE_SIZE))
  const paged = customers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <PageShell>
      <PageHeader
        title={t('customers.title')}
        subtitle={t('customers.summary', { count: customers.length })}
        action={canCreate && (
          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>
            {t('customers.add')}
          </BtnPrimary>
        )}
      />

      {message && <AlertBanner variant="success">{message}</AlertBanner>}
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder={t('customers.searchPlaceholder')}
      />

      <DataPanel>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('customers.fullName')}</th>
              <th>{t('customers.contactInfo')}</th>
              <th>{t('customers.source')}</th>
              <th>{t('customers.intentLevel')}</th>
              <th>{t('common.status')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoading colSpan={6} message={t('common.loading')} />
            ) : customers.length === 0 ? (
              <TableEmpty colSpan={6} message={canCreate ? t('customers.emptyCanCreate') : t('customers.empty')} />
            ) : paged.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">{c.full_name}</td>
                <td>
                  <ContactActions phone={c.phone} viber={c.viber} wechat={c.wechat} whatsapp={c.whatsapp} facebook={c.facebook} compact />
                </td>
                <td>{getCustomerSourceLabel(t, c.source)}</td>
                <td>{intentLabel(c.intent_level)}</td>
                <td>
                  <StatusPill variant={c.is_active ? 'emerald' : 'rose'}>
                    {c.is_active ? t('employees.active') : t('employees.inactive')}
                  </StatusPill>
                </td>
                <td>
                  <div className="flex items-center gap-1">
                    <IconBtn icon={Eye} variant="rose" title={t('common.view')} onClick={() => navigate(`/customers/${c.id}`)} />
                    {canEdit && (
                      <IconBtn icon={Pencil} variant="slate" title={t('common.edit')} onClick={() => setEditCustomer(c)} />
                    )}
                    {canDelete && (
                      <>
                        <button onClick={() => handleToggle(c)} className="text-xs text-amber-600 hover:underline">
                          {c.is_active ? t('common.disable') : t('common.enable')}
                        </button>
                        <button onClick={() => handleDelete(c)} className="text-xs text-red-600 hover:underline">
                          {t('common.delete')}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} totalPages={totalPages} total={customers.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </DataPanel>

      {(showCreate || editCustomer) && (
        <CustomerFormModal
          customer={editCustomer}
          onClose={() => { setShowCreate(false); setEditCustomer(null) }}
          onSave={handleSave}
        />
      )}
      {detailCustomer && (
        <CustomerDetailModal
          customer={detailCustomer}
          onClose={() => setDetailCustomer(null)}
        />
      )}
    </PageShell>
  )
}
