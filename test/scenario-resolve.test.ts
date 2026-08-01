import { describe, expect, it } from 'vitest'
import { getEnemyCatalogEntry } from '@/lib/enemies'
import {
  ABSOLUTE_ENEMY_COUNT_CAP,
  resolveScenarioEnemy,
  resolveScenarioEnemies,
  tryResolveScenarioEnemies,
} from '@/lib/scenarios/resolve'

describe('resolveScenarioEnemy', () => {
  it('throws on unknown enemy kinds', () => {
    expect(() =>
      resolveScenarioEnemy({ kind: 'gorila', count: 1 }),
    ).toThrow(/Unknown enemy kind/)
  })

  it('throws on non-finite counts', () => {
    expect(() =>
      resolveScenarioEnemy({ kind: 'gorilla', count: Number.POSITIVE_INFINITY }),
    ).toThrow(/Invalid enemy count/)
    expect(() =>
      resolveScenarioEnemy({ kind: 'gorilla', count: Number.NaN }),
    ).toThrow(/Invalid enemy count/)
  })

  it('caps counts to the def countMax and absolute ceiling', () => {
    const gorilla = getEnemyCatalogEntry('gorilla')!
    const capped = resolveScenarioEnemy({
      kind: 'gorilla',
      count: gorilla.countMax + 500,
    })
    expect(capped.count).toBe(gorilla.countMax)
    expect(capped.count).toBeLessThanOrEqual(ABSOLUTE_ENEMY_COUNT_CAP)

    const toddler = getEnemyCatalogEntry('toddler')!
    const absolute = resolveScenarioEnemy({
      kind: 'toddler',
      count: ABSOLUTE_ENEMY_COUNT_CAP + 999,
    })
    expect(absolute.count).toBe(
      Math.min(ABSOLUTE_ENEMY_COUNT_CAP, toddler.countMax),
    )
  })

  it('skips zero-count waves but fails the whole list on a bad kind', () => {
    expect(
      resolveScenarioEnemies([
        { kind: 'gorilla', count: 0 },
        { kind: 'goose', count: 2 },
      ]),
    ).toEqual([
      expect.objectContaining({ kind: 'goose', count: 2 }),
    ])

    expect(() =>
      resolveScenarioEnemies([
        { kind: 'gorilla', count: 1 },
        { kind: 'not-real', count: 1 },
      ]),
    ).toThrow(/Unknown enemy kind/)

    expect(
      tryResolveScenarioEnemies([{ kind: 'not-real', count: 1 }]),
    ).toBeNull()
  })
})
