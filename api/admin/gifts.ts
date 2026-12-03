// Owner's gift list.  GET: all gifts with status.  POST: add.  DELETE ?id=: remove.
import { requireAdmin } from '../_lib/auth.js'
import { db } from '../_lib/db.js'
import { suggestEmoji } from '../_lib/emoji.js'
import { body, HttpError, route, text } from '../_lib/http.js'

export default route({
  async GET(req, res) {
    requireAdmin(req)
    const { rows } = await db().query(`
      SELECT g.id, g.tier, g.name, g.emoji,
             CASE WHEN l.id IS NULL THEN 'available'
                  WHEN l.status = 'claimed' THEN 'won'
                  ELSE 'reserved' END AS status,
             l.customer_name AS "customerName"
        FROM gifts g
        LEFT JOIN links l ON l.id = g.link_id
       ORDER BY g.id`)
    res.json({ gifts: rows })
  },

  async POST(req, res) {
    requireAdmin(req)
    const b = body(req)
    if (b.tier !== 'small' && b.tier !== 'big') throw new HttpError(400, 'Choose small or big.')
    const name = text(b.name, 'Gift name', { max: 120, required: true })!
    const emoji = text(b.emoji, 'Icon', { max: 16 }) ?? suggestEmoji(name)
    const { rows } = await db().query(
      `INSERT INTO gifts (tier, name, emoji) VALUES ($1, $2, $3)
       RETURNING id, tier, name, emoji, 'available' AS status, NULL AS "customerName"`,
      [b.tier, name, emoji],
    )
    res.status(201).json({ gift: rows[0] })
  },

  async DELETE(req, res) {
    requireAdmin(req)
    const id = Number(req.query.id)
    if (!Number.isInteger(id)) throw new HttpError(400, 'Missing gift id.')
    const { rowCount } = await db().query('DELETE FROM gifts WHERE id = $1 AND link_id IS NULL', [id])
    if (!rowCount) throw new HttpError(409, 'This gift is already reserved or won, so it cannot be removed.')
    res.json({ ok: true })
  },
})
