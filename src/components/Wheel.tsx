import { useRef, useState, type PointerEvent } from 'react'
import { SEG, SEGMENTS } from '../lib/wheel.ts'

const COLORS = ['#b3203a', '#fff6e8', '#1d5a40', '#e9b949']
const BULBS = ['#fff3c4', '#ff6b7a', '#fff3c4', '#7be3a0']

/** Point on a circle, angle in degrees measured clockwise from 12 o'clock. */
function pt(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180
  return [+(r * Math.sin(rad)).toFixed(2), +(-r * Math.cos(rad)).toFixed(2)]
}

export interface WheelRelease {
  /** Where the wheel visually is when the finger lifts. */
  current: number
  /** Angular speed at release, degrees per ms (negative = anticlockwise). */
  velocity: number
  /** A quick touch without dragging. */
  tap: boolean
}

export function Wheel({
  rotation,
  duration,
  spinning,
  interactive,
  onRelease,
  onHubClick,
  onSpinEnd,
}: {
  rotation: number
  duration: number
  spinning: boolean
  interactive: boolean
  onRelease?: (r: WheelRelease) => void
  onHubClick?: () => void
  onSpinEnd?: () => void
}) {
  const discRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState(0)
  const [dragging, setDragging] = useState(false)
  const gesture = useRef({ last: 0, total: 0, moved: 0, t0: 0, samples: [] as { t: number; a: number }[] })

  function angleOf(e: PointerEvent<SVGSVGElement>) {
    const r = discRef.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    return (Math.atan2(dx, -dy) * 180) / Math.PI
  }

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    if (!interactive) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const now = performance.now()
    gesture.current = { last: angleOf(e), total: 0, moved: 0, t0: now, samples: [{ t: now, a: 0 }] }
    setDragging(true)
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    if (!dragging) return
    const g = gesture.current
    const a = angleOf(e)
    const d = ((a - g.last + 540) % 360) - 180 // shortest signed step
    g.last = a
    g.total += d
    g.moved += Math.abs(d)
    const now = performance.now()
    g.samples.push({ t: now, a: g.total })
    while (g.samples.length > 1 && now - g.samples[0].t > 120) g.samples.shift()
    setDrag(g.total)
  }

  function onPointerUp() {
    if (!dragging) return
    const g = gesture.current
    const now = performance.now()
    const first = g.samples[0]
    const velocity = (g.total - first.a) / Math.max(16, now - first.t)
    const tap = g.moved < 6 && now - g.t0 < 400
    setDragging(false)
    setDrag(0)
    onRelease?.({ current: rotation + g.total, velocity, tap })
  }

  const classes = ['wheel', spinning && 'is-spinning', interactive && 'is-interactive', dragging && 'is-dragging']
  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <div className="wheel-pointer" aria-hidden="true">
        <span className="wheel-bow">🎀</span>
        <svg viewBox="0 0 40 48">
          <defs>
            <linearGradient id="pin" x1="0" x2="1">
              <stop offset="0" stopColor="#fbe39a" />
              <stop offset="0.5" stopColor="#e2a93a" />
              <stop offset="1" stopColor="#b9801f" />
            </linearGradient>
          </defs>
          <path d="M20 46 L5 12 A15.5 15.5 0 1 1 35 12 Z" fill="url(#pin)" stroke="#5a1424" strokeWidth="2.5" />
          <circle cx="20" cy="16" r="5" fill="#b3203a" stroke="#5a1424" strokeWidth="1.5" />
        </svg>
      </div>

      <svg
        className="wheel-disc"
        viewBox="-112 -112 224 224"
        role="img"
        aria-label="Prize wheel"
        ref={discRef}
        style={{
          transform: `rotate(${rotation + drag}deg)`,
          transitionDuration: dragging ? '0ms' : `${duration}ms`,
        }}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget) onSpinEnd?.()
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <defs>
          <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbe7a6" />
            <stop offset="0.45" stopColor="#d79b2f" />
            <stop offset="0.7" stopColor="#f6d47c" />
            <stop offset="1" stopColor="#a8701a" />
          </linearGradient>
          <radialGradient id="shade">
            <stop offset="0.25" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="1" stopColor="#000" stopOpacity="0.22" />
          </radialGradient>
          <radialGradient id="hub" cx="0.35" cy="0.3">
            <stop offset="0" stopColor="#fff4c9" />
            <stop offset="0.6" stopColor="#e6ad3e" />
            <stop offset="1" stopColor="#a8701a" />
          </radialGradient>
        </defs>

        <circle r="110" fill="url(#rim)" />
        <circle r="98.5" fill="#4a0c21" />
        {SEGMENTS.map((emoji, i) => {
          const a0 = i * SEG
          const a1 = a0 + SEG
          const [x0, y0] = pt(96, a0)
          const [x1, y1] = pt(96, a1)
          return (
            <g key={i}>
              <path d={`M0 0 L${x0} ${y0} A96 96 0 0 1 ${x1} ${y1} Z`} fill={COLORS[i % COLORS.length]} />
              <text
                transform={`rotate(${a0 + SEG / 2}) translate(0 -68)`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="21"
              >
                {emoji}
              </text>
            </g>
          )
        })}
        {SEGMENTS.map((_, i) => {
          const [x, y] = pt(96, i * SEG)
          return <line key={i} x1="0" y1="0" x2={x} y2={y} stroke="#e9b949" strokeWidth="1.2" opacity="0.8" />
        })}
        <circle r="96" fill="url(#shade)" pointerEvents="none" />

        {Array.from({ length: 24 }, (_, i) => {
          const [x, y] = pt(104.3, i * 15)
          return (
            <circle
              key={i}
              className="wheel-bulb"
              cx={x}
              cy={y}
              r="3.4"
              fill={BULBS[i % BULBS.length]}
              style={{ animationDelay: `${(i % 4) * 0.15}s` }}
            />
          )
        })}

        <circle r="27" fill="#4a0c21" opacity="0.35" transform="translate(0 2)" />
        <circle r="25" fill="url(#hub)" stroke="#fbe39a" strokeWidth="2" />
        <text textAnchor="middle" dominantBaseline="central" fontSize="22">
          🎁
        </text>
      </svg>

      {interactive && (
        <button type="button" className="wheel-hub" onClick={onHubClick}>
          SPIN
        </button>
      )}
      {interactive && !dragging && (
        <span className="wheel-hint" aria-hidden="true">
          👆
        </span>
      )}
    </div>
  )
}
