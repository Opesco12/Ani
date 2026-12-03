import { useState, type FormEvent } from 'react'
import type { AdminGift, Tier } from '../../lib/api.ts'

type StatusFilter = 'all' | AdminGift['status']

const STATUS_LABEL: Record<AdminGift['status'], string> = {
  available: 'Available',
  reserved: 'Reserved',
  won: 'Won',
}

interface Props {
  gifts: AdminGift[] | null
  onAdd: (body: { tier: Tier; name: string; emoji: string }) => Promise<unknown>
  onRemove: (id: number) => Promise<unknown>
}

export function GiftsPanel({ gifts, onAdd, onRemove }: Props) {
  const [tier, setTier] = useState<Tier>('small')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [q, setQ] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<number | null>(null)

  if (!gifts) return <p className="muted pad">Loading gifts…</p>

  const query = q.trim().toLowerCase()
  const inTier = gifts.filter((g) => g.tier === tier)
  const shown = inTier.filter(
    (g) => (status === 'all' || g.status === status) && (!query || g.name.toLowerCase().includes(query) || String(g.id) === query),
  )

  async function remove(g: AdminGift) {
    if (!confirm(`Remove "${g.name}" (#${g.id}) from the gift list?`)) return
    setRemoving(g.id)
    setError(null)
    try {
      await onRemove(g.id)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setRemoving(null)
    }
  }

  return (
    <section>
      <div className="segmented" role="tablist">
        {(['small', 'big'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tier === t} onClick={() => setTier(t)}>
            {t === 'small' ? 'Small gifts' : 'Big gifts'}
            <span>
              {gifts.filter((g) => g.tier === t && g.status === 'available').length} left
            </span>
          </button>
        ))}
      </div>

      <AddGift tier={tier} onAdd={onAdd} />

      <div className="toolbar">
        <div className="chips">
          {(['all', 'available', 'reserved', 'won'] as const).map((s) => (
            <button key={s} className="chip" aria-pressed={status === s} onClick={() => setStatus(s)}>
              {s === 'all' ? 'All' : STATUS_LABEL[s]}
              <span>{s === 'all' ? inTier.length : inTier.filter((g) => g.status === s).length}</span>
            </button>
          ))}
        </div>
        <input className="search" type="search" placeholder="Search gifts or #number" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="error">{error}</p>}

      {shown.length === 0 ? (
        <p className="empty">Nothing here.</p>
      ) : (
        <ul className="card gift-list">
          {shown.map((g) => (
            <li key={g.id}>
              <span className="gift-num">#{g.id}</span>
              <span className="gift-list-emoji" aria-hidden="true">
                {g.emoji}
              </span>
              <span className="gift-list-name">
                {g.name}
                {g.customerName && <small> · {g.customerName}</small>}
              </span>
              <span className={`pill ${g.status}`}>{STATUS_LABEL[g.status]}</span>
              {g.status === 'available' ? (
                <button
                  className="icon-btn"
                  aria-label={`Remove ${g.name}`}
                  title="Remove"
                  onClick={() => remove(g)}
                  disabled={removing === g.id}
                >
                  ✕
                </button>
              ) : (
                <span className="icon-btn placeholder" aria-hidden="true" />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AddGift({ tier, onAdd }: { tier: Tier; onAdd: Props['onAdd'] }) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onAdd({ tier, name, emoji })
      setName('')
      setEmoji('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card add-gift" onSubmit={submit}>
      <div className="add-gift-row">
        <input
          className="emoji-input"
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          placeholder="🎁"
          aria-label="Icon (optional)"
          title="Icon (optional). Leave empty to pick one automatically."
          maxLength={16}
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Add a ${tier} gift, e.g. ${tier === 'small' ? 'Hair clip' : 'Fancy bag'}`}
          aria-label="Gift name"
          maxLength={120}
          required
        />
        <button className="btn btn-primary" disabled={busy || !name.trim()}>
          {busy ? 'Adding…' : 'Add'}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
