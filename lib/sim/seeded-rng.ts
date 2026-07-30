/**
 * Mulberry32 seeded PRNG — deterministic across runs for the same seed.
 */

export type SeededRng = {
  /** Next uint32 in [0, 2^32) */
  next(): number
  /** Next float in [0, 1) */
  nextFloat(): number
  /** Inclusive int in [min, max] */
  nextInt(min: number, max: number): number
  /** Pick one element (throws if empty) */
  pick<T>(items: readonly T[]): T
  /** True with probability p (clamped to [0, 1]) */
  chance(p: number): boolean
  /** Current internal state (for debugging) */
  state(): number
}

function hashSeed(seed: string | number): number {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return seed >>> 0
  }
  const s = String(seed)
  let h = 2166136261 >>> 0
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function createSeededRng(seed: string | number): SeededRng {
  let a = hashSeed(seed) || 1

  function next(): number {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0)
  }

  function nextFloat(): number {
    return next() / 4294967296
  }

  function nextInt(min: number, max: number): number {
    if (max < min) {
      const tmp = min
      min = max
      max = tmp
    }
    const span = max - min + 1
    return min + Math.floor(nextFloat() * span)
  }

  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('SeededRng.pick: empty array')
    }
    return items[Math.floor(nextFloat() * items.length)]!
  }

  function chance(p: number): boolean {
    if (p <= 0) return false
    if (p >= 1) return true
    return nextFloat() < p
  }

  return {
    next,
    nextFloat,
    nextInt,
    pick,
    chance,
    state: () => a >>> 0,
  }
}
