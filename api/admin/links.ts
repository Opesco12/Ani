// Owner's claim links.  GET: all links.  POST: create (reserves random gifts).  DELETE ?id=: cancel.
import { randomBytes } from 'node:crypto'
import type pg from 'pg'
import { requireAdmin } from '../_lib/auth.js'
import { db, transaction } from '../_lib/db.js'
import { body, count, HttpError, route, text } from '../_lib/http.js'

const MAX_PER_TIER = 20

const LINK_SELECT = `
  SELECT l.id, l.token, l.note, l.status,
         l.small_count AS "smallCount", l.big_count AS "bigCount",
         l.customer_name AS "customerName", l.customer_phone AS "customerPhone",
         l.created_at AS "createdAt", l.claimed_at AS "claimedAt", l.cancelled_at AS "cancelledAt",
         COALESCE(json_agg(json_build_object('id', g.id, 'tier', g.tier, 'name', g.name, 'emoji', g.emoji)
                  ORDER BY g.tier, g.id) FILTER (WHERE g.id IS NOT NULL), '[]') AS gifts
    FROM links l
    LEFT JOIN gifts g ON g.link_id = l.id`

async function reserve(client: pg.PoolClient, linkId: number, tier: 'small' | 'big', n: number) {
  if (n === 0) return
  const { rowCount } = await client.query(
    `UPDATE gifts SET link_id = $1
      WHERE id IN (SELECT id FROM gifts
                    WHERE tier = $2 AND link_id IS NULL
                    ORDER BY random() LIMIT $3
                    FOR UPDATE SKIP LOCKED)`,
    [linkId, tier, n],
  )
  if ((rowCount ?? 0) < n) {
    const left = rowCount ?? 0
    throw new HttpError(409, `Only ${left} ${tier} gift${left === 1 ? '' : 's'} left. Add more gifts or lower the number.`)
  }
}

export default route({
  async GET(req, res) {
    requireAdmin(req)
    const { rows } = await db().query(`${LINK_SELECT} GROUP BY l.id ORDER BY l.created_at DESC`)
    res.json({ links: rows })
  },

  async POST(req, res) {
    requireAdmin(req)
    const b = body(req)
    const small = count(b.smallCount, 'Small items', MAX_PER_TIER)
    const big = count(b.bigCount, 'Big items', MAX_PER_TIER)
    if (small + big === 0) throw new HttpError(400, 'Add at least one item.')
    const note = text(b.note, 'Note', { max: 200 })

    const id = await transaction(async (client) => {
      const token = randomBytes(9).toString('base64url')
      const { rows } = await client.query(
        'INSERT INTO links (token, note, small_count, big_count) VALUES ($1, $2, $3, $4) RETURNING id',
        [token, note, small, big],
      )
      await reserve(client, rows[0].id, 'small', small)
      await reserve(client, rows[0].id, 'big', big)
      return rows[0].id as number
    })

    const { rows } = await db().query(`${LINK_SELECT} WHERE l.id = $1 GROUP BY l.id`, [id])
    res.status(201).json({ link: rows[0] })
  },

  async DELETE(req, res) {
    requireAdmin(req)
    const id = Number(req.query.id)
    if (!Number.isInteger(id)) throw new HttpError(400, 'Missing link id.')
    await transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE links SET status = 'cancelled', cancelled_at = now() WHERE id = $1 AND status = 'pending'`,
        [id],
      )
      if (!rowCount) throw new HttpError(409, 'Only links that have not been claimed can be cancelled.')
      await client.query('UPDATE gifts SET link_id = NULL WHERE link_id = $1', [id])
    })
    res.json({ ok: true })
  },
})
