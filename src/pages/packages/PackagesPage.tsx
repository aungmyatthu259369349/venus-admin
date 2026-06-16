import { useEffect, useState } from 'react'

import { useTranslation } from 'react-i18next'

import { Plus, Pencil, Star, Gift } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'

import { PERMISSIONS } from '../../config/permissions'

import { fetchPackages, createPackage, updatePackage, togglePackageActive, togglePackageHot } from '../../lib/packages'

import { formatMoney } from '../../lib/dashboard'

import { Pagination } from '../../components/ui/Pagination'

import { useClientPagination } from '../../hooks/useClientPagination'

import {

  FormModal, FormModalBody, FormField, FormFooter, FormSection, inputCls,

} from '../../components/ui/FormModal'

import {
  PageShell, PageHeader, BtnPrimary, IconBtn, EmptyState, DataPanel,
} from '../../components/ui/PageUI'

import type { Package } from '../../types/business'



export function PackagesPage() {

  const { t, i18n } = useTranslation()

  const locale = { zh: 'zh-CN', en: 'en-US', my: 'my-MM' }[i18n.language] ?? 'zh-CN'

  const { hasPermission } = useAuth()

  const [packages, setPackages] = useState<Package[]>([])

  const [loading, setLoading] = useState(true)

  const [editPkg, setEditPkg] = useState<Package | null>(null)

  const [showCreate, setShowCreate] = useState(false)

  const { page, setPage, paged, totalPages, total, pageSize } = useClientPagination(packages)



  const canEdit = hasPermission(PERMISSIONS.PACKAGES_EDIT)



  const load = async () => {

    setLoading(true)

    setPackages(await fetchPackages())

    setLoading(false)

  }



  useEffect(() => { load() }, [])



  return (

    <PageShell>

      <PageHeader

        title={t('packages.title')}

        action={canEdit && (

          <BtnPrimary icon={Plus} onClick={() => setShowCreate(true)}>

            {t('packages.add')}

          </BtnPrimary>

        )}

      />



      {loading ? (

        <p className="text-slate-400">{t('common.loading')}</p>

      ) : packages.length === 0 ? (

        <EmptyState message={t('packages.empty')} />

      ) : (

        <>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {paged.map((pkg) => (

              <div key={pkg.id} className={`card-elevated p-5 ${!pkg.is_active ? 'opacity-60' : ''}`}>

                {pkg.image_url && <img src={pkg.image_url} alt="" className="mb-3 h-32 w-full rounded-lg object-cover" />}

                <div className="flex items-start justify-between">

                  <h3 className="font-semibold">{pkg.name}</h3>

                  {pkg.is_hot && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}

                </div>

                <p className="mt-1 text-lg font-bold text-brand">

                  {formatMoney(Number(pkg.discount_price ?? pkg.price), locale)}

                  {pkg.discount_price && <span className="ml-2 text-sm text-slate-400 line-through">{formatMoney(Number(pkg.price), locale)}</span>}

                </p>

                <p className="mt-2 text-xs text-slate-500">

                  {t('packages.retouchCount')}: {pkg.retouch_count} · {t('packages.outfitCount')}: {pkg.outfit_count}

                </p>

                {canEdit && (

                  <div className="mt-3 flex flex-wrap items-center gap-2">

                    <IconBtn icon={Pencil} variant="slate" onClick={() => setEditPkg(pkg)} title={t('common.edit')} />

                    <button onClick={() => togglePackageActive(pkg.id, !pkg.is_active).then(load)} className="text-sm text-amber-600 hover:underline">

                      {pkg.is_active ? t('packages.disable') : t('packages.enable')}

                    </button>

                    <button onClick={() => togglePackageHot(pkg.id, !pkg.is_hot).then(load)} className="text-sm text-brand hover:underline">

                      {pkg.is_hot ? '★' : '☆'} {t('packages.isHot')}

                    </button>

                  </div>

                )}

              </div>

            ))}

          </div>

          <DataPanel className="mt-4">

            <Pagination page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />

          </DataPanel>

        </>

      )}



      {(showCreate || editPkg) && (

        <PackageFormModal

          pkg={editPkg}

          onClose={() => { setShowCreate(false); setEditPkg(null) }}

          onSaved={() => { load(); setShowCreate(false); setEditPkg(null) }}

        />

      )}

    </PageShell>

  )

}



function PackageFormModal({ pkg, onClose, onSaved }: { pkg: Package | null; onClose: () => void; onSaved: () => void }) {

  const { t } = useTranslation()

  const [form, setForm] = useState({

    name: pkg?.name ?? '', price: pkg ? String(pkg.price) : '', discount_price: pkg?.discount_price ? String(pkg.discount_price) : '',

    shoot_duration: pkg?.shoot_duration ?? 120, outfit_count: pkg?.outfit_count ?? 1,

    retouch_count: pkg?.retouch_count ?? 0, raw_photo_count: pkg?.raw_photo_count ?? 0,

    album_count: pkg?.album_count ?? 0, frame_count: pkg?.frame_count ?? 0,

    description: pkg?.description ?? '', image_url: pkg?.image_url ?? '',

  })



  const submit = async (e: React.FormEvent) => {

    e.preventDefault()

    const data = {

      name: form.name, price: Number(form.price),

      discount_price: form.discount_price ? Number(form.discount_price) : null,

      shoot_duration: form.shoot_duration, outfit_count: form.outfit_count,

      retouch_count: form.retouch_count, raw_photo_count: form.raw_photo_count,

      album_count: form.album_count, frame_count: form.frame_count,

      description: form.description || null, image_url: form.image_url || null,

      is_active: true, is_hot: false, sort_order: 0,

    }

    if (pkg) await updatePackage(pkg.id, data)

    else await createPackage(data)

    onSaved()

  }



  const fields = [

    { key: 'name', label: t('packages.name') },

    { key: 'price', label: t('packages.price'), type: 'number' },

    { key: 'discount_price', label: t('packages.discountPrice'), type: 'number' },

    { key: 'shoot_duration', label: t('packages.shootDuration'), type: 'number' },

    { key: 'outfit_count', label: t('packages.outfitCount'), type: 'number' },

    { key: 'retouch_count', label: t('packages.retouchCount'), type: 'number' },

    { key: 'raw_photo_count', label: t('packages.rawPhotoCount'), type: 'number' },

    { key: 'album_count', label: t('packages.albumCount'), type: 'number' },

    { key: 'frame_count', label: t('packages.frameCount'), type: 'number' },

    { key: 'image_url', label: t('packages.imageUrl') },

    { key: 'description', label: t('packages.description') },

  ] as const



  return (

    <FormModal

      title={pkg ? t('packages.edit') : t('packages.add')}

      icon={Gift}

      onClose={onClose}

      onSubmit={submit}

      maxWidth="xl"

    >

      <FormModalBody>

        <FormSection>

          {fields.map(({ key, label, ...rest }) => (

            <FormField key={key} label={label} required={key === 'name' || key === 'price'}>

              <input

                type={'type' in rest ? rest.type : 'text'}

                value={form[key as keyof typeof form] as string | number}

                onChange={(e) => setForm((f) => ({ ...f, [key]: 'type' in rest && rest.type === 'number' ? Number(e.target.value) : e.target.value }))}

                className={inputCls}

              />

            </FormField>

          ))}

        </FormSection>

      </FormModalBody>

      <FormFooter onClose={onClose} />

    </FormModal>

  )

}

