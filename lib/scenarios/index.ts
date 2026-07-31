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

const BY_ID: Record<string, ScenarioDef> = Object.create(null)
for (const scenario of SCENARIOS) {
  BY_ID[scenario.id] = scenario
}
BY_ID[CUSTOM_SCENARIO.id] = CUSTOM_SCENARIO

export function getScenario(id: string): ScenarioDef | undefined {
  return Object.hasOwn(BY_ID, id) ? BY_ID[id] : undefined
}

export function isCustomScenario(id: string): boolean {
  return id === CUSTOM_SCENARIO.id
}
