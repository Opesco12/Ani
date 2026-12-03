import confetti from 'canvas-confetti'

const colors = ['#b3203a', '#e9b949', '#fbe39a', '#1d5a40', '#ffffff', '#ff6b7a']
const base = { colors, disableForReducedMotion: true, zIndex: 1000 }

/** Big festive burst plus side cannons, with stars mixed in. */
export function celebrate() {
  confetti({ ...base, particleCount: 140, spread: 100, startVelocity: 45, origin: { y: 0.55 } })
  confetti({ ...base, particleCount: 40, spread: 120, startVelocity: 35, shapes: ['star'], scalar: 1.3, origin: { y: 0.5 } })

  const end = Date.now() + 2200
  const frame = () => {
    confetti({ ...base, particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } })
    confetti({ ...base, particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } })
    if (Date.now() < end) requestAnimationFrame(frame)
  }
  frame()
}

/** Small pop centred on an element, for opening one present. */
export function popAt(el: Element) {
  const r = el.getBoundingClientRect()
  confetti({
    ...base,
    particleCount: 45,
    spread: 80,
    startVelocity: 22,
    scalar: 0.8,
    shapes: ['star', 'circle'],
    origin: { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight },
  })
}
