import { describe, expect, it } from 'vitest'
import { getArena } from '@/lib/arenas'
import { getEnemyCatalogEntry, getScenario } from '@/lib/scenarios'
import { sanitizePersistedBattlePrefs } from '@/lib/store/battle-store'

describe('scenario / catalog / arena lookup maps', () => {
  it('does not treat Object.prototype keys as real entries', () => {
    for (const key of [
      'constructor',
      'toString',
      'valueOf',
      'hasOwnProperty',
      '__proto__',
    ]) {
      expect(getScenario(key)).toBeUndefined()
      expect(getEnemyCatalogEntry(key)).toBeUndefined()
    }
  })

  it('recovers poisoned battle prefs to safe defaults', () => {
    const current = {
      scenarioId: 'gorillas',
      arenaId: 'plains' as const,
      cloneCount: 20,
      battleMode: 'auto' as const,
      customEnemies: [{ kind: 'gorilla' as const, count: 5 }],
      opponentConfig: null,
      opponentCloneCount: 10,
    }

    expect(
      sanitizePersistedBattlePrefs(
        { scenarioId: 'constructor', arenaId: 'plains', cloneCount: null },
        current,
      ),
    ).toEqual(current)
  })

  it('falls back for unknown arenas without prototype hits', () => {
    expect(getArena('plains').id).toBe('plains')
    // @ts-expect-error intentional unknown id
    expect(getArena('constructor').id).toBe('plains')
  })
})
