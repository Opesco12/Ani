// Customer claim page.  GET: link state (gifts only once claimed).  POST: claim with name + phone.
import type { VercelRequest } from '@vercel/node'
import { db } from '../_lib/db.js'
import { body, HttpError, route, text } from '../_lib/http.js'

function tokenOf(req: VercelRequest) {
  const t = req.query.token
  if (typeof t !== 'string' || !/^[\w-]{6,40}$/.test(t)) throw new HttpError(404, 'This gift link does not exist.')
  return t
}

async function load(token: string) {
  const { rows } = await db().query(
    `SELECT id, status, small_count + big_count AS "giftCount",
            customer_name AS "customerName", claimed_at AS "claimedAt"
       FROM links WHERE token = $1`,
    [token],
  )
  if (!rows[0]) throw new HttpError(404, 'This gift link does not exist.')
  const { id, ...link } = rows[0]

  // Gifts stay hidden until the customer claims, so the spin is a real surprise.
  // Tier (small/big) is never sent to the customer.
  let gifts: unknown[] = []
  if (link.status === 'claimed') {
    const g = await db().query(
      `SELECT id, name, emoji FROM gifts WHERE link_id = $1 ORDER BY id`,
      [id],
    )
    gifts = g.rows
  }
  return { ...link, gifts }
}

export default route({
  async GET(req, res) {
    res.json({ link: await load(tokenOf(req)) })
  },

  async POST(req, res) {
    const token = tokenOf(req)
    const b = body(req)
    const name = text(b.name, 'Your name', { max: 80, required: true })
    const phone = text(b.phone, 'Phone number', { max: 20 })
    if (phone && !/^\+?[\d\s-]{7,20}$/.test(phone)) throw new HttpError(400, 'That phone number does not look right.')

    const { rowCount } = await db().query(
      `UPDATE links SET status = 'claimed', claimed_at = now(), customer_name = $2, customer_phone = $3
        WHERE token = $1 AND status = 'pending'`,
      [token, name, phone],
    )
    const link = await load(token)
    if (!rowCount && link.status === 'cancelled') throw new HttpError(410, 'This gift link is no longer active.')
    // Already claimed (e.g. a second tab): just return what was won.
    res.json({ link })
  },
})
