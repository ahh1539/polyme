import type { ArenaId } from '@/lib/arenas/types'
import type { CombatAttrs } from '@/lib/sim/types'

export type ScenarioEnemy = {
  kind: string
  /** Display template; `{n}` is replaced with 1-based index when spawning. */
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
