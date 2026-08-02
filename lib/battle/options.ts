import { computeCombatAttrs, resolveAdvanced } from '@/lib/avatar'
import type { AvatarConfig } from '@/lib/avatar/types'
import type { ArenaId } from '@/lib/arenas/types'
import {
  customEnemiesToScenario,
  getScenario,
  isCustomScenario,
  isDuelScenario,
  tryResolveScenarioEnemies,
  type CustomEnemyPick,
  type ScenarioDef,
} from '@/lib/scenarios'
import { estimateCombatOdds } from '@/lib/sim/balance'
import type {
  BattleOptions,
  CombatAttrs,
  EnemyWave,
  PlayerWave,
} from '@/lib/sim/types'
import type { SocialBattleSetup } from '@/lib/store/battle-store'

function enemyName(template: string): string {
  return template.replace(/\s*#\{n\}\s*/g, '').trim() || 'Enemy'
}

function characterLabel(config: AvatarConfig, fallback: string): string {
  const name = config.quick.name?.trim()
  return name || fallback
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
  opponentConfig?: AvatarConfig | null
  opponentCloneCount?: number
  socialBattle?: SocialBattleSetup | null
}): BattleOptions | null {
  const scenario = getScenario(args.scenarioId)
  if (!scenario) return null

  const ownAttrs = computeCombatAttrs(args.avatar)
  const playerName = characterLabel(args.avatar, 'Clone')
  const ownCount = clampCloneCount(args.cloneCount, scenario)
  let playerAttrs = ownAttrs
  let playerCount = ownCount
  let playerWaves: PlayerWave[] | undefined

  if (args.socialBattle?.mode === 'squad') {
    const companionCount = clampCloneCount(
      args.socialBattle.senderCloneCount,
      scenario,
    )
    const companionAttrs = computeCombatAttrs(args.socialBattle.senderConfig)
    playerWaves = [
      {
        id: 'self',
        name: playerName,
        count: ownCount,
        attrs: ownAttrs,
      },
      {
        id: 'friend',
        name: args.socialBattle.senderName || 'Friend',
        count: companionCount,
        attrs: companionAttrs,
      },
    ]
    const total = ownCount + companionCount
    playerCount = total
    playerAttrs = {
      power: (ownAttrs.power * ownCount + companionAttrs.power * companionCount) / total,
      speed: (ownAttrs.speed * ownCount + companionAttrs.speed * companionCount) / total,
      stamina:
        (ownAttrs.stamina * ownCount + companionAttrs.stamina * companionCount) /
        total,
      grit: (ownAttrs.grit * ownCount + companionAttrs.grit * companionCount) / total,
      chaos: (ownAttrs.chaos * ownCount + companionAttrs.chaos * companionCount) / total,
      crit: (ownAttrs.crit * ownCount + companionAttrs.crit * companionCount) / total,
    }
  }

  let enemies: EnemyWave[]

  if (isDuelScenario(args.scenarioId)) {
    const opponent = args.socialBattle?.mode === 'duel'
      ? args.socialBattle.senderConfig
      : args.opponentConfig
    if (!opponent) return null
    const opponentCount = clampCloneCount(
      args.socialBattle?.mode === 'duel'
        ? args.socialBattle.senderCloneCount
        : args.opponentCloneCount ?? scenario.defaultPlayerCount,
      scenario,
    )
    enemies = [
      {
        kind: 'clone',
        name: characterLabel(opponent, 'Rival'),
        count: opponentCount,
        attrs: computeCombatAttrs(opponent),
      },
    ]
  } else {
    let enemyDefs = scenario.enemies
    if (isCustomScenario(args.scenarioId)) {
      enemyDefs = customEnemiesToScenario(args.customEnemies ?? [])
      if (enemyDefs.length === 0) return null
    }

    const resolved = tryResolveScenarioEnemies(enemyDefs)
    if (!resolved || resolved.length === 0) return null

    enemies = resolved.map((e) => ({
      kind: e.kind,
      name: enemyName(e.nameTemplate),
      count: e.count,
      attrs: e.attrs,
      hp: e.hp,
    }))
  }

  const resolved = resolveAdvanced(args.avatar)
  const wildlifeFear = resolved.fearOfAnimals / 100

  return {
    seed: args.seed,
    playerAttrs,
    playerCount,
    playerName,
    enemies,
    arenaId: args.arenaId,
    wildlifeFear,
    playerWaves,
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
