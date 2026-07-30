'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import { launchBattle } from '@/lib/battle/launch'
import {
  applyQuickToConfig,
  decodeAvatarPayload,
  decodeSharePayload,
  isArenaId,
} from '@/lib/share/codec'
import { getScenario } from '@/lib/scenarios'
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

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    let hasBattlePrefs = false
    let resolvedSeed = seed
    let resolvedScenario = scenario

    if (p) {
      const full = decodeSharePayload(p)
      if (full) {
        useBattleStore.getState().setScenarioId(full.scenario)
        useBattleStore.getState().setArenaId(full.arena)
        if (full.cloneCount != null) {
          useBattleStore.getState().setCloneCount(full.cloneCount)
        }
        if (full.battleMode) {
          useBattleStore.getState().setBattleMode(full.battleMode)
        }
        if (full.seed) {
          useBattleStore.getState().setSeed(full.seed)
          resolvedSeed = full.seed
        }
        resolvedScenario = full.scenario
        const base = useAvatarStore.getState().config ?? defaultAvatarConfig()
        useAvatarStore.setState({
          config: applyQuickToConfig(base, full.avatar),
        })
        hasBattlePrefs = true
      }
    }

    if (resolvedScenario && getScenario(resolvedScenario)) {
      useBattleStore.getState().setScenarioId(resolvedScenario)
      hasBattlePrefs = true
    }

    if (arena && isArenaId(arena)) {
      useBattleStore.getState().setArenaId(arena)
      hasBattlePrefs = true
    }

    if (resolvedSeed) {
      useBattleStore.getState().setSeed(resolvedSeed)
      hasBattlePrefs = true
    }

    if (avatar) {
      const decoded = decodeAvatarPayload(avatar)
      if (decoded) {
        const base = useAvatarStore.getState().config ?? defaultAvatarConfig()
        useAvatarStore.setState({
          config: applyQuickToConfig(base, decoded.quick),
        })
        if (decoded.cloneCount != null) {
          useBattleStore.getState().setCloneCount(decoded.cloneCount)
          hasBattlePrefs = true
        }
        if (decoded.battleMode) {
          useBattleStore.getState().setBattleMode(decoded.battleMode)
        }
      }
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

    if (hasBattlePrefs || avatar || p) {
      router.replace('/setup')
    } else {
      router.replace('/setup')
    }
  }, [seed, scenario, arena, avatar, p, router])

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-[#fef9ef] p-6 text-zinc-900">
      <div className="rounded-2xl border-4 border-zinc-900 bg-white px-6 py-5 shadow-[4px_4px_0_#18181b]">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">
          Challenge
        </p>
        <p className="mt-2 font-bold">Loading challenge link…</p>
      </div>
    </main>
  )
}
