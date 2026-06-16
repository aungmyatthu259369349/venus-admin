import { supabase } from './supabase'
import { fetchShopSettings } from './shopSettings'

export type NotificationTemplateKey = 'booking_confirm' | 'shoot_reminder' | 'delivery_ready'

export interface TemplateContext {
  customer_name?: string
  order_number?: string
  date?: string
  time?: string
  shop_name?: string
}

export function renderNotificationTemplate(template: string, ctx: TemplateContext): string {
  return template
    .replace(/\{\{customer_name\}\}/g, ctx.customer_name ?? '')
    .replace(/\{\{order_number\}\}/g, ctx.order_number ?? '')
    .replace(/\{\{date\}\}/g, ctx.date ?? '')
    .replace(/\{\{time\}\}/g, ctx.time ?? '')
    .replace(/\{\{shop_name\}\}/g, ctx.shop_name ?? '')
}

export async function getTemplateBody(key: NotificationTemplateKey): Promise<string> {
  const settings = await fetchShopSettings()
  return settings.notification_templates[key] ?? ''
}

export async function logNotification(input: {
  customer_id: string
  order_id?: string | null
  title: string
  body: string
  channel?: 'sms' | 'email' | 'app'
}): Promise<void> {
  const { error } = await supabase.from('notifications').insert({
    recipient_type: 'customer',
    customer_id: input.customer_id,
    order_id: input.order_id ?? null,
    title: input.title,
    body: input.body,
    channel: input.channel ?? 'app',
    status: 'sent',
    sent_at: new Date().toISOString(),
  })
  if (error) throw error
}

export function openViberChat(phone: string) {
  const digits = phone.replace(/\D/g, '')
  window.open(`viber://chat?number=%2B${digits}`, '_blank')
}

export function openWhatsAppChat(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '')
  window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, '_blank')
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
