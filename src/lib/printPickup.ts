import type { TFunction } from 'i18next'
import type { DeliveryTask, Order } from '../types/business'
import { getDeliveryStatusLabel } from '../i18n/helpers'

export function printPickupSlip(
  order: Order,
  delivery: DeliveryTask | null,
  t: TFunction,
  locale: string,
  shopName?: string
) {
  const items: string[] = []
  if (delivery?.includes_retouched) items.push(t('delivery.includesRetouched'))
  if (delivery?.includes_album) items.push(t('delivery.includesAlbum'))
  if (delivery?.includes_frame) items.push(t('delivery.includesFrame'))
  if (delivery?.includes_usb) items.push(t('delivery.includesUsb'))

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"><title>${order.order_number}</title>
<style>
  body{font-family:"Noto Sans Myanmar",system-ui,sans-serif;padding:24px;max-width:400px;margin:0 auto;color:#1e293b}
  h1{font-size:18px;margin:0 0 4px} .sub{color:#64748b;font-size:12px;margin-bottom:16px}
  table{width:100%;border-collapse:collapse;font-size:13px} td{padding:6px 0;border-bottom:1px solid #f1f5f9}
  td:first-child{color:#64748b;width:40%} .items{margin:12px 0;padding:12px;background:#f8fafc;border-radius:8px;font-size:13px}
  .sign{margin-top:32px;border-top:1px dashed #cbd5e1;padding-top:12px;font-size:12px;color:#64748b}
  .foot{margin-top:20px;font-size:11px;color:#94a3b8;text-align:center}
</style></head><body>
  <h1>${shopName ?? t('brand.admin')}</h1>
  <p class="sub">${t('print.pickupSlip')} · ${new Date().toLocaleString(locale)}</p>
  <table>
    <tr><td>${t('orders.orderNumber')}</td><td>${order.order_number}</td></tr>
    <tr><td>${t('customers.fullName')}</td><td>${order.customer?.full_name ?? '—'}</td></tr>
    <tr><td>${t('orders.packageName')}</td><td>${order.package_name}</td></tr>
    <tr><td>${t('delivery.status')}</td><td>${delivery ? getDeliveryStatusLabel(t, delivery.status) : '—'}</td></tr>
    ${delivery?.tracking_no ? `<tr><td>${t('delivery.trackingNo')}</td><td>${delivery.tracking_no}</td></tr>` : ''}
  </table>
  <div class="items">
    <strong>${t('delivery.content')}:</strong><br/>
    ${items.length ? items.join(' · ') : '—'}
  </div>
  <div class="sign">${t('print.customerSign')}: _______________________</div>
  <p class="foot">${t('print.pickupThankYou')}</p>
  <script>window.print();window.onafterprint=()=>window.close()</script>
</body></html>`

  const w = window.open('', '_blank', 'width=480,height=720')
  if (w) {
    w.document.write(html)
    w.document.close()
  }
}
