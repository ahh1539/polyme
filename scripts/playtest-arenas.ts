/**
 * Headless playtest: verify arena obstacles leave navigable corridors and
 * units can cross the pad without getting permanently stuck.
 *
 * Run: npx tsx scripts/playtest-arenas.ts
 */
import {
  ARENA_OBSTACLES,
  UNIT_BODY_RADIUS,
  displaceWithObstacles,
  getArenaObstacles,
  pointInObstacle,
  resolveAgainstObstacles,
} from '../lib/sim/arena-obstacles'
import type { ArenaId } from '../lib/sim/types'

const HALF = 20
const WALL_PAD = 0.4
const ARENA_IDS: ArenaId[] = ['plains', 'park', 'city']

function assert(cond: boolean, msg: string, failures: string[]) {
  if (!cond) failures.push(msg)
}

function sampleGrid(step = 1): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = []
  for (let x = -18; x <= 18; x += step) {
    for (let z = -18; z <= 18; z += step) {
      pts.push({ x, z })
    }
  }
  return pts
}

function tryCross(
  id: ArenaId,
  from: { x: number; z: number },
  to: { x: number; z: number },
  maxSteps = 400,
): { ok: boolean; steps: number; stuck: boolean } {
  const obstacles = getArenaObstacles(id)
  let x = from.x
  let z = from.z
  let stuckFrames = 0
  for (let i = 0; i < maxSteps; i++) {
    const dx = to.x - x
    const dz = to.z - z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.6) return { ok: true, steps: i, stuck: false }
    const before = { x, z }
    const next = displaceWithObstacles(x, z, dx, dz, 0.35, HALF, obstacles, WALL_PAD)
    x = next.x
    z = next.z
    const moved = Math.hypot(x - before.x, z - before.z)
    if (moved < 0.02) stuckFrames++
    else stuckFrames = 0
    if (stuckFrames > 25) return { ok: false, steps: i, stuck: true }
  }
  return { ok: false, steps: maxSteps, stuck: stuckFrames > 10 }
}

function playtestArena(id: ArenaId): string[] {
  const failures: string[] = []
  const obstacles = ARENA_OBSTACLES[id]

  assert(obstacles.length >= 3, `${id}: expected ≥3 obstacles, got ${obstacles.length}`, failures)
  assert(obstacles.length <= 10, `${id}: too many obstacles (${obstacles.length}) — clutter risk`, failures)

  for (const o of obstacles) {
    if (o.kind === 'circle') {
      assert(o.r <= 2.2, `${id}: circle at (${o.x},${o.z}) r=${o.r} too large (max 2.2)`, failures)
      assert(o.r >= 0.6, `${id}: circle at (${o.x},${o.z}) r=${o.r} too tiny`, failures)
      assert(Math.abs(o.x) <= 16 && Math.abs(o.z) <= 16, `${id}: circle (${o.x},${o.z}) near edge`, failures)
      // Effective solid with body
      const effective = o.r + UNIT_BODY_RADIUS
      assert(effective <= 2.6, `${id}: effective radius ${effective.toFixed(2)} traps corridors`, failures)
    } else {
      const w = o.maxX - o.minX
      const d = o.maxZ - o.minZ
      assert(w <= 3.2 && d <= 3.2, `${id}: aabb ${w.toFixed(1)}x${d.toFixed(1)} too large`, failures)
      assert(w >= 0.8 && d >= 0.6, `${id}: aabb degenerate`, failures)
      const cx = (o.minX + o.maxX) / 2
      const cz = (o.minZ + o.maxZ) / 2
      assert(Math.abs(cx) <= 16 && Math.abs(cz) <= 16, `${id}: aabb center near edge`, failures)
    }
  }

  // Spawn wings should be mostly clear
  for (const side of [-11, 11]) {
    for (let z = -8; z <= 8; z += 2) {
      const hit = pointInObstacle(side, z, obstacles)
      assert(!hit, `${id}: spawn wing blocked at (${side},${z})`, failures)
    }
  }

  // Free space ratio on grid
  const grid = sampleGrid(1)
  const blocked = grid.filter((p) => pointInObstacle(p.x, p.z, obstacles)).length
  const ratio = blocked / grid.length
  assert(ratio <= 0.18, `${id}: blocked grid ratio ${(ratio * 100).toFixed(1)}% > 18%`, failures)
  assert(ratio >= 0.02, `${id}: blocked grid ratio ${(ratio * 100).toFixed(1)}% too empty — not enough obstacles?`, failures)

  // Resolve shouldn't yank points across the map
  for (const p of [
    { x: 0, z: 0 },
    { x: 5, z: -5 },
    { x: -8, z: 3 },
  ]) {
    const out = resolveAgainstObstacles(p.x, p.z, obstacles)
    assert(
      Math.hypot(out.x - p.x, out.z - p.z) < 6,
      `${id}: resolve yanked (${p.x},${p.z}) → (${out.x.toFixed(1)},${out.z.toFixed(1)})`,
      failures,
    )
    assert(!pointInObstacle(out.x, out.z, obstacles), `${id}: resolve left point inside solid`, failures)
  }

  // Cross-pad navigability
  const routes: Array<[ { x: number; z: number }, { x: number; z: number } ]> = [
    [{ x: -12, z: 0 }, { x: 12, z: 0 }],
    [{ x: -12, z: -8 }, { x: 12, z: 8 }],
    [{ x: -12, z: 8 }, { x: 12, z: -8 }],
    [{ x: 0, z: -12 }, { x: 0, z: 12 }],
  ]
  for (const [from, to] of routes) {
    const result = tryCross(id, from, to)
    assert(
      result.ok,
      `${id}: failed cross (${from.x},${from.z})→(${to.x},${to.z}) stuck=${result.stuck} steps=${result.steps}`,
      failures,
    )
  }

  return failures
}

function main() {
  const all: string[] = []
  for (const id of ARENA_IDS) {
    const fails = playtestArena(id)
    if (fails.length === 0) {
      console.log(`✓ ${id} — obstacles OK, corridors navigable`)
    } else {
      console.log(`✗ ${id} — ${fails.length} issue(s)`)
      for (const f of fails) console.log(`  - ${f}`)
      all.push(...fails)
    }
  }
  if (all.length) {
    console.error(`\n${all.length} playtest failure(s)`)
    process.exit(1)
  }
  console.log('\nAll arenas passed playtest checks.')
}

main()
