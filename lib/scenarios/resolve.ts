import { getEnemyDef } from '@/lib/enemies'
import type { ResolvedScenarioEnemy, ScenarioEnemy } from './types'

/** Hard ceiling even if a def's countMax is raised aggressively. */
export const ABSOLUTE_ENEMY_COUNT_CAP = 200

function clampEnemyCount(kind: string, count: number, countMax: number): number {
  if (!Number.isFinite(count)) {
    throw new Error(`Invalid enemy count for "${kind}": ${String(count)}`)
  }
  return Math.min(
    ABSOLUTE_ENEMY_COUNT_CAP,
    countMax,
    Math.max(0, Math.floor(count)),
  )
}

/** Fill attrs / hp / nameTemplate from the enemy registry. Throws on bad input. */
export function resolveScenarioEnemy(
  ref: ScenarioEnemy,
): ResolvedScenarioEnemy {
  const def = getEnemyDef(ref.kind)
  if (!def) {
    throw new Error(`Unknown enemy kind: ${JSON.stringify(ref.kind)}`)
  }
  return {
    kind: def.kind,
    nameTemplate: ref.nameTemplate ?? def.nameTemplate,
    count: clampEnemyCount(def.kind, ref.count, def.countMax),
    attrs: ref.attrs ?? def.attrs,
    hp: ref.hp ?? def.hp,
  }
}

export function resolveScenarioEnemies(
  refs: ScenarioEnemy[],
): ResolvedScenarioEnemy[] {
  const out: ResolvedScenarioEnemy[] = []
  for (const ref of refs) {
    const resolved = resolveScenarioEnemy(ref)
    if (resolved.count > 0) out.push(resolved)
  }
  return out
}

/** Resolve without throwing — returns null if any kind/count is invalid. */
export function tryResolveScenarioEnemies(
  refs: ScenarioEnemy[],
): ResolvedScenarioEnemy[] | null {
  try {
    return resolveScenarioEnemies(refs)
  } catch {
    return null
  }
}
