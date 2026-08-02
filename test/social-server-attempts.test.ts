import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import { getDb } from '@/lib/db'
import {
  socialChallengeAcceptances,
  socialChallengeAttempts,
  socialChallenges,
  socialProfiles,
} from '@/lib/db/schema'
import { expectedSocialResult } from '@/lib/social/attempts'
import { recordChallengeAttempt } from '@/lib/social/server'
import { sanitizeSocialChallengePayload } from '@/lib/social/types'

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(),
}))

const challengeId = '00000000-0000-4000-8000-000000000002'
const user = {
  id: 'recipient-user',
  name: 'Recipient',
  email: 'recipient@example.com',
} as const
const payload = sanitizeSocialChallengePayload({
  mode: 'duel',
  title: 'Server checked duel',
  description: '',
  arenaId: 'plains',
  seed: 'server-checked-seed',
  senderCloneCount: 4,
  customEnemies: [],
  senderCharacter: {
    sourceKey: 'sender-character',
    name: 'Sender',
    config: defaultAvatarConfig(),
  },
})
const playerCharacter = {
  sourceKey: 'recipient-character',
  name: 'Recipient',
  config: {
    ...defaultAvatarConfig(),
    quick: { ...defaultAvatarConfig().quick, name: 'Recipient' },
  },
}
const replayCharacter = {
  sourceKey: 'replay-character',
  name: 'Replay Player',
  config: {
    ...defaultAvatarConfig(),
    quick: { ...defaultAvatarConfig().quick, name: 'Replay Player' },
  },
}
const firstAcceptance = {
  id: '00000000-0000-4000-8000-000000000011',
  challengeId,
  playerId: user.id,
  playerCharacter,
  playerCloneCount: 3,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
}
const secondAcceptance = {
  id: '00000000-0000-4000-8000-000000000012',
  challengeId,
  playerId: user.id,
  playerCharacter: replayCharacter,
  playerCloneCount: 4,
  createdAt: new Date('2026-01-01T00:02:00.000Z'),
}

const challengeRow = {
  id: challengeId,
  mode: 'duel',
  senderId: 'sender-user',
  recipientId: user.id,
  status: 'accepted',
  payload,
  acceptedPlayerCharacter: playerCharacter,
  acceptedPlayerCloneCount: 3,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}
const profileRow = {
  userId: user.id,
  handle: 'recipient',
  friendCode: 'ABC123',
  displayName: 'Recipient',
  image: null,
  createdAt: challengeRow.createdAt,
  updatedAt: challengeRow.updatedAt,
}

let attempts: Array<Record<string, unknown>> = []
let activeAcceptanceId = firstAcceptance.id

function installFakeDb() {
  const fakeDb = {
    select: () => ({
      from: (table: unknown) => ({
        where: () => ({
          limit: async () => {
            if (table === socialChallenges) return [challengeRow]
            if (table === socialProfiles) return [profileRow]
            if (table === socialChallengeAcceptances) {
              const acceptance = [firstAcceptance, secondAcceptance].find(
                (candidate) => candidate.id === activeAcceptanceId,
              )
              return acceptance ? [acceptance] : []
            }
            if (table === socialChallengeAttempts) {
              return attempts
                .filter((attempt) => attempt.acceptanceId === activeAcceptanceId)
                .slice(0, 1)
            }
            return []
          },
        }),
      }),
    }),
    insert: () => ({
      values: (value: Record<string, unknown>) => ({
        returning: async () => {
          const row = {
            ...value,
            id: `attempt-${attempts.length + 1}`,
            createdAt: new Date('2026-01-01T00:01:00.000Z'),
          }
          attempts.push(row)
          return [row]
        },
      }),
    }),
  } as unknown as ReturnType<typeof getDb>
  vi.mocked(getDb).mockReturnValue(fakeDb)
}

describe('social attempt authorization and idempotency', () => {
  beforeEach(() => {
    attempts = []
    activeAcceptanceId = firstAcceptance.id
    challengeRow.status = 'accepted'
    challengeRow.acceptedPlayerCharacter = secondAcceptance.playerCharacter
    challengeRow.acceptedPlayerCloneCount = secondAcceptance.playerCloneCount
    installFakeDb()
  })

  it('requires an accepted challenge before recording', async () => {
    challengeRow.status = 'pending'

    await expect(
      recordChallengeAttempt(user, challengeId, {
        acceptanceId: firstAcceptance.id,
        characterSourceKey: playerCharacter.sourceKey,
        cloneCount: 3,
        result: {},
      }),
    ).rejects.toThrow(/accept this challenge/i)
    expect(attempts).toHaveLength(0)
  })

  it('stores the accepted snapshot and returns the same row for duplicate submits', async () => {
    const result = expectedSocialResult(
      challengeId,
      payload,
      playerCharacter,
      firstAcceptance.playerCloneCount,
    )
    const input = {
      acceptanceId: firstAcceptance.id,
      characterSourceKey: playerCharacter.sourceKey,
      cloneCount: firstAcceptance.playerCloneCount,
      result,
    }

    const first = await recordChallengeAttempt(user, challengeId, input)
    const second = await recordChallengeAttempt(user, challengeId, input)

    expect(attempts).toHaveLength(1)
    expect(first.id).toBe(second.id)
    expect(first.playerCharacter).toEqual(playerCharacter)
    expect(first.playerCloneCount).toBe(3)
  })

  it('rejects a result that does not match the accepted deterministic battle', async () => {
    const result = expectedSocialResult(
      challengeId,
      payload,
      playerCharacter,
      firstAcceptance.playerCloneCount,
    )

    await expect(
      recordChallengeAttempt(user, challengeId, {
        acceptanceId: firstAcceptance.id,
        characterSourceKey: playerCharacter.sourceKey,
        cloneCount: 3,
        result: { ...result, durationTicks: result.durationTicks + 1 },
      }),
    ).rejects.toThrow(/could not be verified/i)
    expect(attempts).toHaveLength(0)
  })

  it('keeps two replay acceptances bound to their own snapshots', async () => {
    const laterResult = expectedSocialResult(
      challengeId,
      payload,
      secondAcceptance.playerCharacter,
      secondAcceptance.playerCloneCount,
    )
    activeAcceptanceId = secondAcceptance.id
    await recordChallengeAttempt(user, challengeId, {
      acceptanceId: secondAcceptance.id,
      characterSourceKey: secondAcceptance.playerCharacter.sourceKey,
      cloneCount: secondAcceptance.playerCloneCount,
      result: laterResult,
    })

    const earlierResult = expectedSocialResult(
      challengeId,
      payload,
      firstAcceptance.playerCharacter,
      firstAcceptance.playerCloneCount,
    )
    activeAcceptanceId = firstAcceptance.id
    const earlier = await recordChallengeAttempt(user, challengeId, {
      acceptanceId: firstAcceptance.id,
      characterSourceKey: firstAcceptance.playerCharacter.sourceKey,
      cloneCount: firstAcceptance.playerCloneCount,
      result: earlierResult,
    })

    expect(attempts).toHaveLength(2)
    expect(attempts.map((attempt) => attempt.acceptanceId)).toEqual([
      secondAcceptance.id,
      firstAcceptance.id,
    ])
    expect(earlier.playerCharacter).toEqual(firstAcceptance.playerCharacter)
    expect(earlier.playerCloneCount).toBe(firstAcceptance.playerCloneCount)
  })
})
