import { describe, expect, it } from 'vitest'
import { isSocialUuid } from '@/lib/social/server'

describe('social UUID validation', () => {
  it('accepts the production challenge UUID with hexadecimal variant digits', () => {
    expect(isSocialUuid('9d03edf6-3afc-4ac5-a6d4-99802f9bc351')).toBe(true)
  })

  it('rejects malformed, unsupported-version, and unsupported-variant IDs', () => {
    const invalidIds = [
      '9d03edf6-3afc-4ac5-a6d4-99802f9bc35',
      '9d03edf6-3afc-6ac5-a6d4-99802f9bc351',
      '9d03edf6-3afc-4ac5-76d4-99802f9bc351',
      'not-a-challenge-id',
    ]

    for (const id of invalidIds) {
      expect(isSocialUuid(id), id).toBe(false)
    }
  })
})
