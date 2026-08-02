'use client'

import { buildBattleOptions } from '@/lib/battle/options'
import { runBattle } from '@/lib/sim'
import type { BattleResult } from '@/lib/sim/types'
import { CUSTOM_SCENARIO_ID, DUEL_SCENARIO_ID } from '@/lib/scenarios'
import { useAvatarStore } from '@/lib/store/avatar-store'
import {
  useBattleStore,
  type BattleMode,
  type SocialBattleSetup,
} from '@/lib/store/battle-store'

function freshSeed() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export type LaunchBattleArgs = {
  /** Keep existing seed when set (deterministic replay / challenge link). */
  reuseSeed?: boolean
  /** Override seed explicitly. */
  seed?: string
  /** Explicit social context for this launch; omitted launches are ordinary. */
  socialBattle?: SocialBattleSetup | null
}

export function canReplayBattle(mode: BattleMode): boolean {
  return mode === 'auto'
}

/**
 * Shared auto/hybrid battle start used by setup, fresh rematches, deterministic
 * replays, and challenge links. Auto runs the sim and stores lastResult; hybrid
 * clears lastResult for live play.
 */
export function launchBattle(args: LaunchBattleArgs = {}): {
  ok: true
  seed: string
  result: BattleResult | null
} | { ok: false; error: string } {
  const battle = useBattleStore.getState()
  const avatar = useAvatarStore.getState().config
  const socialBattle = args.socialBattle ?? null

  // Social context is intentionally opt-in at the launch boundary. This keeps
  // a result-page rematch/replay explicit while making ordinary setup launches
  // safe even if an older route left stale state behind.
  battle.setSocialBattle(socialBattle)

  const seed =
    args.seed ??
    (args.reuseSeed && battle.seed ? battle.seed : freshSeed())

  let options
  try {
    options = buildBattleOptions({
      scenarioId: battle.scenarioId,
      arenaId: battle.arenaId,
      cloneCount: battle.cloneCount,
      seed,
      avatar,
      customEnemies: battle.customEnemies,
      opponentConfig: battle.opponentConfig,
      opponentCloneCount: battle.opponentCloneCount,
      socialBattle,
    })
  } catch {
    return { ok: false, error: 'Could not start battle' }
  }

  if (!options) {
    return {
      ok: false,
      error:
        battle.scenarioId === CUSTOM_SCENARIO_ID
          ? 'Pick at least one enemy for Custom Battle'
          : battle.scenarioId === DUEL_SCENARIO_ID
            ? 'Pick an opponent from your roster'
            : 'Unknown scenario',
    }
  }

  useBattleStore.getState().setSeed(seed)

  if (battle.battleMode === 'auto') {
    const result = runBattle(options)
    useBattleStore.getState().setLastResult(result)
    return { ok: true, seed, result }
  }

  useBattleStore.getState().setLastResult(null)
  return { ok: true, seed, result: null }
}
