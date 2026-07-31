import type { ArenaId } from './types'

/** Circular solid — units must stay outside radius (+ unit radius). */
export type CircleObstacle = {
  kind: 'circle'
  x: number
  z: number
  r: number
  /** Visual hint for arena meshes. */
  visual?: 'rock' | 'pond' | 'tree' | 'planter' | 'kiosk' | 'hay' | 'playground' | 'fountain'
}

/** Axis-aligned box solid (XZ). */
export type AabbObstacle = {
  kind: 'aabb'
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  visual?: 'crate' | 'bench' | 'barrier' | 'picnic' | 'dumpster' | 'fountain'
}

export type ArenaObstacle = CircleObstacle | AabbObstacle

/** Body radius used when resolving solids (matches wall pad feel). */
export const UNIT_BODY_RADIUS = 0.3

/**
 * Playable-pad obstacles per arena. Kept inside ~±16 so spawn wings stay clear.
 * Visuals must render from this same list.
 * Baseline sizes are shrunk ~40% from the original giants so corridors stay navigable.
 */
export const ARENA_OBSTACLES: Record<ArenaId, ArenaObstacle[]> = {
  plains: [
    // Open grassland — scenic blockers off-center, ≥~3u corridors, spawn wings free
    { kind: 'circle', x: -6.5, z: 6.5, r: 1.15, visual: 'rock' },
    { kind: 'circle', x: 6.5, z: -7, r: 1.2, visual: 'hay' },
    { kind: 'circle', x: 5, z: 9, r: 0.95, visual: 'rock' },
    { kind: 'circle', x: -4, z: -9.5, r: 1.05, visual: 'rock' },
    { kind: 'aabb', minX: -9.2, maxX: -7.2, minZ: -5.5, maxZ: -3.5, visual: 'crate' },
    { kind: 'aabb', minX: 6.5, maxX: 8.7, minZ: 3, maxZ: 4.6, visual: 'barrier' },
  ],
  park: [
    { kind: 'circle', x: 12, z: -10, r: 1.85, visual: 'pond' },
    { kind: 'circle', x: 7, z: 5, r: 1.35, visual: 'playground' },
    { kind: 'circle', x: -12, z: -9, r: 0.9, visual: 'tree' },
    { kind: 'circle', x: 11, z: 11, r: 0.95, visual: 'tree' },
    { kind: 'circle', x: -9, z: 11, r: 0.85, visual: 'tree' },
    { kind: 'circle', x: 3, z: -13, r: 0.9, visual: 'tree' },
    { kind: 'aabb', minX: -6.2, maxX: -4.2, minZ: -10.2, maxZ: -8.2, visual: 'picnic' },
    { kind: 'aabb', minX: -8.5, maxX: -6.5, minZ: 7.4, maxZ: 8.5, visual: 'bench' },
  ],
  city: [
    // Street furniture off z≈0 E–W fight lane + crosswalk; spawn wings clear.
    { kind: 'circle', x: -6.5, z: 8.5, r: 1.05, visual: 'planter' },
    { kind: 'circle', x: 8, z: -7.5, r: 0.95, visual: 'planter' },
    { kind: 'circle', x: -9, z: -7, r: 1.15, visual: 'kiosk' },
    { kind: 'circle', x: 5, z: -11.5, r: 1.2, visual: 'fountain' },
    { kind: 'aabb', minX: 8.8, maxX: 10.8, minZ: 10, maxZ: 12, visual: 'dumpster' },
    { kind: 'aabb', minX: -10.8, maxX: -8.8, minZ: 9.5, maxZ: 11.2, visual: 'barrier' },
    { kind: 'aabb', minX: 5.5, maxX: 7.5, minZ: 11.2, maxZ: 12.6, visual: 'crate' },
  ],
}

export function getArenaObstacles(id: ArenaId): ArenaObstacle[] {
  return ARENA_OBSTACLES[id] ?? ARENA_OBSTACLES.plains
}

function pushOutCircle(
  x: number,
  z: number,
  ox: number,
  oz: number,
  r: number,
): { x: number; z: number } {
  const dx = x - ox
  const dz = z - oz
  const d = Math.hypot(dx, dz)
  if (d >= r) return { x, z }
  if (d < 1e-6) {
    // Dead center — nudge along +X
    return { x: ox + r, z: oz }
  }
  const s = r / d
  return { x: ox + dx * s, z: oz + dz * s }
}

/**
 * Minkowski push of a point with body radius against an AABB.
 * Rounded corners (closest-point) avoid the oversized square corners of a
 * plain expanded-box push, which is what pinched units in gaps.
 */
function pushOutAabb(
  x: number,
  z: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  bodyRadius: number,
): { x: number; z: number } {
  const cx = Math.max(minX, Math.min(maxX, x))
  const cz = Math.max(minZ, Math.min(maxZ, z))
  const dx = x - cx
  const dz = z - cz
  const d2 = dx * dx + dz * dz

  // Deep inside the box — push to nearest face + body radius
  if (d2 < 1e-12) {
    const left = x - minX
    const right = maxX - x
    const bottom = z - minZ
    const top = maxZ - z
    const m = Math.min(left, right, bottom, top)
    if (m === left) return { x: minX - bodyRadius, z }
    if (m === right) return { x: maxX + bodyRadius, z }
    if (m === bottom) return { x, z: minZ - bodyRadius }
    return { x, z: maxZ + bodyRadius }
  }

  const d = Math.sqrt(d2)
  if (d >= bodyRadius) return { x, z }
  const s = bodyRadius / d
  return { x: cx + dx * s, z: cz + dz * s }
}

