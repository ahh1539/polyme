'use client'

import type { AvatarConfig } from '@/lib/avatar/types'
import { cloneConfig } from '@/lib/characters/types'
import type { SocialChallengeDto } from '@/lib/social/types'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'
import { launchBattle } from './launch'

export type SocialAcceptance = {
  challenge: SocialChallengeDto
  acceptanceId: string
  playerCharacter: {
    sourceKey: string
    name: string
    config: AvatarConfig
  }
  playerCloneCount: number
}

/** Hydrate the existing battle route from an accepted account-backed challenge. */
export function launchAcceptedSocialBattle(input: SocialAcceptance):
  | { ok: true; seed: string; result: import('@/lib/sim/types').BattleResult | null }
  | { ok: false; error: string } {
  const { challenge, playerCharacter, playerCloneCount } = input
  const payload = challenge.payload
  const battle = useBattleStore.getState()
  const socialBattle = {
    challengeId: challenge.id,
    acceptanceId: input.acceptanceId,
    mode: payload.mode,
    title: payload.title,
    description: payload.description,
    senderName: payload.senderCharacter.name,
    senderConfig: cloneConfig(payload.senderCharacter.config),
    senderCloneCount: payload.senderCloneCount,
    playerSourceKey: playerCharacter.sourceKey,
    playerCloneCount,
  } as const

  useAvatarStore.getState().setConfig(cloneConfig(playerCharacter.config))
  battle.setScenarioId(payload.mode === 'duel' ? 'duel' : 'custom')
  battle.setArenaId(payload.arenaId)
  battle.setCloneCount(playerCloneCount)
  battle.setBattleMode('auto')
  battle.setSeed(payload.seed)
  battle.setCustomEnemies(payload.customEnemies)
  battle.setOpponentConfig(
    payload.mode === 'duel' ? cloneConfig(payload.senderCharacter.config) : null,
  )
  battle.setOpponentCloneCount(payload.senderCloneCount)
  battle.setSocialBattle(socialBattle)

  return launchBattle({ seed: payload.seed, socialBattle })
}
