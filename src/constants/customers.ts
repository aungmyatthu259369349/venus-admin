export const SOCIAL_CONTACT_TYPES = ['wechat', 'viber', 'facebook', 'whatsapp'] as const
export type SocialContactType = (typeof SOCIAL_CONTACT_TYPES)[number]

export const CUSTOMER_SOURCE_KEYS = [
  'store_inquiry',
  'wechat',
  'facebook',
  'tiktok',
  'branch_store',
  'friend_referral',
] as const
export type CustomerSourceKey = (typeof CUSTOMER_SOURCE_KEYS)[number]

export function pickSocialContact(customer: {
  wechat?: string | null
  viber?: string | null
  facebook?: string | null
  whatsapp?: string | null
}): { type: SocialContactType | ''; value: string } {
  if (customer.wechat) return { type: 'wechat', value: customer.wechat }
  if (customer.viber) return { type: 'viber', value: customer.viber }
  if (customer.facebook) return { type: 'facebook', value: customer.facebook }
  if (customer.whatsapp) return { type: 'whatsapp', value: customer.whatsapp }
  return { type: '', value: '' }
}

export function resolveSourceKey(source: string | null | undefined): CustomerSourceKey | '' {
  if (!source) return ''
  if ((CUSTOMER_SOURCE_KEYS as readonly string[]).includes(source)) return source as CustomerSourceKey
  return ''
}
