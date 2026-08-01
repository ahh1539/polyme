import {
  computeCombatAttrs,
  defaultAvatarConfig,
} from '@/lib/avatar'
import {
  ENEMY_CATALOG,
  SCENARIOS,
  resolveScenarioEnemies,
  type EnemyCatalogEntry,
} from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'
import type { AvatarConfig, Fitness } from '@/lib/avatar/types'
import type { ArenaId } from '@/lib/arenas/types'
import type { CombatAttrs, EnemyWave } from '@/lib/sim/types'

const SAMPLE_COUNT = 200

type BenchmarkCase = {
  label: string
  fitness: Fitness
  playerCount: number
  enemies: EnemyWave[]
  arenaId: ArenaId
}

type BenchmarkResult = {
  label: string
  playerWins: number
  enemyWins: number
  draws: number
  playerWinRate: number
  estimatedPlayerOddsPercent: number
}

function enemy(kind: EnemyCatalogEntry['kind']): EnemyCatalogEntry {
  const found = ENEMY_CATALOG.find((candidate) => candidate.kind === kind)
  if (!found) throw new Error(`Missing enemy ${kind}`)
  return found
}

function wave(target: EnemyCatalogEntry, count: number): EnemyWave {
  return {
    kind: target.kind,
    name: target.label,
    count,
    attrs: target.attrs,
    hp: target.hp,
  }
}

function scenarioWaves(
  enemies: (typeof SCENARIOS)[number]['enemies'],
): EnemyWave[] {
  return resolveScenarioEnemies(enemies).map((target) => ({
    kind: target.kind,
    name: target.nameTemplate,
    count: target.count,
    attrs: target.attrs,
    hp: target.hp,
  }))
}

function runBenchmark(
  playerAttrs: CombatAttrs,
  playerCount: number,
  enemies: EnemyWave[],
  label: string,
  arenaId: ArenaId,
): BenchmarkResult {
  let playerWins = 0
  let enemyWins = 0
  let draws = 0
  let estimatedPlayerOdds = 0

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const result = runBattle({
      seed: `enemy-balance-benchmark-${label}-${i}`,
      playerAttrs,
      playerCount,
      enemies,
      arenaId,
    })

    if (result.winner === 'player') playerWins++
    else if (result.winner === 'enemy') enemyWins++
    else draws++
    estimatedPlayerOdds = result.odds ?? estimatedPlayerOdds
  }

  return {
    label,
    playerWins,
    enemyWins,
    draws,
    playerWinRate: Math.round((playerWins / SAMPLE_COUNT) * 1000) / 10,
    estimatedPlayerOddsPercent: Math.round(estimatedPlayerOdds * 1000) / 10,
  }
}

const defaultConfig = defaultAvatarConfig()
const cases: BenchmarkCase[] = [
  ...ENEMY_CATALOG.map((target) => ({
    label: `3 active humans vs 1 ${target.kind}`,
    fitness: 'active' as const,
    playerCount: 3,
    enemies: [wave(target, 1)],
    arenaId: 'plains' as const,
  })),
  ...ENEMY_CATALOG.map((target) => ({
    label: `1 active human vs 1 ${target.kind}`,
    fitness: 'active' as const,
    playerCount: 1,
    enemies: [wave(target, 1)],
    arenaId: 'plains' as const,
  })),
  ...SCENARIOS.map((scenario) => ({
    label: `scenario ${scenario.id} defaults`,
    fitness: 'casual' as const,
    playerCount: scenario.defaultPlayerCount,
    enemies: scenarioWaves(scenario.enemies),
    arenaId: scenario.defaultArena,
  })),
  {
    label: '3 casual humans vs 2 gorillas',
    fitness: 'casual',
    playerCount: 3,
    enemies: [wave(enemy('gorilla'), 2)],
    arenaId: 'plains',
  },
  {
    label: '3 active humans vs 2 gorillas',
    fitness: 'active',
    playerCount: 3,
    enemies: [wave(enemy('gorilla'), 2)],
    arenaId: 'plains',
  },
  {
    label: '3 beast humans vs 2 gorillas',
    fitness: 'beast',
    playerCount: 3,
    enemies: [wave(enemy('gorilla'), 2)],
    arenaId: 'plains',
  },
  {
    label: '6 active humans vs 2 gorillas',
    fitness: 'active',
    playerCount: 6,
    enemies: [wave(enemy('gorilla'), 2)],
    arenaId: 'plains',
  },
  {
    label: '20 casual humans vs 10 gorillas',
    fitness: 'casual',
    playerCount: 20,
    enemies: [wave(enemy('gorilla'), 10)],
    arenaId: 'plains',
  },
]

for (const matchup of cases) {
  const config: AvatarConfig = {
    ...defaultConfig,
    quick: { ...defaultConfig.quick, fitness: matchup.fitness },
  }
  const attrs = computeCombatAttrs(config)
  console.log(runBenchmark(
    attrs,
    matchup.playerCount,
    matchup.enemies,
    matchup.label,
    matchup.arenaId,
  ))
}
