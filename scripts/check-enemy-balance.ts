import {
  computeCombatAttrs,
  defaultAvatarConfig,
  estimateMeLOFromCombatAttrs,
} from '@/lib/avatar'
import { ENEMY_CATALOG, type EnemyCatalogEntry } from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'
import type { AvatarConfig, Fitness } from '@/lib/avatar/types'
import type { CombatAttrs } from '@/lib/sim/types'

const bear = ENEMY_CATALOG.find((entry) => entry.kind === 'bear')!
const gorilla = ENEMY_CATALOG.find((entry) => entry.kind === 'gorilla')!

function matchup(
  playerAttrs: CombatAttrs,
  playerCount: number,
  enemy: EnemyCatalogEntry,
  enemyCount: number,
) {
  let playerWins = 0
  let enemyWins = 0
  let draws = 0
  let averagePlayerSurvivors = 0

  for (let i = 0; i < 100; i++) {
    const result = runBattle({
      seed: `balance-${enemy.kind}-${playerCount}-${i}`,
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
    else if (result.winner === 'enemy') enemyWins++
    else draws++
    averagePlayerSurvivors += result.units.filter(
      (unit) => unit.team === 'player' && unit.alive,
    ).length
  }

  return {
    playerWins,
    enemyWins,
    draws,
    averagePlayerSurvivors: Math.round((averagePlayerSurvivors / 100) * 10) / 10,
  }
}

const defaultConfig = defaultAvatarConfig()
const fitnesses: Fitness[] = ['casual', 'active', 'beast']

console.log('Enemy unit ratings')
for (const enemy of [gorilla, bear]) {
  console.log({
    kind: enemy.kind,
    hp: enemy.hp,
    attrs: enemy.attrs,
    meLO: estimateMeLOFromCombatAttrs(enemy.attrs),
  })
}

for (const fitness of fitnesses) {
  const config: AvatarConfig = {
    ...defaultConfig,
    quick: { ...defaultConfig.quick, fitness },
  }
  const attrs = computeCombatAttrs(config)
  console.log(`\n${fitness} avatar`, {
    attrs,
    meLO: estimateMeLOFromCombatAttrs(attrs),
    twoVsBear: matchup(attrs, 2, bear, 1),
    tenVsTenGorillas: matchup(attrs, 10, gorilla, 10),
  })
}
