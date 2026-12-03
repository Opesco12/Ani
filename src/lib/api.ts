export type Tier = 'small' | 'big'

export interface Gift {
  id: number
  tier: Tier
  name: string
  emoji: string
}

export interface AdminGift extends Gift {
  status: 'available' | 'reserved' | 'won'
  customerName: string | null
}

export type LinkStatus = 'pending' | 'claimed' | 'cancelled'

export interface AdminLink {
  id: number
  token: string
  note: string | null
  status: LinkStatus
  smallCount: number
  bigCount: number
  customerName: string | null
  customerPhone: string | null
  createdAt: string
  claimedAt: string | null
  cancelledAt: string | null
  gifts: Gift[]
}

/** What the customer's page receives: no small/big information. */
export interface PublicLink {
  status: LinkStatus
  giftCount: number
  customerName: string | null
  claimedAt: string | null
  gifts: Omit<Gift, 'tier'>[]
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, {
      method: init?.method ?? 'GET',
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
      credentials: 'same-origin',
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong. Please try again.')
  return data as T
}

export function linkUrl(token: string) {
  return `${window.location.origin}/c/${token}`
}

export function giftCountText(small: number, big: number) {
  const parts = []
  if (big) parts.push(`${big} big`)
  if (small) parts.push(`${small} small`)
  return parts.join(' + ')
}

/** Opens WhatsApp with the gift message ready; the owner picks the chat. */
export function whatsappShareUrl(token: string, small: number, big: number) {
  const n = small + big
  const message =
    `🎁 Thank you for shopping with Ani's Ventures!\n\n` +
    `You have ${n} gift${n === 1 ? '' : 's'} waiting for you. Tap the link, spin the wheel and see what you won:\n` +
    linkUrl(token)
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

/** Opens a WhatsApp chat with a customer's number (Nigerian 0… numbers become 234…). */
export function whatsappChatUrl(phone: string) {
  return `https://wa.me/${phone.replace(/[^\d]/g, '').replace(/^0/, '234')}`
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}
