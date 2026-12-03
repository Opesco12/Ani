import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { FestiveShell } from '../components/Festive.tsx'
import { Wheel, type WheelRelease } from '../components/Wheel.tsx'
import { api, formatDate, type PublicLink } from '../lib/api.ts'
import { celebrate, popAt } from '../lib/confetti.ts'
import { spinTarget } from '../lib/wheel.ts'

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SPIN_MS = reducedMotion ? 1200 : 5500
/** Slowest flick (degrees per ms) that still counts as a spin. */
const MIN_FLICK = 0.25
const PHONE_RE = /^\+?[\d\s-]{7,20}$/

type Phase = 'details' | 'ready' | 'spinning'

export default function Claim() {
  const { token } = useParams()
  const [link, setLink] = useState<PublicLink | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [phase, setPhase] = useState<Phase>('details')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)

  const [rotation, setRotation] = useState(0)
  const [duration, setDuration] = useState(SPIN_MS)
  const [justWon, setJustWon] = useState(false)
  const claim = useRef<Promise<PublicLink> | null>(null)
  const wheelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api<{ link: PublicLink }>(`claim/${token}`)
      .then((d) => setLink(d.link))
      .catch((e: Error) => setLoadError(e.message))
  }, [token])

  function toWheel(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Please enter your name.')
    if (phone.trim() && !PHONE_RE.test(phone.trim())) return setError('That phone number does not look right.')
    setError(null)
    setHint(null)
    setPhase('ready')
    wheelRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
  }

  function spin(from: number, direction: 1 | -1, power: number) {
    if (phase !== 'ready') return
    // The gifts were picked on the server when the link was made; this just records the claim.
    claim.current = api<{ link: PublicLink }>(`claim/${token}`, {
      method: 'POST',
      body: { name, phone },
    }).then((d) => d.link)
    claim.current.catch(() => {}) // handled when the wheel stops
    const turns = Math.round(Math.min(9, Math.max(5, 4 + power * 3)))
    setHint(null)
    setPhase('spinning')
    setDuration(SPIN_MS)
    setRotation(spinTarget(from, direction, turns))
  }

  function onRelease({ current, velocity, tap }: WheelRelease) {
    if (tap) return spin(current, 1, 1)
    if (Math.abs(velocity) >= MIN_FLICK) return spin(current, velocity > 0 ? 1 : -1, Math.abs(velocity))
    // Too gentle: leave the wheel where the finger left it.
    setDuration(0)
    setRotation(current)
    setHint('Give it a stronger swipe! 💪')
  }

  async function onSpinEnd() {
    if (phase !== 'spinning' || !claim.current) return
    try {
      const result = await claim.current
      setLink(result)
      setJustWon(true)
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
    } catch (err) {
      setError((err as Error).message)
      setPhase('details')
    }
  }

  if (loadError) {
    return (
      <FestiveShell>
        <div className="note-card">
          <div className="big-emoji">🔍</div>
          <h2>We couldn't open this gift</h2>
          <p className="muted">{loadError}</p>
          <p className="muted">Please check the link you were sent, or contact Ani's Ventures.</p>
        </div>
      </FestiveShell>
    )
  }

  if (!link) {
    return (
      <FestiveShell>
        <div className="note-card">
          <div className="big-emoji bounce">🎁</div>
          <p className="muted">Unwrapping your link…</p>
        </div>
      </FestiveShell>
    )
  }

  if (link.status === 'cancelled') {
    return (
      <FestiveShell>
        <div className="note-card">
          <div className="big-emoji">📭</div>
          <h2>This gift link is no longer active</h2>
          <p className="muted">Please contact Ani's Ventures if you think this is a mistake.</p>
        </div>
      </FestiveShell>
    )
  }

  if (link.status === 'claimed') {
    return (
      <FestiveShell>
        <Presents link={link} fresh={justWon} />
      </FestiveShell>
    )
  }

  const total = link.giftCount
  const firstName = name.trim().split(/\s+/)[0]
  return (
    <FestiveShell>
      <div className="intro">
        <p className="eyebrow">A little thank-you, just for you</p>
        <h1>
          You have <span className="gold-num">{total}</span> gift{total === 1 ? '' : 's'} under the tree!
        </h1>
        <p className="lede">
          {phase === 'details' ? 'Tell us your name, then spin the wheel' : 'One spin reveals them all'}
        </p>
      </div>

      <div ref={wheelRef}>
        <Wheel
          rotation={rotation}
          duration={duration}
          spinning={phase === 'spinning'}
          interactive={phase === 'ready'}
          onRelease={onRelease}
          onHubClick={() => spin(rotation, 1, 1)}
          onSpinEnd={onSpinEnd}
        />
      </div>

      {phase === 'details' ? (
        <form className="tag-card" onSubmit={toWheel} noValidate>
          <div className="tag-hole" aria-hidden="true" />
          <p className="tag-title">Who's this gift for?</p>
          <label className="field">
            <span>Your name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
              autoComplete="name"
              placeholder="e.g. Ada Obi"
            />
          </label>
          <label className="field">
            <span>
              Phone number <em>(optional)</em>
            </span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              maxLength={20}
              autoComplete="tel"
              placeholder="e.g. 0803 123 4567"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-festive btn-lg" disabled={!name.trim()}>
            Continue to the wheel
          </button>
        </form>
      ) : (
        <div className="tag-card spin-card" aria-live="polite">
          <div className="tag-hole" aria-hidden="true" />
          {phase === 'ready' ? (
            <>
              <p className="tag-title">Your turn, {firstName}! 🎄</p>
              <p>
                <strong>Swipe the wheel</strong> with your finger to spin it, or tap <strong>SPIN</strong> in the middle.
              </p>
              {hint && <p className="spin-hint">{hint}</p>}
              <button type="button" className="btn btn-text change" onClick={() => setPhase('details')}>
                ← Change name
              </button>
            </>
          ) : (
            <>
              <p className="tag-title">Spinning… good luck! ✨</p>
              <p className="muted">Your presents are on their way.</p>
            </>
          )}
        </div>
      )}
    </FestiveShell>
  )
}

