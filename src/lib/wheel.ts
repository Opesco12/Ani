// Index 0 and 6 must stay 🎁: the wheel always stops on one of them.
export const SEGMENTS = ['🎁', '🎄', '🍫', '💵', '🌹', '👜', '🎁', '⭐', '🥤', '🎀', '❤️', '🔔']
export const SEG = 360 / SEGMENTS.length

const mod = (n: number, m: number) => ((n % m) + m) % m

/**
 * Rotation to animate to: several full turns in the given direction
 * (1 = clockwise, -1 = anticlockwise), stopping on a 🎁 segment.
 */
export function spinTarget(current: number, direction: 1 | -1 = 1, turns = 6) {
  const landing = Math.random() < 0.5 ? 0 : 6
  const centre = landing * SEG + SEG / 2
  const jitter = (Math.random() - 0.5) * SEG * 0.6
  const stop = mod(-centre + jitter, 360) // wheel angle that puts the 🎁 under the pointer
  return direction === 1
    ? current + 360 * turns + mod(stop - current, 360)
    : current - 360 * turns - mod(current - stop, 360)
}
