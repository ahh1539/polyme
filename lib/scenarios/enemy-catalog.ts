import {
  ENEMY_CATALOG,
  getEnemyCatalogEntry,
  type EnemyCatalogEntry,
  type EnemyKindId,
} from '@/lib/enemies'
import type { ScenarioEnemy } from './types'

export const CUSTOM_SCENARIO_ID = 'custom' as const
export const DUEL_SCENARIO_ID = 'duel' as const

export type { EnemyCatalogEntry, EnemyKindId }
export { ENEMY_CATALOG, getEnemyCatalogEntry }

export type CustomEnemyPick = {
  kind: EnemyKindId
  count: number
}

export const DEFAULT_CUSTOM_ENEMIES: CustomEnemyPick[] = [
  { kind: 'gorilla', count: 5 },
]

/** Expand store picks into ScenarioEnemy waves for the sim. */
export function customEnemiesToScenario(
  picks: CustomEnemyPick[],
): ScenarioEnemy[] {
  const waves: ScenarioEnemy[] = []
  for (const pick of picks) {
    if (pick.count < 1) continue
    const entry = getEnemyCatalogEntry(pick.kind)
    if (!entry) continue
    waves.push({
      kind: entry.kind,
      count: Math.min(entry.countMax, Math.max(1, Math.floor(pick.count))),
    })
  }
  return waves
}

export function totalCustomEnemyCount(picks: CustomEnemyPick[]): number {
  return picks.reduce((sum, p) => sum + Math.max(0, p.count), 0)
}
