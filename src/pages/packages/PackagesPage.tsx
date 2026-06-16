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

  FormModal, FormModalBody, FormField, FormFooter, inputCls,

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
    name: pkg?.name ?? '',
    price: pkg ? String(pkg.price) : '',
    discount_price: pkg?.discount_price ? String(pkg.discount_price) : '',
    shoot_duration: pkg?.shoot_duration ?? 120,
    outfit_count: pkg?.outfit_count ?? 1,
    retouch_count: pkg?.retouch_count ?? 0,
    raw_photo_count: pkg?.raw_photo_count ?? 0,
    album_count: pkg?.album_count ?? 0,
    frame_count: pkg?.frame_count ?? 0,
    description: pkg?.description ?? '',
    image_url: pkg?.image_url ?? '',
  })

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const data = {
      name: form.name,
      price: Number(form.price),
      discount_price: form.discount_price ? Number(form.discount_price) : null,
      shoot_duration: form.shoot_duration,
      outfit_count: form.outfit_count,
      retouch_count: form.retouch_count,
      raw_photo_count: form.raw_photo_count,
      album_count: form.album_count,
      frame_count: form.frame_count,
      description: form.description || null,
      image_url: form.image_url || null,
      is_active: true,
      is_hot: false,
      sort_order: 0,
    }
    if (pkg) await updatePackage(pkg.id, data)
    else await createPackage(data)
    onSaved()
  }

  return (
    <FormModal
      title={pkg ? t('packages.edit') : t('packages.add')}
      icon={Gift}
      onClose={onClose}
      onSubmit={submit}
      maxWidth="xl"
    >
      <FormModalBody>
        <div className="form-grid-2">
          <FormField label={t('packages.name')} required>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.price')} required>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(e) => set('price', e.target.value)}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.discountPrice')}>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.discount_price}
              onChange={(e) => set('discount_price', e.target.value)}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.shootDuration')}>
            <input
              type="number"
              min="0"
              value={form.shoot_duration}
              onChange={(e) => set('shoot_duration', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.outfitCount')}>
            <input
              type="number"
              min="0"
              value={form.outfit_count}
              onChange={(e) => set('outfit_count', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.retouchCount')}>
            <input
              type="number"
              min="0"
              value={form.retouch_count}
              onChange={(e) => set('retouch_count', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.rawPhotoCount')}>
            <input
              type="number"
              min="0"
              value={form.raw_photo_count}
              onChange={(e) => set('raw_photo_count', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.albumCount')}>
            <input
              type="number"
              min="0"
              value={form.album_count}
              onChange={(e) => set('album_count', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.frameCount')}>
            <input
              type="number"
              min="0"
              value={form.frame_count}
              onChange={(e) => set('frame_count', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label={t('packages.imageUrl')}>
            <input
              type="url"
              value={form.image_url}
              onChange={(e) => set('image_url', e.target.value)}
              className={inputCls}
              placeholder="https://"
            />
          </FormField>

          <FormField label={t('packages.description')} className="sm:col-span-2">
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              className={`${inputCls} min-h-[88px] resize-y`}
              rows={3}
            />
          </FormField>
        </div>
      </FormModalBody>
      <FormFooter onClose={onClose} />
    </FormModal>
  )
}

