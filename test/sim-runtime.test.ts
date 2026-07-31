import { describe, expect, it } from 'vitest'
import { createLiveEventBuffer } from '@/components/battle/BattleUnits'
import { createLiveBattle, runBattle } from '@/lib/sim'
import type { BattleOptions } from '@/lib/sim/types'

const OPTIONS = {
  seed: 'runtime-regression-seed',
  playerAttrs: {
    power: 61,
    speed: 58,
    stamina: 64,
    grit: 53,
    chaos: 37,
    crit: 29,
  },
  playerCount: 12,
  enemies: [
    {
      kind: 'athlete',
      name: 'Athlete',
      count: 8,
      attrs: {
        power: 55,
        speed: 72,
        stamina: 58,
        grit: 45,
        chaos: 30,
        crit: 35,
      },
      hp: 135,
    },
    {
      kind: 'goose',
      name: 'Goose',
      count: 3,
      attrs: {
        power: 48,
        speed: 72,
        stamina: 92,
        grit: 96,
        chaos: 99,
        crit: 38,
      },
      hp: 220,
    },
  ],
  arenaId: 'city',
  maxTicks: 500,
} satisfies BattleOptions

describe('battle runtime regressions', () => {
  it('produces identical results and events for identical options', () => {
    const first = runBattle(OPTIONS)
    const second = runBattle(OPTIONS)

    expect(first.events.length).toBeGreaterThan(OPTIONS.playerCount)
    expect(second).toEqual(first)
  })

  it('keeps incremental live event reads complete and auto-equivalent', () => {
    const expected = runBattle(OPTIONS)
    const live = createLiveBattle(OPTIONS)
    const liveUnits = live.state.units
    const firstUnit = liveUnits[0]
    const observed = [...live.getEventsSince(0)]
    let cursor = observed.length

    while (!live.isDone()) {
      live.tick()
      // Deliberately read in uneven batches, as the page/R3F loops do.
      if (live.state.tick % 7 === 0 || live.isDone()) {
        const fresh = live.getEventsSince(cursor)
        observed.push(...fresh)
        cursor += fresh.length
      }
    }

    const result = live.getResult()
    expect(result).not.toBeNull()
    expect(live.state.units).toBe(liveUnits)
    expect(live.state.units[0]).toBe(firstUnit)
    expect(observed).toEqual(result?.events)
    expect(result).toEqual(expected)
  })

  it('drains visual event batches by swapping the queue without losing writes', () => {
    const live = createLiveBattle(OPTIONS)
    const buffer = createLiveEventBuffer()
    buffer.events.push(...live.getEventsSince(0))
    const queuedArray = buffer.events

    const firstBatch = buffer.drain()
    expect(firstBatch).toBe(queuedArray)
    expect(firstBatch.filter((event) => event.type === 'spawn')).toHaveLength(
      OPTIONS.playerCount + 11,
    )
    expect(buffer.events).toEqual([])

    live.tick()
    buffer.events.push(...live.getEventsSince(firstBatch.length))
    const secondBatch = buffer.drain()
    expect(secondBatch.length).toBeGreaterThan(0)
    expect(buffer.events).toEqual([])
  })
})
