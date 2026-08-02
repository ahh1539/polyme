import { describe, expect, it } from 'vitest'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import {
  sanitizeSocialChallengePayload,
  sanitizeSocialHandle,
  sanitizeSocialResultSummary,
} from '@/lib/social/types'

const config = defaultAvatarConfig()

describe('social validation', () => {
  it('normalizes safe handles and rejects unsafe ones', () => {
    expect(sanitizeSocialHandle('  Block_Buddy ')).toBe('block_buddy')
    expect(sanitizeSocialHandle('ab')).toBeNull()
    expect(sanitizeSocialHandle('friend name')).toBeNull()
    expect(sanitizeSocialHandle('x'.repeat(21))).toBeNull()
  })

  it('accepts a duel snapshot with no scenario enemies', () => {
    const payload = sanitizeSocialChallengePayload({
      mode: 'duel',
      title: 'The tiny rematch',
      description: 'Do your worst.',
      arenaId: 'park',
      seed: 'friend-seed',
      senderCloneCount: 12,
      customEnemies: [],
      senderCharacter: {
        sourceKey: 'char-1',
        name: 'Moss Boss',
        config,
      },
    })

    expect(payload).toMatchObject({
      mode: 'duel',
      arenaId: 'park',
      senderCloneCount: 12,
    })
    expect(payload.senderCharacter.config.quick.name).toBe('Moss Boss')
  })

  it('requires enemies for Squad Runs and rejects unknown kinds', () => {
    expect(() =>
      sanitizeSocialChallengePayload({
        mode: 'squad',
        title: 'Empty arena',
        description: '',
        arenaId: 'plains',
        seed: 'seed',
        senderCloneCount: 5,
        customEnemies: [],
        senderCharacter: { sourceKey: 'char', name: 'You', config },
      }),
    ).toThrow(/at least one enemy/i)

    expect(() =>
      sanitizeSocialChallengePayload({
        mode: 'squad',
        title: 'Bad arena',
        description: '',
        arenaId: 'plains',
        seed: 'seed',
        senderCloneCount: 5,
        customEnemies: [{ kind: 'moon-monster', count: 1 }],
        senderCharacter: { sourceKey: 'char', name: 'You', config },
      }),
    ).toThrow(/unknown enemy/i)
  })

  it('keeps result summaries bounded', () => {
    expect(
      sanitizeSocialResultSummary({
        winner: 'player',
        seed: 'friend-seed',
        durationTicks: 128,
        playerKos: 3,
        odds: 0.72,
      }),
    ).toEqual({
      winner: 'player',
      seed: 'friend-seed',
      durationTicks: 128,
      playerKos: 3,
      odds: 0.72,
    })
  })
})
