import { describe, expect, it } from 'vitest'
import { estimateOdds } from '@/lib/battle/options'
import {
  computeCombatAttrs,
  defaultAvatarConfig,
  estimateMeLOFromCombatAttrs,
} from '@/lib/avatar'
import {
  ENEMY_CATALOG,
  ENEMY_DEFS,
  FALLBACK_ENEMY_VISUAL,
  getEnemyVisual,
} from '@/lib/enemies'
import {
  SCENARIOS,
  getScenario,
  customEnemiesToScenario,
  resolveScenarioEnemies,
} from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'
import type { ArenaId } from '@/lib/arenas/types'
import type { EnemyWave } from '@/lib/sim/types'

function entry(kind: string) {
  const found = ENEMY_CATALOG.find((candidate) => candidate.kind === kind)
  if (!found) throw new Error(`Missing enemy ${kind}`)
  return found
}

type BenchmarkCounts = {
  playerWins: number
  enemyWins: number
  draws: number
  sampleCount: number
  estimatedPlayerOdds: number
}

function battleCounts(
  playerAttrs: ReturnType<typeof computeCombatAttrs>,
  playerCount: number,
  enemies: EnemyWave[],
  arenaId: ArenaId,
  seedPrefix: string,
  sampleCount = 100,
): BenchmarkCounts {
  let playerWins = 0
  let enemyWins = 0
  let draws = 0
  let estimatedPlayerOdds = 0

  for (let i = 0; i < sampleCount; i++) {
    const result = runBattle({
      seed: `${seedPrefix}-${i}`,
      playerAttrs,
      playerCount,
      enemies,
      arenaId,
    })

    if (result.winner === 'player') playerWins++
    if (result.winner === 'enemy') enemyWins++
    if (result.winner === 'draw') draws++
    estimatedPlayerOdds = result.odds ?? estimatedPlayerOdds
  }

  return { playerWins, enemyWins, draws, sampleCount, estimatedPlayerOdds }
}

function winCounts(
  playerAttrs: ReturnType<typeof computeCombatAttrs>,
  playerCount: number,
  enemyKind: 'bear' | 'gorilla',
  enemyCount: number,
  sampleCount = 100,
): BenchmarkCounts {
  const enemy = entry(enemyKind)
  return battleCounts(
    playerAttrs,
    playerCount,
    [{
      kind: enemy.kind,
      name: enemy.label,
      count: enemyCount,
      attrs: enemy.attrs,
      hp: enemy.hp,
    }],
    'plains',
    `balance-test-${enemyKind}-${playerCount}`,
    sampleCount,
  )
}

