import { describe, expect, it } from 'vitest'
import { createLiveBattle, runBattle } from '@/lib/sim'
import type {
  BattleEventType,
  BattleOptions,
  MoralePayload,
} from '@/lib/sim/types'
import { getScenario } from '@/lib/scenarios'
import { computeCombatAttrs, defaultAvatarConfig } from '@/lib/avatar'

/** Surfaces that must acknowledge each BattleEventType the engine can emit. */
const EVENT_CONSUMERS: Record<BattleEventType, string[]> = {
  spawn: ['BattleUnits.applyEvent'],
  move: ['BattleUnits.applyEvent'],
  attack: ['BattleUnits.juiceEvent'],
  hit: ['BattleUnits.juiceEvent'],
  ko: ['BattleUnits.juiceEvent'],
  chaos: ['BattleUnits.juiceEvent'],
  victory: ['BattleUnits.juiceEvent'],
  morale: ['BattleHUD banner via battle page'],
}

const BASE_OPTIONS = {
  seed: 'panic-flee-seed',
  playerAttrs: {
    power: 40,
    speed: 40,
    stamina: 40,
    grit: 30,
    chaos: 90,
    crit: 20,
  },
  playerCount: 6,
  enemies: [
    {
      kind: 'toddler',
      name: 'Toddler',
      count: 4,
      attrs: {
        power: 20,
        speed: 30,
        stamina: 30,
        grit: 20,
        chaos: 40,
        crit: 10,
      },
      hp: 60,
    },
  ],
  arenaId: 'plains' as const,
  maxTicks: 400,
} satisfies BattleOptions

describe('sim event behavior', () => {
  it('registers a consumer for every BattleEventType', () => {
    const types: BattleEventType[] = [
      'spawn',
      'move',
      'attack',
      'hit',
      'ko',
      'chaos',
      'victory',
      'morale',
    ]
    for (const type of types) {
      expect(EVENT_CONSUMERS[type]?.length).toBeGreaterThan(0)
    }
  })

  it('emits a move event when panic chaos fires', () => {
    // High chaos + many ticks → panic is likely; scan seeds until we see one.
    let found = false
    for (let i = 0; i < 80; i++) {
      const result = runBattle({
        ...BASE_OPTIONS,
        seed: `panic-scan-${i}`,
      })
      for (let j = 0; j < result.events.length; j++) {
        const ev = result.events[j]!
        if (ev.type !== 'chaos') continue
        const payload = ev.payload as { kind: string; unitId: string }
        if (payload.kind !== 'panic') continue
        const moved = result.events.some(
          (candidate, index) =>
            index > j - 3 &&
            index <= j + 1 &&
            candidate.type === 'move' &&
            (candidate.payload as { unitId: string }).unitId === payload.unitId,
        )
        if (moved) {
          found = true
          break
        }
      }
      if (found) break
    }
    expect(found).toBe(true)
  })

  it('surfaces goose morale on a low-grit avatar', () => {
    const goose = getScenario('goose')
    expect(goose).toBeDefined()
    const config = {
      ...defaultAvatarConfig(),
      quick: { ...defaultAvatarConfig().quick, fitness: 'casual' as const },
      advanced: { ...(defaultAvatarConfig().advanced ?? {}), fearOfAnimals: 90 },
    }
    const attrs = computeCombatAttrs(config)
    // Force wildlife fear path via options
    const result = runBattle({
      seed: 'goose-morale',
      playerAttrs: { ...attrs, grit: 35 },
      playerCount: goose!.defaultPlayerCount,
      enemies: goose!.enemies.map((e) => ({
        kind: e.kind,
        name: e.nameTemplate,
        count: e.count,
        attrs: e.attrs,
        hp: e.hp,
      })),
      arenaId: goose!.defaultArena,
      wildlifeFear: 0.9,
    })
    const morale = result.events.find((e) => e.type === 'morale')
    expect(morale).toBeDefined()
    const payload = morale!.payload as MoralePayload
    expect(payload.speedPenalty).toBeGreaterThan(0)
    expect(payload.damageTakenMult).toBeGreaterThan(1)

    // Live init also emits morale at tick 0
    const live = createLiveBattle({
      seed: 'goose-morale-live',
      playerAttrs: { ...attrs, grit: 35 },
      playerCount: goose!.defaultPlayerCount,
      enemies: goose!.enemies.map((e) => ({
        kind: e.kind,
        name: e.nameTemplate,
        count: e.count,
        attrs: e.attrs,
        hp: e.hp,
      })),
      arenaId: goose!.defaultArena,
      wildlifeFear: 0.9,
    })
    expect(live.getEventsSince(0).some((e) => e.type === 'morale')).toBe(true)
  })
})
