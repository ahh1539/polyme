import { CUSTOM_SCENARIO, SCENARIOS } from './pack'
import type { ScenarioDef } from './types'

export type { ScenarioDef, ScenarioEnemy } from './types'
export { CUSTOM_SCENARIO, FEATURED_SCENARIO_IDS, SCENARIOS } from './pack'
export {
  CUSTOM_SCENARIO_ID,
  ENEMY_CATALOG,
  DEFAULT_CUSTOM_ENEMIES,
  customEnemiesToScenario,
  getEnemyCatalogEntry,
  totalCustomEnemyCount,
  type CustomEnemyPick,
  type EnemyCatalogEntry,
  type EnemyKindId,
} from './enemy-catalog'

/** Preset scenarios only (no custom). */
export function listScenarios(): ScenarioDef[] {
  return SCENARIOS
}

const BY_ID: Record<string, ScenarioDef> = Object.fromEntries(
  SCENARIOS.map((s) => [s.id, s]),
)
BY_ID[CUSTOM_SCENARIO.id] = CUSTOM_SCENARIO

export function getScenario(id: string): ScenarioDef | undefined {
  return BY_ID[id]
}

export function isCustomScenario(id: string): boolean {
  return id === CUSTOM_SCENARIO.id
}