describe('enemy catalog balance', () => {
  it('exposes the bear as a custom enemy and resolves preset gorillas from the registry', () => {
    const bear = entry('bear')
    const gorilla = entry('gorilla')
    const preset = resolveScenarioEnemies(getScenario('gorillas')?.enemies ?? [])[0]
    const bearWave = resolveScenarioEnemies(
      customEnemiesToScenario([{ kind: 'bear', count: 1 }]),
    )[0]

    expect(bearWave).toMatchObject({
      kind: 'bear',
      hp: bear.hp,
      attrs: bear.attrs,
    })
    expect(preset).toMatchObject({
      kind: 'gorilla',
      hp: gorilla.hp,
      attrs: gorilla.attrs,
    })
  })

  it('keeps every catalog enemy wired with visuals and registry integrity', () => {
    for (const def of ENEMY_DEFS) {
      expect(def.visual.staticParts.length).toBeGreaterThan(0)
      expect(def.visual.targetHeight).toBeGreaterThan(0)
      expect(getEnemyVisual(def.kind)).not.toBe(FALLBACK_ENEMY_VISUAL)
    }
    for (const scenario of SCENARIOS) {
      const resolved = resolveScenarioEnemies(scenario.enemies)
      expect(resolved.length).toBe(scenario.enemies.length)
      for (const enemy of resolved) {
        expect(ENEMY_CATALOG.some((e) => e.kind === enemy.kind)).toBe(true)
      }
    }
  })

  it('keeps animal ratings in the high but readable MeLO band', () => {
    const gorilla = entry('gorilla')
    const bear = entry('bear')

    expect(estimateMeLOFromCombatAttrs(gorilla.attrs)).toBe(1304)
    expect(estimateMeLOFromCombatAttrs(bear.attrs)).toBe(1358)
    expect(estimateMeLOFromCombatAttrs(bear.attrs)).toBeGreaterThan(
      estimateMeLOFromCombatAttrs(gorilla.attrs),
    )
  })

  it('does not let a top-end avatar casually farm animal matchups', () => {
    const beastConfig = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'beast' as const },
    }
    const attrs = computeCombatAttrs(beastConfig)
    const bearFight = winCounts(attrs, 2, 'bear', 1)
    const gorillaFight = winCounts(attrs, 10, 'gorilla', 10)

    expect(bearFight.enemyWins).toBeGreaterThanOrEqual(65)
    expect(gorillaFight.enemyWins).toBeGreaterThanOrEqual(65)
  })

  it('keeps HP-aware HUD odds aligned with the simulator', () => {
    const beastConfig = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'beast' as const },
    }
    const attrs = computeCombatAttrs(beastConfig)
    const bear = entry('bear')
    const enemies = [
      {
        kind: bear.kind,
        name: bear.label,
        count: 1,
        attrs: bear.attrs,
        hp: bear.hp,
      },
    ]
    const hudOdds = estimateOdds(attrs, 2, enemies)
    const result = runBattle({
      seed: 'balance-odds-alignment',
      playerAttrs: attrs,
      playerCount: 2,
      enemies,
      arenaId: 'plains',
    })

    expect(hudOdds).toBeLessThan(0.5)
    expect(result.odds).toBe(hudOdds)
  })

  it('keeps every preset scenario on its intended side of the matchup', () => {
    const attrs = computeCombatAttrs(defaultAvatarConfig())
    const expectedWinners: Record<string, 'player' | 'enemy'> = {
      gorillas: 'enemy',
      goose: 'player',
      'black-friday': 'player',
      nba: 'player',
      escalator: 'enemy',
      bouncer: 'player',
      'toddler-party': 'player',
    }

    for (const scenario of SCENARIOS) {
      const enemies = resolveScenarioEnemies(scenario.enemies).map((enemy) => ({
        kind: enemy.kind,
        name: enemy.nameTemplate,
        count: enemy.count,
        attrs: enemy.attrs,
        hp: enemy.hp,
      }))
      const benchmark = battleCounts(
        attrs,
        scenario.defaultPlayerCount,
        enemies,
        scenario.defaultArena,
        `scenario-balance-${scenario.id}`,
        200,
      )
      const expectedWinner = expectedWinners[scenario.id]

      expect(expectedWinner, `Missing expected winner for ${scenario.id}`).toBeDefined()
      expect(benchmark.draws, `${scenario.id} should not draw`).toBe(0)
      if (expectedWinner === 'player') {
        expect(benchmark.playerWins, `${scenario.id} player wins`).toBeGreaterThanOrEqual(190)
      } else {
        expect(benchmark.enemyWins, `${scenario.id} enemy wins`).toBeGreaterThanOrEqual(190)
      }
    }
  })

  it('keeps the real-life benchmark tilted decisively toward two gorillas', () => {
    const activeConfig = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'active' as const },
    }
    const attrs = computeCombatAttrs(activeConfig)
    const benchmark = winCounts(attrs, 3, 'gorilla', 2, 200)

    console.info('[balance benchmark] 3 active humans vs 2 gorillas', benchmark)

    expect(benchmark.playerWins).toBeLessThanOrEqual(1)
    expect(benchmark.enemyWins).toBeGreaterThanOrEqual(190)
    expect(benchmark.estimatedPlayerOdds).toBeLessThan(0.35)
  })

  it('keeps even a top-end three-person team outmatched', () => {
    const beastConfig = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'beast' as const },
    }
    const attrs = computeCombatAttrs(beastConfig)
    const benchmark = winCounts(attrs, 3, 'gorilla', 2, 200)

    console.info('[balance benchmark] 3 beast humans vs 2 gorillas', benchmark)

    expect(benchmark.playerWins).toBeLessThanOrEqual(15)
    expect(benchmark.enemyWins).toBeGreaterThanOrEqual(180)
  })

  it('preserves a meaningful numerical advantage for a larger human team', () => {
    const activeConfig = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'active' as const },
    }
    const attrs = computeCombatAttrs(activeConfig)
    const benchmark = winCounts(attrs, 6, 'gorilla', 2, 200)

    console.info('[balance benchmark] 6 active humans vs 2 gorillas', benchmark)

    expect(benchmark.playerWins).toBeGreaterThanOrEqual(180)
    expect(benchmark.enemyWins).toBeLessThanOrEqual(20)
  })

  it('predicts odds that cross 50% near the empirical clone-count crossover', () => {
    const activeConfig = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'active' as const },
    }
    const attrs = computeCombatAttrs(activeConfig)
    const gorilla = entry('gorilla')
    const enemies = [
      {
        kind: gorilla.kind,
        name: gorilla.label,
        count: 2,
        attrs: gorilla.attrs,
        hp: gorilla.hp,
      },
    ]

    const series: number[] = []
    for (let n = 1; n <= 20; n++) {
      series.push(estimateOdds(attrs, n, enemies))
    }

    for (let i = 1; i < series.length; i++) {
      expect(series[i]!).toBeGreaterThanOrEqual(series[i - 1]!)
    }

    // Empirical crossover for active humans vs 2 gorillas sits between 3 (~0%)
    // and 6 (~96%). Odds should cross 50% in that band.
    // Before recalibration: 3→27%, 6→41% (never crossed 50%).
    // After (count^1.25, steepness 9): 3→~16%, 6→~54%.
    expect(series[2]!).toBeLessThan(0.5) // 3 clones
    expect(series[5]!).toBeGreaterThan(0.5) // 6 clones
    const crossAt = series.findIndex((odds) => odds >= 0.5) + 1
    expect(crossAt).toBeGreaterThanOrEqual(4)
    expect(crossAt).toBeLessThanOrEqual(7)
  })
})
