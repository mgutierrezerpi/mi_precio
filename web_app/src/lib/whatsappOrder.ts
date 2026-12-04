import type { TFn } from './i18n'

/** The shop's WhatsApp number as wa.me wants it (digits only), or null.
 *
 *  `socialWhatsapp` is what shops fill in Settings; `whatsappUrl` is the older
 *  marketplace link and may hold a full wa.me URL. Anything that does not look
 *  like a phone (a wa.me/message/… short link, a typo) counts as no number:
 *  a wrong recipient is worse than letting the customer pick the chat. */
export function whatsappPhone(tenant: {
  socialWhatsapp?: string | null
  whatsappUrl?: string | null
}): string | null {
  for (const raw of [tenant.socialWhatsapp, tenant.whatsappUrl]) {
    const digits = phoneDigits(raw || '')
    if (digits.length >= 6 && digits.length <= 15) return digits
  }
  return null
}

/** The number inside a typed phone or a WhatsApp link.
 *
 *  A link is read by its parts — the `phone` parameter, or the wa.me path —
 *  because taking every digit glued the message onto the number:
 *  `wa.me/59899123456?text=Hola%2025` became 598991234562025. */
function phoneDigits(raw: string): string {
  const value = raw.trim()
  if (!/^(https?:|whatsapp:|wa\.me\/|api\.whatsapp\.com|www\.)/i.test(value)) {
    return value.replace(/\D/g, '').replace(/^00/, '')
  }
  let url: URL
  try {
    url = new URL(/^[a-z]+:/i.test(value) ? value : `https://${value}`)
  } catch {
    return ''
  }
  const param = url.searchParams.get('phone')
  if (param) return param.replace(/\D/g, '').replace(/^00/, '')
  const segment = url.pathname.split('/').filter(Boolean)[0] || ''
  return /^\+?\d+$/.test(segment) ? segment.replace(/\D/g, '') : ''
}

/** The link that sends `message` to the shop's chat.
 *
 *  Without a number wa.me only opens the chat picker, so the order reaches
 *  whoever the customer chooses — keep that only as the last resort. */
export function whatsappOrderHref(phone: string | null, message: string) {
  return `https://wa.me/${phone || ''}?text=${encodeURIComponent(message)}`
}

/** Country codes of the markets we sell in, longest first so 598 wins over 59. */
const COUNTRY_CODES = [
  '598',
  '595',
  '593',
  '591',
  '58',
  '57',
  '56',
  '55',
  '54',
  '52',
  '51',
  '34',
  '1',
]

/** A phone from `whatsappPhone` the way people read one: `59899000000` →
 *  `+598 99 000 000`. Grouping is a reading aid, not a dialing plan: after the
 *  country code the rest goes in threes from the right. A number without a
 *  known country code keeps its digits as they came. */
export function displayPhone(digits: string): string {
  const group = (s: string) => {
    const head = s.length % 3 || 3
    const parts = [s.slice(0, head)]
    for (let i = head; i < s.length; i += 3) parts.push(s.slice(i, i + 3))
    return parts.join(' ')
  }
  const code = COUNTRY_CODES.find(
    (c) => digits.startsWith(c) && digits.length - c.length >= 6
  )
  return code ? `+${code} ${group(digits.slice(code.length))}` : group(digits)
}

/** The customer's details as they read in the order message. It goes to the
 *  shop, so it is written in the language the shop chose. */
export function orderContactLines(
  customer: {
    name: string
    phone: string
    email: string
    delivery: 'pickup' | 'delivery'
    address: string
    notes: string
  },
  t: TFn
): string[] {
  const shipping = customer.delivery === 'delivery'
  const line = (key: string, value: string) => `${t(key)}: ${value}`
  return [
    customer.name && line('pub.order.name', customer.name),
    customer.phone && line('pub.order.phone', customer.phone),
    customer.email && line('pub.order.email', customer.email),
    line(
      'pub.order.delivery',
      t(shipping ? 'store.cartShipping' : 'store.cartPickup')
    ),
    shipping &&
      customer.address &&
      line('pub.order.address', customer.address),
    customer.notes && line('pub.order.notes', customer.notes),
  ].filter((entry): entry is string => Boolean(entry))
}
