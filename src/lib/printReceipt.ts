import type { TFunction } from 'i18next'
import type { Order, OrderPayment } from '../types/business'
import { formatMoney } from './dashboard'
import { getPaymentMethodLabel } from '../i18n/helpers'

export function printOrderReceipt(
  order: Order,
  payments: OrderPayment[],
  t: TFunction,
  locale: string,
  shopName?: string
) {
  const depositPaid = payments
    .filter((p) => p.payment_type === 'deposit')
    .reduce((s, p) => s + Number(p.amount), 0)
  const balancePaid = payments
    .filter((p) => p.payment_type !== 'deposit')
    .reduce((s, p) => s + Number(p.amount), 0)
  const unpaid = Math.max(0, Number(order.total_amount) - Number(order.paid_amount))
  const last = payments[0]

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"><title>${order.order_number}</title>
<style>
  body{font-family:"Noto Sans Myanmar",system-ui,sans-serif;padding:24px;max-width:400px;margin:0 auto;color:#1e293b}
  h1{font-size:18px;margin:0 0 4px} .sub{color:#64748b;font-size:12px;margin-bottom:16px}
  table{width:100%;border-collapse:collapse;font-size:13px} td{padding:6px 0;border-bottom:1px solid #f1f5f9}
  td:first-child{color:#64748b} .total{font-weight:700;font-size:15px} .foot{margin-top:20px;font-size:11px;color:#94a3b8;text-align:center}
</style></head><body>
  <h1>${shopName ?? t('brand.admin')}</h1>
  <p class="sub">${t('print.receipt')} · ${new Date().toLocaleString(locale)}</p>
  <table>
    <tr><td>${t('orders.orderNumber')}</td><td>${order.order_number}</td></tr>
    <tr><td>${t('customers.fullName')}</td><td>${order.customer?.full_name ?? '—'}</td></tr>
    <tr><td>${t('orders.packageName')}</td><td>${order.package_name}</td></tr>
    <tr><td>${t('orders.totalAmount')}</td><td>${formatMoney(Number(order.total_amount), locale)}</td></tr>
    <tr><td>${t('orders.depositPaid')}</td><td>${formatMoney(depositPaid, locale)}</td></tr>
    <tr><td>${t('orders.balancePaid')}</td><td>${formatMoney(balancePaid, locale)}</td></tr>
    <tr class="total"><td>${t('orders.unpaidAmount')}</td><td>${formatMoney(unpaid, locale)}</td></tr>
    ${last ? `<tr><td>${t('orders.lastPaymentMethod')}</td><td>${getPaymentMethodLabel(t, last.payment_method ?? 'cash')}</td></tr>` : ''}
  </table>
  <p class="foot">${t('print.thankYou')}</p>
  <script>window.print();window.onafterprint=()=>window.close()</script>
</body></html>`

  const w = window.open('', '_blank', 'width=480,height=640')
  if (w) {
    w.document.write(html)
    w.document.close()
  }
}
