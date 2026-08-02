'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { launchBattle } from '@/lib/battle/launch'
import { clampCloneCount } from '@/lib/battle/options'
import {
  applyQuickToConfig,
  decodeAvatarPayload,
  decodeSharePayload,
  isArenaId,
  isSafeShareSeed,
} from '@/lib/share/codec'
import { getScenario } from '@/lib/scenarios'
import { SIM_VERSION } from '@/lib/sim'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'

type ChallengeHydratorProps = {
  seed?: string
  scenario?: string
  arena?: string
  avatar?: string
  /** Optional compressed full share payload. */
  p?: string
}

/**
 * Applies challenge query params into avatar + battle stores, then routes
 * to /battle when enough is present, otherwise /setup.
 */
export function ChallengeHydrator({
  seed,
  scenario,
  arena,
  avatar,
  p,
}: ChallengeHydratorProps) {
  const router = useRouter()
  const ran = useRef(false)
  const shareVersionBehind = useBattleStore((s) => s.shareVersionBehind)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    let resolvedSeed = isSafeShareSeed(seed) ? seed : undefined
    let resolvedScenario = scenario
    let requestedCloneCount: number | undefined

    // Share links are the legacy, non-account challenge path. Never let a
    // previously accepted social card hitch a ride into this battle.
    useBattleStore.getState().clearSocialBattle()
    useBattleStore.getState().setShareVersionBehind(false)

    if (p) {
      const full = decodeSharePayload(p)
      if (full) {
        const linkVersion = full.v ?? 0
        if (linkVersion < SIM_VERSION) {
          useBattleStore.getState().setShareVersionBehind(true)
        }
        useBattleStore.getState().setScenarioId(full.scenario)
        useBattleStore.getState().setArenaId(full.arena)
        requestedCloneCount = full.cloneCount
        if (full.battleMode) {
          useBattleStore.getState().setBattleMode(full.battleMode)
        }
        if (full.seed) {
          useBattleStore.getState().setSeed(full.seed)
          resolvedSeed = full.seed
        }
        resolvedScenario = full.scenario
        const base = useAvatarStore.getState().config
        useAvatarStore.setState({
          config: applyQuickToConfig(base, full.avatar),
        })
      }
    }

    if (arena && isArenaId(arena)) {
      useBattleStore.getState().setArenaId(arena)
    }

    if (resolvedSeed) {
      useBattleStore.getState().setSeed(resolvedSeed)
    }

    if (avatar) {
      const decoded = decodeAvatarPayload(avatar)
      if (decoded) {
        const base = useAvatarStore.getState().config
        useAvatarStore.setState({
          config: applyQuickToConfig(base, decoded.quick),
        })
        if (decoded.cloneCount != null) {
          requestedCloneCount = decoded.cloneCount
        }
        if (decoded.battleMode) {
          useBattleStore.getState().setBattleMode(decoded.battleMode)
        }
      }
    }

    const selectedScenario = resolvedScenario
      ? getScenario(resolvedScenario)
      : undefined
    if (selectedScenario) {
      useBattleStore.getState().setScenarioId(selectedScenario.id)
      const currentCloneCount = useBattleStore.getState().cloneCount
      useBattleStore
        .getState()
        .setCloneCount(
          clampCloneCount(
            requestedCloneCount ?? currentCloneCount,
            selectedScenario,
          ),
        )
    }

    const readyForBattle = Boolean(
      resolvedScenario && getScenario(resolvedScenario) && resolvedSeed,
    )

    if (readyForBattle) {
      const launched = launchBattle({
        seed: resolvedSeed,
        reuseSeed: true,
      })
      if (launched.ok) {
        router.replace('/battle')
        return
      }
    }

    router.replace('/setup')
  }, [seed, scenario, arena, avatar, p, router])

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-[#fef9ef] p-6 text-zinc-900">
      <div className="rounded-2xl border-4 border-zinc-900 bg-white px-6 py-5 shadow-[4px_4px_0_#18181b]">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">
          Challenge
        </p>
        <p className="mt-2 font-bold">Loading challenge link…</p>
        {shareVersionBehind ? (
          <p className="mt-2 text-sm text-amber-700">
            This challenge was made on an older version — your replay may differ.
          </p>
        ) : null}
      </div>
    </main>
  )
}
