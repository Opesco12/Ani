import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CreateLink } from '../components/admin/CreateLink.tsx'
import { Lights } from '../components/Festive.tsx'
import { GiftsPanel } from '../components/admin/GiftsPanel.tsx'
import { LinksPanel } from '../components/admin/LinksPanel.tsx'
import { api, ApiError, type AdminGift, type AdminLink } from '../lib/api.ts'

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null)

  useEffect(() => {
    api<{ authed: boolean }>('session')
      .then((d) => setAuthed(d.authed))
      .catch(() => setAuthed(false))
  }, [])

  if (authed === null) return <div className="admin-loading">Loading…</div>
  if (!authed) return <Login onDone={() => setAuthed(true)} />
  return <Dashboard onLoggedOut={() => setAuthed(false)} />
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api('session', { method: 'POST', body: { password } })
      onDone()
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <Lights />
      <form className="card login-card" onSubmit={submit}>
        <div className="login-emoji" aria-hidden="true">🎄</div>
        <div className="brand-mark dark">Ani's Ventures</div>
        <h1>Christmas gift desk</h1>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoFocus
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy || !password}>
          {busy ? 'Checking…' : 'Log in'}
        </button>
      </form>
    </div>
  )
}

type Tab = 'links' | 'gifts'

function Dashboard({ onLoggedOut }: { onLoggedOut: () => void }) {
  const [gifts, setGifts] = useState<AdminGift[] | null>(null)
  const [links, setLinks] = useState<AdminLink[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('links')

  const handle = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) onLoggedOut()
      throw err
    },
    [onLoggedOut],
  )

  const refresh = useCallback(async () => {
    try {
      const [g, l] = await Promise.all([
        api<{ gifts: AdminGift[] }>('admin/gifts'),
        api<{ links: AdminLink[] }>('admin/links'),
      ])
      setGifts(g.gifts)
      setLinks(l.links)
      setLoadError(null)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onLoggedOut()
      setLoadError((err as Error).message)
    }
  }, [onLoggedOut])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    refresh()
  }, [refresh])

  async function logout() {
    await api('session', { method: 'DELETE' }).catch(() => {})
    onLoggedOut()
  }

  /** Runs a change, then reloads everything so counts stay correct. */
  const mutate = useCallback(
    async <T,>(fn: () => Promise<T>) => {
      const result = await fn().catch(handle)
      await refresh()
      return result
    },
    [handle, refresh],
  )

  const left = (tier: 'small' | 'big') => gifts?.filter((g) => g.tier === tier && g.status === 'available').length ?? 0
  const total = (tier: 'small' | 'big') => gifts?.filter((g) => g.tier === tier).length ?? 0
  const waiting = links?.filter((l) => l.status === 'pending').length ?? 0
  const claimed = links?.filter((l) => l.status === 'claimed').length ?? 0

  return (
    <div className="admin">
      <header className="admin-header">
        <Lights />
        <div>
          <div className="brand-mark">Ani's Ventures</div>
          <div className="admin-sub">Christmas gift desk 🎄</div>
        </div>
        <button className="btn btn-ghost-light" onClick={logout}>
          Log out
        </button>
      </header>

      <main className="admin-main">
        {loadError && (
          <div className="card error-card">
            <p className="error">{loadError}</p>
            <button className="btn btn-ghost" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        <section className="stats" aria-label="Summary">
          <Stat label="Small gifts left" value={left('small')} of={total('small')} />
          <Stat label="Big gifts left" value={left('big')} of={total('big')} />
          <Stat label="Links waiting" value={waiting} />
          <Stat label="Gifts claimed" value={claimed} unit="links" />
        </section>

        <CreateLink
          smallLeft={left('small')}
          bigLeft={left('big')}
          ready={gifts !== null}
          onCreate={(body) =>
            mutate(() => api<{ link: AdminLink }>('admin/links', { method: 'POST', body }).then((d) => d.link))
          }
        />

        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'links'} onClick={() => setTab('links')}>
            Links {links && <span className="tab-count">{links.length}</span>}
          </button>
          <button role="tab" aria-selected={tab === 'gifts'} onClick={() => setTab('gifts')}>
            Gifts {gifts && <span className="tab-count">{gifts.length}</span>}
          </button>
        </div>

        {tab === 'links' ? (
          <LinksPanel
            links={links}
            onCancel={(id) => mutate(() => api(`admin/links?id=${id}`, { method: 'DELETE' }))}
          />
        ) : (
          <GiftsPanel
            gifts={gifts}
            onAdd={(body) => mutate(() => api('admin/gifts', { method: 'POST', body }))}
            onRemove={(id) => mutate(() => api(`admin/gifts?id=${id}`, { method: 'DELETE' }))}
          />
        )}
      </main>
    </div>
  )
}

function Stat({ label, value, of, unit }: { label: string; value: number; of?: number; unit?: string }) {
  return (
    <div className="stat">
      <div className="stat-value">
        {value}
        {of !== undefined && <span className="stat-of"> / {of}</span>}
        {unit && <span className="stat-of"> {unit}</span>}
      </div>
      <div className="stat-label">{label}</div>
      {of !== undefined && of > 0 && (
        <div className="meter" aria-hidden="true">
          <div style={{ width: `${(value / of) * 100}%` }} />
        </div>
      )}
    </div>
  )
}
