import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { VercelRequest } from '@vercel/node'
import { HttpError } from './http.js'

const COOKIE = 'ani_session'
const MAX_AGE = 60 * 60 * 24 * 30 // 30 days

function env(name: string) {
  const v = process.env[name]
  if (!v) throw new Error(`${name} is not set`)
  return v
}

function sign(value: string) {
  return createHmac('sha256', env('SESSION_SECRET')).update(value).digest('base64url')
}

function sameText(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function passwordMatches(input: string) {
  return sameText(input, env('ADMIN_PASSWORD'))
}

function cookieAttrs(maxAge: number) {
  // Deployed sites are always HTTPS. Locally (vercel dev) the site may be opened
  // over plain http from a phone on the LAN, where a Secure cookie would be dropped.
  const deployed = process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview'
  const secure = deployed ? '; Secure' : ''
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export function sessionCookie() {
  const expires = String(Date.now() + MAX_AGE * 1000)
  return `${COOKIE}=${expires}.${sign(expires)}; ${cookieAttrs(MAX_AGE)}`
}

export function clearedCookie() {
  return `${COOKIE}=; ${cookieAttrs(0)}`
}

export function isAdmin(req: VercelRequest) {
  const raw = req.cookies?.[COOKIE]
  if (!raw) return false
  const [expires, sig] = raw.split('.')
  if (!expires || !sig || !sameText(sig, sign(expires))) return false
  return Number(expires) > Date.now()
}

export function requireAdmin(req: VercelRequest) {
  if (!isAdmin(req)) throw new HttpError(401, 'Please log in again.')
}
