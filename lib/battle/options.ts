'use client'

import { computeCombatAttrs, resolveAdvanced } from '@/lib/avatar'
import type { AvatarConfig } from '@/lib/avatar/types'
import type { ArenaId } from '@/lib/arenas/types'
import {
  customEnemiesToScenario,
  getScenario,
  isCustomScenario,
  type CustomEnemyPick,
  type ScenarioDef,
} from '@/lib/scenarios'
import { estimateCombatOdds } from '@/lib/sim/balance'
import type { BattleOptions, CombatAttrs, EnemyWave } from '@/lib/sim/types'

function enemyName(template: string): string {
  return template.replace(/\s*#\{n\}\s*/g, '').trim() || 'Enemy'
}

/** Keep clone counts safe for both preset and custom scenarios. */
export function clampCloneCount(
  cloneCount: number,
  scenario: Pick<ScenarioDef, 'cloneCountMin' | 'cloneCountMax' | 'defaultPlayerCount'>,
): number {
  let normalized = scenario.defaultPlayerCount
  if (cloneCount === Number.POSITIVE_INFINITY) {
    normalized = scenario.cloneCountMax
  } else if (cloneCount === Number.NEGATIVE_INFINITY) {
    normalized = scenario.cloneCountMin
  } else if (Number.isFinite(cloneCount)) {
    normalized = Math.floor(cloneCount)
  }

  return Math.min(
    scenario.cloneCountMax,
    Math.max(scenario.cloneCountMin, normalized),
  )
}

/** Build BattleOptions from store + avatar for runBattle / createLiveBattle. */
export function buildBattleOptions(args: {
  scenarioId: string
  arenaId: ArenaId
  cloneCount: number
  seed: string | number
  avatar: AvatarConfig
  customEnemies?: CustomEnemyPick[]
}): BattleOptions | null {
  const scenario = getScenario(args.scenarioId)
  if (!scenario) return null

  const playerAttrs = computeCombatAttrs(args.avatar)

  let enemyDefs = scenario.enemies
  if (isCustomScenario(args.scenarioId)) {
    enemyDefs = customEnemiesToScenario(args.customEnemies ?? [])
    if (enemyDefs.length === 0) return null
  }

  const enemies: EnemyWave[] = enemyDefs.map((e) => ({
    kind: e.kind,
    name: enemyName(e.nameTemplate),
    count: e.count,
    attrs: e.attrs,
    hp: e.hp,
  }))

  const resolved = resolveAdvanced(args.avatar)
  const wildlifeFear = resolved.fearOfAnimals / 100
  const playerCount = clampCloneCount(args.cloneCount, scenario)

  return {
    seed: args.seed,
    playerAttrs,
    playerCount,
    enemies,
    arenaId: args.arenaId,
    wildlifeFear,
  }
}

/** HP-aware soft logistic odds shared with the simulator. */
export function estimateOdds(
  playerAttrs: CombatAttrs,
  playerCount: number,
  enemies: EnemyWave[],
): number {
  return estimateCombatOdds(playerAttrs, playerCount, enemies)
}
