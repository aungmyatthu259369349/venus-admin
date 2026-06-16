import { Phone, Copy, Check } from 'lucide-react'

import { useState } from 'react'

import { useTranslation } from 'react-i18next'



interface ContactActionsProps {

  phone?: string | null

  viber?: string | null

  wechat?: string | null

  whatsapp?: string | null

  facebook?: string | null

  compact?: boolean

}



export function ContactActions({ phone, viber, wechat, whatsapp, facebook, compact }: ContactActionsProps) {

  const { t } = useTranslation()

  const [copied, setCopied] = useState<string | null>(null)



  const copy = async (value: string, key: string) => {

    try {

      await navigator.clipboard.writeText(value)

      setCopied(key)

      setTimeout(() => setCopied(null), 2000)

    } catch {

      /* ignore */

    }

  }



  const items = [

    phone ? { key: 'phone', label: t('common.phone'), value: phone, href: `tel:${phone.replace(/\s/g, '')}`, callable: true } : null,

    viber ? { key: 'viber', label: 'Viber', value: viber, href: `tel:${viber.replace(/\s/g, '')}`, callable: true } : null,

    whatsapp ? { key: 'whatsapp', label: 'WhatsApp', value: whatsapp, href: `https://wa.me/${whatsapp.replace(/\D/g, '')}`, callable: false } : null,

    wechat ? { key: 'wechat', label: t('customers.wechat'), value: wechat, href: null, callable: false } : null,

    facebook ? { key: 'facebook', label: 'Facebook', value: facebook, href: facebook.startsWith('http') ? facebook : null, callable: false } : null,

  ].filter(Boolean) as { key: string; label: string; value: string; href: string | null; callable: boolean }[]



  if (items.length === 0) return <span className="text-slate-400">—</span>



  return (

    <div className={`flex flex-wrap gap-1.5 ${compact ? '' : 'flex-col sm:flex-row'}`}>

      {items.map((item) => (

        <div key={item.key} className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs">

          <span className="text-slate-500">{item.label}:</span>

          {item.href ? (

            <a href={item.href} target={item.callable ? undefined : '_blank'} rel="noreferrer" className="font-medium text-slate-800 hover:text-brand">

              {item.value}

            </a>

          ) : (

            <span className="font-medium text-slate-800">{item.value}</span>

          )}

          {item.callable && item.href && (

            <a href={item.href} className="rounded p-0.5 text-emerald-600 hover:bg-emerald-50" title={t('contact.call')}>

              <Phone className="h-3.5 w-3.5" />

            </a>

          )}

          <button

            type="button"

            onClick={() => copy(item.value, item.key)}

            className="rounded p-0.5 text-slate-500 hover:bg-slate-100"

            title={t('contact.copy')}

          >

            {copied === item.key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}

          </button>

        </div>

      ))}

    </div>

  )

}