/** Push a point out of all solids (expanded by unit radius). */
export function resolveAgainstObstacles(
  x: number,
  z: number,
  obstacles: readonly ArenaObstacle[],
  bodyRadius: number = UNIT_BODY_RADIUS,
): { x: number; z: number } {
  let px = x
  let pz = z
  // Several passes so push-into-neighbor overlaps settle (corners / pinch gaps)
  for (let pass = 0; pass < 4; pass++) {
    for (const o of obstacles) {
      if (o.kind === 'circle') {
        const out = pushOutCircle(px, pz, o.x, o.z, o.r + bodyRadius)
        px = out.x
        pz = out.z
      } else {
        const out = pushOutAabb(px, pz, o.minX, o.maxX, o.minZ, o.maxZ, bodyRadius)
        px = out.x
        pz = out.z
      }
    }
  }
  return { x: px, z: pz }
}

export function pointInObstacle(
  x: number,
  z: number,
  obstacles: readonly ArenaObstacle[],
  bodyRadius: number = UNIT_BODY_RADIUS,
): boolean {
  for (const o of obstacles) {
    if (o.kind === 'circle') {
      if (Math.hypot(x - o.x, z - o.z) < o.r + bodyRadius) return true
    } else {
      // Match Minkowski AABB+circle used by resolve (rounded corners)
      const cx = Math.max(o.minX, Math.min(o.maxX, x))
      const cz = Math.max(o.minZ, Math.min(o.maxZ, z))
      const dx = x - cx
      const dz = z - cz
      if (dx * dx + dz * dz < bodyRadius * bodyRadius) return true
    }
  }
  return false
}

/**
 * Move from → toward with wall clamp + solid resolve.
 * If the direct step is blocked, try axis slides then lateral detours so
 * units path around obstacles instead of stuck-mashing into them.
 */
export function displaceWithObstacles(
  fromX: number,
  fromZ: number,
  dirX: number,
  dirZ: number,
  step: number,
  arenaHalf: number,
  obstacles: readonly ArenaObstacle[],
  wallPad: number = 0.4,
): { x: number; z: number } {
  const len = Math.hypot(dirX, dirZ)
  if (len < 1e-6 || step <= 0) {
    return clampAndResolve(fromX, fromZ, arenaHalf, wallPad, obstacles)
  }
  const nx = dirX / len
  const nz = dirZ / len

  const tryStep = (dx: number, dz: number) => {
    const rawX = fromX + dx
    const rawZ = fromZ + dz
    return clampAndResolve(rawX, rawZ, arenaHalf, wallPad, obstacles)
  }

  let best = tryStep(nx * step, nz * step)
  let bestMoved = Math.hypot(best.x - fromX, best.z - fromZ)
  // Direct step good enough — take it
  if (bestMoved >= step * 0.4) return best

  const consider = (cand: { x: number; z: number }) => {
    const moved = Math.hypot(cand.x - fromX, cand.z - fromZ)
    if (moved > bestMoved) {
      best = cand
      bestMoved = moved
    }
  }

  // Axis slides (wall-slide along solid faces)
  consider(tryStep(nx * step, 0))
  consider(tryStep(0, nz * step))
  if (bestMoved >= step * 0.2) return best

  // Lateral detours — several angles + a slightly larger radius so units
  // peel off corners / pinch gaps instead of oscillating in place.
  const px = -nz
  const pz = nx
  const angles = [
    Math.PI * 0.25, // 45°
    Math.PI * 0.35, // ~63°
    Math.PI * 0.5, // 90°
    Math.PI * 0.65, // ~117°
    Math.PI * 0.75, // 135°
  ]
  const detourScale = 1.05
  for (const ang of angles) {
    const c = Math.cos(ang)
    const s = Math.sin(ang)
    // Forward-biased lateral: mix desired heading with ±perpendicular
    const fx = nx * c + px * s
    const fz = nz * c + pz * s
    const bx = nx * c - px * s
    const bz = nz * c - pz * s
    const mag = step * detourScale
    consider(tryStep(fx * mag, fz * mag))
    consider(tryStep(bx * mag, bz * mag))
  }

  // Prefer any progress over staying put (even a tiny slide)
  if (bestMoved > 1e-4) return best
  return best
}

function clampAndResolve(
  x: number,
  z: number,
  arenaHalf: number,
  wallPad: number,
  obstacles: readonly ArenaObstacle[],
): { x: number; z: number } {
  const lo = -arenaHalf + wallPad
  const hi = arenaHalf - wallPad
  const clampedX = Math.max(lo, Math.min(hi, x))
  const clampedZ = Math.max(lo, Math.min(hi, z))
  const resolved = resolveAgainstObstacles(clampedX, clampedZ, obstacles)
  return {
    x: Math.max(lo, Math.min(hi, resolved.x)),
    z: Math.max(lo, Math.min(hi, resolved.z)),
  }
}
