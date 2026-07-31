import { describe, expect, it } from 'vitest'
import { estimateOdds } from '@/lib/battle/options'
import {
  computeCombatAttrs,
  defaultAvatarConfig,
  estimateMeLOFromCombatAttrs,
} from '@/lib/avatar'
import {
  ENEMY_CATALOG,
  getScenario,
  customEnemiesToScenario,
} from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'

function entry(kind: string) {
  const found = ENEMY_CATALOG.find((candidate) => candidate.kind === kind)
  if (!found) throw new Error(`Missing enemy ${kind}`)
  return found
}

function winCounts(
  playerAttrs: ReturnType<typeof computeCombatAttrs>,
  playerCount: number,
  enemyKind: 'bear' | 'gorilla',
  enemyCount: number,
) {
  const enemy = entry(enemyKind)
  let playerWins = 0
  let enemyWins = 0

  for (let i = 0; i < 100; i++) {
    const result = runBattle({
      seed: `balance-test-${enemyKind}-${playerCount}-${i}`,
      playerAttrs,
      playerCount,
      enemies: [
        {
          kind: enemy.kind,
          name: enemy.label,
          count: enemyCount,
          attrs: enemy.attrs,
          hp: enemy.hp,
        },
      ],
      arenaId: 'plains',
    })

    if (result.winner === 'player') playerWins++
    if (result.winner === 'enemy') enemyWins++
  }

  return { playerWins, enemyWins }
}

describe('enemy catalog balance', () => {
  it('exposes the bear as a custom enemy and keeps preset gorillas in sync', () => {
    const bear = entry('bear')
    const gorilla = entry('gorilla')
    const preset = getScenario('gorillas')?.enemies[0]
    const bearWave = customEnemiesToScenario([{ kind: 'bear', count: 1 }])[0]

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
})
