'use client'

import { computeCombatAttrs, resolveAdvanced } from '@/lib/avatar'
import type { AvatarConfig } from '@/lib/avatar/types'
import type { ArenaId } from '@/lib/arenas/types'
import {
  customEnemiesToScenario,
  getScenario,
  isCustomScenario,
  type CustomEnemyPick,
} from '@/lib/scenarios'
import type { BattleOptions, CombatAttrs, EnemyWave } from '@/lib/sim/types'

function enemyName(template: string): string {
  return template.replace(/\s*#\{n\}\s*/g, '').trim() || 'Enemy'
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

  return {
    seed: args.seed,
    playerAttrs,
    playerCount: args.cloneCount,
    enemies,
    arenaId: args.arenaId,
    wildlifeFear,
  }
}

/** Soft logistic win probability (~0.02–0.98), mirrors sim precomputeOdds. */
export function estimateOdds(
  playerAttrs: CombatAttrs,
  playerCount: number,
  enemies: EnemyWave[],
): number {
  const teamPower = (attrs: CombatAttrs) =>
    attrs.power * 1.4 +
    attrs.speed * 0.7 +
    attrs.stamina * 0.8 +
    attrs.grit * 0.9 +
    attrs.crit * 0.6 +
    attrs.chaos * 0.25

  const playerTotal = teamPower(playerAttrs) * Math.max(1, playerCount)
  let enemyTotal = 0
  for (const wave of enemies) {
    enemyTotal += teamPower(wave.attrs) * Math.max(0, wave.count)
  }
  if (playerTotal + enemyTotal <= 0) return 0.5
  const ratio = playerTotal / (playerTotal + enemyTotal)
  const centered = (ratio - 0.5) * 4
  const odds = 1 / (1 + Math.exp(-centered))
  return Math.max(0.02, Math.min(0.98, odds))
}
