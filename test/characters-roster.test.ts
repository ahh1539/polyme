import { describe, expect, it } from 'vitest'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import {
  isCharacterId,
  parseCharacterSyncPayload,
} from '@/lib/characters/server'
import { CharacterConflictError } from '@/lib/characters/types'

describe('character roster helpers', () => {
  it('accepts uuid character ids and rejects junk', () => {
    expect(isCharacterId('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
    expect(isCharacterId('not-a-uuid')).toBe(false)
    expect(isCharacterId('')).toBe(false)
  })

  it('rejects duplicate source keys in a sync payload', () => {
    const config = defaultAvatarConfig()
    const payload = {
      characters: [
        {
          sourceKey: 'slot-a',
          name: 'Alpha',
          config: { ...config, quick: { ...config.quick, name: 'Alpha' } },
        },
        {
          sourceKey: 'slot-a',
          name: 'Beta',
          config: { ...config, quick: { ...config.quick, name: 'Beta' } },
        },
      ],
    }

    expect(parseCharacterSyncPayload(payload)).toBeNull()
  })

  it('accepts a valid sync payload and preserves order', () => {
    const config = defaultAvatarConfig()
    const payload = {
      characters: [
        {
          sourceKey: 'slot-a',
          name: 'Alpha',
          config: { ...config, quick: { ...config.quick, name: 'Alpha' } },
        },
        {
          sourceKey: 'slot-b',
          name: 'Beta',
          config: { ...config, quick: { ...config.quick, name: 'Beta' } },
        },
      ],
    }

    const parsed = parseCharacterSyncPayload(payload)
    expect(parsed).toHaveLength(2)
    expect(parsed?.[0]?.sourceKey).toBe('slot-a')
    expect(parsed?.[1]?.sourceKey).toBe('slot-b')
  })

  it('exposes a conflict error with a stable message', () => {
    const error = new CharacterConflictError()
    expect(error.name).toBe('CharacterConflictError')
    expect(error.message).toMatch(/already exists/i)
  })
})
