import { supabase } from './supabase'
import type { PaymentMethod, ShopSettings } from '../types/business'

const DEFAULT_SETTINGS: ShopSettings = {
  id: true,
  shop_name: null,
  logo_url: null,
  phone: null,
  email: null,
  address: null,
  business_hours: null,
  order_number_prefix: 'ORD',
  order_number_format: 'ORD-{date}-{seq}',
  tax_rate: 0,
  enabled_payment_methods: ['cash', 'kbzpay', 'wavepay', 'bank_transfer', 'other'],
  notification_templates: {},
  updated_at: new Date().toISOString(),
}

export async function fetchShopSettings(): Promise<ShopSettings> {
  const { data, error } = await supabase.from('shop_settings').select('*').eq('id', true).single()
  if (error || !data) return DEFAULT_SETTINGS
  return {
    ...data,
    enabled_payment_methods: (data.enabled_payment_methods ?? DEFAULT_SETTINGS.enabled_payment_methods) as PaymentMethod[],
    notification_templates: (data.notification_templates ?? {}) as Record<string, string>,
  }
}

export async function updateShopSettings(input: Partial<ShopSettings>): Promise<void> {
  const { id: _id, updated_at: _ua, ...rest } = input
  const { error } = await supabase.from('shop_settings').update(rest).eq('id', true)
  if (error) throw error
}
