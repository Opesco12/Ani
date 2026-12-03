import { useState } from 'react'
import { formatDate, giftCountText, whatsappChatUrl, type AdminLink, type LinkStatus } from '../../lib/api.ts'
import { ShareButtons } from './ShareButtons.tsx'

const FILTERS: { key: LinkStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Waiting' },
  { key: 'claimed', label: 'Claimed' },
  { key: 'cancelled', label: 'Cancelled' },
]

const STATUS_LABEL: Record<LinkStatus, string> = { pending: 'Waiting', claimed: 'Claimed', cancelled: 'Cancelled' }

export function LinksPanel({ links, onCancel }: { links: AdminLink[] | null; onCancel: (id: number) => Promise<unknown> }) {
  const [filter, setFilter] = useState<LinkStatus | 'all'>('all')
  const [q, setQ] = useState('')

  if (!links) return <p className="muted pad">Loading links…</p>

  const query = q.trim().toLowerCase()
  const shown = links.filter(
    (l) =>
      (filter === 'all' || l.status === filter) &&
      (!query ||
        [l.customerName, l.customerPhone, l.note, ...l.gifts.map((g) => g.name)]
          .filter(Boolean)
          .some((s) => s!.toLowerCase().includes(query))),
  )

  return (
    <section>
      <div className="toolbar">
        <div className="chips">
          {FILTERS.map((f) => (
            <button key={f.key} className="chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
              <span>{f.key === 'all' ? links.length : links.filter((l) => l.status === f.key).length}</span>
            </button>
          ))}
        </div>
        <input className="search" type="search" placeholder="Search name, phone, note, gift" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {shown.length === 0 ? (
        <p className="empty">{links.length === 0 ? 'No links yet. Create one above when a customer buys something.' : 'Nothing matches.'}</p>
      ) : (
        <ul className="link-list">
          {shown.map((l) => (
            <LinkRow key={l.id} link={l} onCancel={onCancel} />
          ))}
        </ul>
      )}
    </section>
  )
}

function LinkRow({ link: l, onCancel }: { link: AdminLink; onCancel: (id: number) => Promise<unknown> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function cancel() {
    if (!confirm('Cancel this link? Its gifts go back into the pool and the customer can no longer claim.')) return
    setBusy(true)
    setError(null)
    try {
      await onCancel(l.id)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <li className={`card link-row ${l.status}`}>
      <div className="link-top">
        <div>
          <div className="link-title">
            {l.status === 'claimed' ? l.customerName : l.note || 'Gift link'}
          </div>
          <div className="link-meta">
            {giftCountText(l.smallCount, l.bigCount)} · created {formatDate(l.createdAt)}
          </div>
        </div>
        <span className={`pill ${l.status}`}>{STATUS_LABEL[l.status]}</span>
      </div>

      {l.status === 'claimed' && (
        <div className="link-customer">
          {l.note && <div className="muted">Note: {l.note}</div>}
          {l.customerPhone && (
            <div>
              📞 <a href={`tel:${l.customerPhone}`}>{l.customerPhone}</a> ·{' '}
              <a href={whatsappChatUrl(l.customerPhone)} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </div>
          )}
          {l.claimedAt && <div className="muted">Claimed {formatDate(l.claimedAt)}</div>}
        </div>
      )}

      {l.gifts.length > 0 && (
        <div className="link-gifts">
          <span className="link-gifts-label">{l.status === 'claimed' ? 'Won' : 'Reserved'}</span>
          <ul>
            {l.gifts.map((g) => (
              <li key={g.id} className={g.tier}>
                {g.emoji} {g.name} <span className="gift-num">#{g.id}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {l.status === 'pending' && (
        <div className="link-actions">
          <ShareButtons token={l.token} small={l.smallCount} big={l.bigCount} />
          <button className="btn btn-text danger" onClick={cancel} disabled={busy}>
            {busy ? 'Cancelling…' : 'Cancel link'}
          </button>
        </div>
      )}
      {l.status === 'cancelled' && l.cancelledAt && <div className="muted">Cancelled {formatDate(l.cancelledAt)}</div>}
      {error && <p className="error">{error}</p>}
    </li>
  )
}
