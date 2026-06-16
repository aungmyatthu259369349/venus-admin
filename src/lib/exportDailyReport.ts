import type { FinanceReport, DailyMethodBreakdown } from '../types/business'
import type { DailyExportLine } from './globalSearch'

export interface DailyExportLabels {
  title: string
  date: string
  summary: string
  orderPayments: string
  otherIncome: string
  refundsExpenses: string
  netTotal: string
  cash: string
  transfer: string
  total: string
  detailTitle: string
  colType: string
  colAmount: string
  colMethod: string
  colReference: string
  colCustomer: string
  colNote: string
}

function escapeCsv(val: string | number) {
  const s = String(val)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function exportDailyReportCsv(
  date: string,
  report: FinanceReport,
  breakdown: DailyMethodBreakdown,
  lines: DailyExportLine[],
  labels: DailyExportLabels,
  formatMoney: (n: number) => string,
) {
  const rows: string[] = [
    [labels.title, date].map(escapeCsv).join(','),
    '',
    [labels.summary, ''].map(escapeCsv).join(','),
    [labels.orderPayments, formatMoney(report.order_payments)].map(escapeCsv).join(','),
    [labels.otherIncome, formatMoney(report.other_income)].map(escapeCsv).join(','),
    [labels.refundsExpenses, formatMoney(report.refunds_expenses)].map(escapeCsv).join(','),
    [labels.netTotal, formatMoney(report.net_total)].map(escapeCsv).join(','),
    '',
    [labels.cash, formatMoney(breakdown.cash)].map(escapeCsv).join(','),
    [labels.transfer, formatMoney(breakdown.transfer)].map(escapeCsv).join(','),
    [labels.total, formatMoney(breakdown.total)].map(escapeCsv).join(','),
    '',
    [labels.detailTitle, labels.colType, labels.colAmount, labels.colMethod, labels.colReference, labels.colCustomer, labels.colNote].map(escapeCsv).join(','),
    ...lines.map((l) =>
      [l.date, l.type, formatMoney(l.amount), l.method, l.reference, l.customer, l.note].map(escapeCsv).join(',')
    ),
  ]

  const bom = '\uFEFF'
  const blob = new Blob([bom + rows.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `daily-report-${date}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function printDailyReportPdf(
  date: string,
  report: FinanceReport,
  breakdown: DailyMethodBreakdown,
  lines: DailyExportLine[],
  labels: DailyExportLabels,
  formatMoney: (n: number) => string,
  shopName?: string,
) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${labels.title} ${date}</title>
<style>
  body{font-family:system-ui,sans-serif;padding:24px;color:#111;font-size:13px}
  h1{font-size:18px;margin:0 0 4px} h2{font-size:14px;margin:20px 0 8px;color:#444}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
  th{background:#f8fafc;font-size:11px}
  .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:12px}
  .card{border:1px solid #e2e8f0;border-radius:8px;padding:10px}
  .card strong{display:block;font-size:16px;margin-top:4px}
  .highlight{border-color:#fecdd3;background:#fff1f2}
  @media print{body{padding:12px}}
</style></head><body>
<h1>${shopName ?? ''} — ${labels.title}</h1>
<p>${labels.date}: ${date}</p>
<h2>${labels.summary}</h2>
<div class="grid">
  <div class="card"><span>${labels.orderPayments}</span><strong>${formatMoney(report.order_payments)}</strong></div>
  <div class="card"><span>${labels.otherIncome}</span><strong>${formatMoney(report.other_income)}</strong></div>
  <div class="card"><span>${labels.refundsExpenses}</span><strong>${formatMoney(report.refunds_expenses)}</strong></div>
  <div class="card highlight"><span>${labels.netTotal}</span><strong>${formatMoney(report.net_total)}</strong></div>
  <div class="card"><span>${labels.cash}</span><strong>${formatMoney(breakdown.cash)}</strong></div>
  <div class="card"><span>${labels.transfer}</span><strong>${formatMoney(breakdown.transfer)}</strong></div>
</div>
<h2>${labels.detailTitle}</h2>
<table><thead><tr>
  <th>${labels.colType}</th><th>${labels.colAmount}</th><th>${labels.colMethod}</th>
  <th>${labels.colReference}</th><th>${labels.colCustomer}</th><th>${labels.colNote}</th>
</tr></thead><tbody>
${lines.map((l) => `<tr><td>${l.type}</td><td>${formatMoney(l.amount)}</td><td>${l.method}</td><td>${l.reference}</td><td>${l.customer}</td><td>${l.note}</td></tr>`).join('')}
</tbody></table>
<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300)}</script>
</body></html>`

  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(html)
  w.document.close()
}
