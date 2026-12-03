import { useState, type FormEvent } from 'react'
import { giftCountText, linkUrl, type AdminLink } from '../../lib/api.ts'
import { ShareButtons } from './ShareButtons.tsx'

const MAX = 20

interface Props {
  smallLeft: number
  bigLeft: number
  ready: boolean
  onCreate: (body: { smallCount: number; bigCount: number; note: string }) => Promise<AdminLink>
}

export function CreateLink({ smallLeft, bigLeft, ready, onCreate }: Props) {
  const [small, setSmall] = useState(0)
  const [big, setBig] = useState(0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<AdminLink | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setCreated(await onCreate({ smallCount: small, bigCount: big, note }))
      setSmall(0)
      setBig(0)
      setNote('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (created) {
    return (
      <section className="card create created">
        <div className="created-head">
          <span className="big-emoji small">🎉</span>
          <div>
            <h2>Link ready</h2>
            <p className="muted">
              {giftCountText(created.smallCount, created.bigCount)} gift
              {created.smallCount + created.bigCount === 1 ? '' : 's'} reserved
              {created.note ? ` · ${created.note}` : ''}
            </p>
          </div>
        </div>
        <input className="link-box" readOnly value={linkUrl(created.token)} onFocus={(e) => e.target.select()} />
        <ShareButtons token={created.token} small={created.smallCount} big={created.bigCount} />
        <button className="btn btn-text" onClick={() => setCreated(null)}>
          + Create another link
        </button>
      </section>
    )
  }

  const nothingLeft = ready && smallLeft === 0 && bigLeft === 0
  return (
    <form className="card create" onSubmit={submit}>
      <h2>New gift link</h2>
      <p className="muted">How many items did the customer buy?</p>

      <div className="steppers">
        <Stepper label="Big items" hint={`${bigLeft} big gifts left`} value={big} max={Math.min(MAX, bigLeft)} onChange={setBig} />
        <Stepper label="Small items" hint={`${smallLeft} small gifts left`} value={small} max={Math.min(MAX, smallLeft)} onChange={setSmall} />
      </div>

      <label className="field">
        <span>
          Note <em>(optional: customer or order)</em>
        </span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Mrs Bisi, 2 gowns + 1 bag" />
      </label>

      {nothingLeft && <p className="error">All gifts are reserved or won. Add more gifts in the Gifts tab.</p>}
      {error && <p className="error">{error}</p>}

      <button className="btn btn-primary btn-lg" disabled={busy || small + big === 0}>
        {busy ? 'Creating…' : small + big === 0 ? 'Choose at least 1 item' : `Create link for ${small + big} gift${small + big === 1 ? '' : 's'}`}
      </button>
    </form>
  )
}

function Stepper({
  label,
  hint,
  value,
  max,
  onChange,
}: {
  label: string
  hint: string
  value: number
  max: number
  onChange: (n: number) => void
}) {
  return (
    <div className="stepper">
      <div>
        <div className="stepper-label">{label}</div>
        <div className="stepper-hint">{hint}</div>
      </div>
      <div className="stepper-controls">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} onClick={() => onChange(Math.max(0, value - 1))} disabled={value === 0}>
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>
          +
        </button>
      </div>
    </div>
  )
}
