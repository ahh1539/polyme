import { createHash } from 'node:crypto'
import { buildBattleOptions } from '@/lib/battle/options'
import { runBattle } from '@/lib/sim'
import type { BattleResult } from '@/lib/sim/types'
import type { SocialBattleSetup } from '@/lib/store/battle-store'
import {
  sanitizeSocialResultSummary,
  SocialValidationError,
  type CharacterSnapshot,
  type SocialChallengePayload,
  type SocialResultSummary,
} from './types'

export function createSocialBattleSetup(
  challengeId: string,
  payload: SocialChallengePayload,
  playerCharacter: CharacterSnapshot,
  playerCloneCount: number,
  acceptanceId = 'verification',
): SocialBattleSetup {
  return {
    challengeId,
    acceptanceId,
    mode: payload.mode,
    title: payload.title,
    description: payload.description,
    senderName: payload.senderCharacter.name,
    senderConfig: payload.senderCharacter.config,
    senderCloneCount: payload.senderCloneCount,
    playerSourceKey: playerCharacter.sourceKey,
    playerCloneCount,
  }
}

export function expectedSocialResult(
  challengeId: string,
  payload: SocialChallengePayload,
  playerCharacter: CharacterSnapshot,
  playerCloneCount: number,
): SocialResultSummary {
  const socialBattle = createSocialBattleSetup(
    challengeId,
    payload,
    playerCharacter,
    playerCloneCount,
  )
  const options = buildBattleOptions({
    scenarioId: payload.mode === 'duel' ? 'duel' : 'custom',
    arenaId: payload.arenaId,
    cloneCount: playerCloneCount,
    seed: payload.seed,
    avatar: playerCharacter.config,
    customEnemies: payload.customEnemies,
    socialBattle,
  })
  if (!options) {
    throw new SocialValidationError('This challenge can no longer be simulated.')
  }

  return summarizeBattleResult(runBattle(options))
}

export function summarizeBattleResult(result: BattleResult): SocialResultSummary {
  return {
    winner: result.winner,
    seed: result.seed,
    durationTicks: result.durationTicks,
    playerKos: result.playerKos ?? 0,
    ...(result.mvpUnitId ? { mvpUnitId: result.mvpUnitId } : {}),
    odds: result.odds,
  }
}

export function assertSocialResultMatchesExpected(
  input: unknown,
  expected: SocialResultSummary,
): SocialResultSummary {
  const actual = sanitizeSocialResultSummary(input)
  const matches =
    actual.winner === expected.winner &&
    actual.seed === expected.seed &&
    actual.durationTicks === expected.durationTicks &&
    actual.playerKos === expected.playerKos &&
    actual.mvpUnitId === expected.mvpUnitId &&
    actual.odds === expected.odds

  if (!matches) {
    throw new SocialValidationError(
      'That battle result could not be verified. Replay the challenge from its card.',
    )
  }
  return expected
}

export function socialAttemptKey(
  challengeId: string,
  acceptanceId: string,
): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        challengeId,
        acceptanceId,
      }),
    )
    .digest('hex')
}