const WRAPS = ['wrap-red', 'wrap-green', 'wrap-gold']

function Presents({ link, fresh }: { link: PublicLink; fresh: boolean }) {
  const [opened, setOpened] = useState<Set<number>>(() => new Set(fresh ? [] : link.gifts.map((g) => g.id)))
  // Mirror of `opened` for handlers that run later (Open all's timers).
  const openedRef = useRef(opened)
  const refs = useRef(new Map<number, HTMLButtonElement>())
  const n = link.gifts.length
  const allOpen = opened.size === n

  function open(id: number) {
    if (openedRef.current.has(id)) return
    const next = new Set(openedRef.current).add(id)
    openedRef.current = next
    setOpened(next)
    const el = refs.current.get(id)
    if (el) popAt(el)
    if (next.size === n) setTimeout(celebrate, 650)
  }

  function openAll() {
    link.gifts
      .filter((g) => !openedRef.current.has(g.id))
      .forEach((g, i) => setTimeout(() => open(g.id), i * 450))
  }

  return (
    <div className={`presents-page ${fresh ? 'fresh' : ''}`}>
      <div className="intro">
        {allOpen ? (
          <>
            <p className="eyebrow">{fresh ? 'Merry Christmas' : 'Welcome back'}</p>
            <h1>
              {link.customerName}, you won {n} gift{n === 1 ? '' : 's'}! 🎄
            </h1>
            {!fresh && link.claimedAt && <p className="lede">Claimed on {formatDate(link.claimedAt)}</p>}
          </>
        ) : (
          <>
            <p className="eyebrow">Your presents are here</p>
            <h1>Tap each present to open it</h1>
            <p className="lede">
              {opened.size} of {n} opened ·{' '}
              <button type="button" className="link-btn" onClick={openAll}>
                Open all
              </button>
            </p>
          </>
        )}
      </div>

      <ul className={`presents count-${Math.min(n, 4)}`}>
        {link.gifts.map((g, i) => {
          const isOpen = opened.has(g.id)
          return (
            <li key={g.id} style={{ animationDelay: fresh ? `${i * 120}ms` : '0ms' }}>
              <button
                type="button"
                ref={(el) => {
                  if (el) refs.current.set(g.id, el)
                }}
                className={`present ${isOpen ? 'open' : ''}`}
                onClick={() => open(g.id)}
                aria-label={isOpen ? g.name : `Open present ${i + 1}`}
                disabled={isOpen}
              >
                <span className="present-inner">
                  <span className={`present-front ${WRAPS[i % WRAPS.length]}`}>
                    <span className="ribbon-v" />
                    <span className="ribbon-h" />
                    <span className="present-bow" aria-hidden="true">
                      🎀
                    </span>
                    <span className="present-tap">Tap to open</span>
                  </span>
                  <span className="present-back">
                    <span className="gift-emoji" aria-hidden="true">
                      {g.emoji}
                    </span>
                    <span className="gift-name">{g.name}</span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {allOpen && (
        <div className="tag-card collect">
          <div className="tag-hole" aria-hidden="true" />
          <p className="tag-title">How to collect</p>
          <p>Keep this link or take a screenshot, then show it to Ani's Ventures to collect your gifts.</p>
          <p className="signoff">With love, Ani's Ventures ❤️</p>
        </div>
      )}
    </div>
  )
}
