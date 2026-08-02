import type { ArenaId } from '@/lib/arenas/types'
import type { CombatAttrs } from '@/lib/sim/types'

/**
 * Scenario enemy reference. Stats resolve from the enemy registry unless
 * explicitly overridden (attrs / hp / nameTemplate).
 */
export type ScenarioEnemy = {
  kind: string
  count: number
  /** Display override; `{n}` is replaced when spawning. Defaults to catalog. */
  nameTemplate?: string
  attrs?: CombatAttrs
  hp?: number
}

/** Fully resolved enemy wave ready for battle options / UI. */
export type ResolvedScenarioEnemy = {
  kind: string
  nameTemplate: string
  count: number
  attrs: CombatAttrs
  hp: number
}

export type ScenarioDef = {
  id: string
  title: string
  blurb: string
  defaultArena: ArenaId
  defaultPlayerCount: number
  cloneCountMin: number
  cloneCountMax: number
  enemies: ScenarioEnemy[]
  tips?: string[]
  /** Optional UI badge, e.g. "Best in Park". */
  bestArenaBadge?: string
}
