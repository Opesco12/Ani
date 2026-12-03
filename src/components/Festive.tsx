import { useEffect, useRef, type ReactNode } from 'react'

/** Gentle snowfall on a canvas behind the content. Static when reduced motion is on. */
export function Snow({ density = 90 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    let raf = 0

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const count = Math.max(40, Math.round(density * Math.min(1.4, w / 600)))
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.4,
      speed: 0.25 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.55,
    }))

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#fff'
      for (const f of flakes) {
        if (!reduce) {
          f.y += f.speed * (0.5 + f.r / 2)
          f.x += Math.sin(t / 1600 + f.phase) * 0.35
          if (f.y > h + 5) {
            f.y = -5
            f.x = Math.random() * w
          }
        }
        ctx.globalAlpha = f.alpha
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [density])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}

const SWAGS = 4
const SAG = 16
const BULB_COLORS = ['#ff4d5e', '#ffd166', '#5ee08a', '#6cc6ff', '#ff9de2']

/** A string of fairy lights hanging in swags across the top. */
export function Lights() {
  const bulbs: { left: number; top: number; color: string; delay: number }[] = []
  let i = 0
  for (let s = 0; s < SWAGS; s++) {
    for (const t of [0.2, 0.5, 0.8]) {
      bulbs.push({
        left: ((s + t) / SWAGS) * 100,
        top: 4 + SAG * 4 * t * (1 - t),
        color: BULB_COLORS[i % BULB_COLORS.length],
        delay: (i * 0.37) % 2,
      })
      i++
    }
  }
  const step = 100 / SWAGS
  const wire = Array.from({ length: SWAGS }, (_, s) => `Q${s * step + step / 2} ${4 + SAG * 2} ${(s + 1) * step} 4`).join(' ')

  return (
    <div className="lights" aria-hidden="true">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none">
        <path d={`M0 4 ${wire}`} fill="none" stroke="#1b2a1f" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      {bulbs.map((b, k) => (
        <span
          key={k}
          className="bulb"
          style={{ left: `${b.left}%`, top: b.top, ['--c' as string]: b.color, animationDelay: `${b.delay}s` }}
        />
      ))}
    </div>
  )
}

/** Snowy hills with a few pine trees along the bottom of the screen. */
export function Hills() {
  // [left %, bottom px, height px]
  const trees = [
    [4, 34, 62],
    [10, 30, 44],
    [85, 38, 70],
    [92, 32, 50],
    [97, 28, 36],
  ]
  return (
    <div className="hills" aria-hidden="true">
      {/* The hill shapes stretch with the screen; the trees keep their proportions. */}
      <svg className="hills-back" viewBox="0 0 400 120" preserveAspectRatio="none">
        <path d="M0 60 C60 30 120 40 190 58 S320 32 400 50 V120 H0Z" fill="#f3e6dc" opacity="0.16" />
      </svg>
      {trees.map(([left, bottom, h], i) => (
        <svg key={i} className="tree" viewBox="-20 -42 40 56" style={{ left: `${left}%`, bottom, height: h }}>
          <path d="M0 -38 L14 -12 H7 L18 6 H-18 L-7 -12 H-14Z" fill="#14402c" />
          <rect x="-2.5" y="6" width="5" height="6" fill="#3a2418" />
          <circle cx="0" cy="-39" r="2.6" fill="#ffd166" />
        </svg>
      ))}
      <svg className="hills-front" viewBox="0 0 400 60" preserveAspectRatio="none">
        <path d="M0 26 C80 6 150 14 220 26 S350 10 400 20 V60 H0Z" fill="#fff8ef" />
      </svg>
    </div>
  )
}

/** Shared festive page frame for customer-facing pages. */
export function FestiveShell({ children }: { children: ReactNode }) {
  return (
    <div className="festive">
      <Snow />
      <Lights />
      <Hills />
      <header className="festive-brand">
        <span className="greeting">✦ Season's Greetings ✦</span>
        <span className="brand-mark">Ani's Ventures</span>
      </header>
      <main className="festive-main">{children}</main>
    </div>
  )
}
