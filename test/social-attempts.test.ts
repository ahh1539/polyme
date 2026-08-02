import { describe, expect, it } from 'vitest'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import {
  assertSocialResultMatchesExpected,
  expectedSocialResult,
  socialAttemptKey,
} from '@/lib/social/attempts'
import {
  sanitizeSocialChallengePayload,
  SocialValidationError,
  type CharacterSnapshot,
  type SocialChallengePayload,
} from '@/lib/social/types'

const player: CharacterSnapshot = {
  sourceKey: 'player-character',
  name: 'Player',
  config: defaultAvatarConfig(),
}

const payload: SocialChallengePayload = {
  mode: 'duel',
  title: 'A fair little fight',
  description: '',
  arenaId: 'plains',
  seed: 'verified-social-seed',
  senderCharacter: {
    sourceKey: 'sender-character',
    name: 'Sender',
    config: { ...defaultAvatarConfig(), quick: { ...defaultAvatarConfig().quick, name: 'Sender' } },
  },
  senderCloneCount: 4,
  customEnemies: [],
}

describe('social attempt verification', () => {
  it('accepts the exact deterministic summary and rejects forged fields', () => {
    const expected = expectedSocialResult('00000000-0000-4000-8000-000000000001', payload, player, 3)

    expect(assertSocialResultMatchesExpected(expected, expected)).toEqual(expected)
    expect(() =>
      assertSocialResultMatchesExpected(
        { ...expected, winner: expected.winner === 'player' ? 'enemy' : 'player' },
        expected,
      ),
    ).toThrow(SocialValidationError)
    expect(() =>
      assertSocialResultMatchesExpected(
        { ...expected, durationTicks: expected.durationTicks + 1 },
        expected,
      ),
    ).toThrow(/could not be verified/i)
  })

  it('derives a stable idempotency key from one acceptance', () => {
    const challengeId = '00000000-0000-4000-8000-000000000001'
    const acceptanceId = '00000000-0000-4000-8000-000000000011'
    const first = socialAttemptKey(challengeId, acceptanceId)
    const replay = socialAttemptKey(challengeId, acceptanceId)
    const differentAcceptance = socialAttemptKey(
      challengeId,
      '00000000-0000-4000-8000-000000000012',
    )

    expect(first).toHaveLength(64)
    expect(replay).toBe(first)
    expect(differentAcceptance).not.toBe(first)
  })

  it('caps duel snapshots at the duel simulator limit', () => {
    expect(() =>
      sanitizeSocialChallengePayload({
        ...payload,
        senderCloneCount: 41,
      }),
    ).toThrow(/between 1 and 40/i)
  })
})
