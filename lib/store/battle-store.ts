'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ArenaId } from '@/lib/arenas/types'
import {
  DEFAULT_CUSTOM_ENEMIES,
  type CustomEnemyPick,
  type EnemyKindId,
} from '@/lib/scenarios/enemy-catalog'
import type { BattleResult } from '@/lib/sim/types'

export type BattleMode = 'auto' | 'hybrid'

type BattlePrefs = {
  scenarioId: string
  arenaId: ArenaId
  cloneCount: number
  battleMode: BattleMode
  customEnemies: CustomEnemyPick[]
}

type BattleStore = BattlePrefs & {
  seed: string | null
  lastResult: BattleResult | null
  setScenarioId: (scenarioId: string) => void
  setArenaId: (arenaId: ArenaId) => void
  setCloneCount: (cloneCount: number) => void
  setSeed: (seed: string | null) => void
  setBattleMode: (battleMode: BattleMode) => void
  setLastResult: (lastResult: BattleResult | null) => void
  setCustomEnemies: (customEnemies: CustomEnemyPick[]) => void
  setCustomEnemyCount: (kind: EnemyKindId, count: number) => void
  toggleCustomEnemy: (kind: EnemyKindId, defaultCount: number) => void
  /** Ensures a seed exists, then battle UI/sim can run. */
  startBattle: () => void
}

function createSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const useBattleStore = create<BattleStore>()(
  persist(
    (set, get) => ({
      scenarioId: 'gorillas',
      arenaId: 'plains',
      cloneCount: 20,
      seed: null,
      lastResult: null,
      battleMode: 'auto',
      customEnemies: DEFAULT_CUSTOM_ENEMIES,

      setScenarioId: (scenarioId) => set({ scenarioId }),
      setArenaId: (arenaId) => set({ arenaId }),
      setCloneCount: (cloneCount) => set({ cloneCount }),
      setSeed: (seed) => set({ seed }),
      setBattleMode: (battleMode) => set({ battleMode }),
      setLastResult: (lastResult) => set({ lastResult }),
      setCustomEnemies: (customEnemies) => set({ customEnemies }),

      setCustomEnemyCount: (kind, count) => {
        const next = Math.max(0, Math.floor(count))
        const existing = get().customEnemies
        if (next < 1) {
          set({ customEnemies: existing.filter((e) => e.kind !== kind) })
          return
        }
        const idx = existing.findIndex((e) => e.kind === kind)
        if (idx === -1) {
          set({ customEnemies: [...existing, { kind, count: next }] })
        } else {
          const updated = existing.slice()
          updated[idx] = { kind, count: next }
          set({ customEnemies: updated })
        }
      },

      toggleCustomEnemy: (kind, defaultCount) => {
        const existing = get().customEnemies
        if (existing.some((e) => e.kind === kind)) {
          set({ customEnemies: existing.filter((e) => e.kind !== kind) })
        } else {
          set({
            customEnemies: [
              ...existing,
              { kind, count: Math.max(1, defaultCount) },
            ],
          })
        }
      },

      startBattle: () => {
        const { seed } = get()
        if (!seed) {
          set({ seed: createSeed(), lastResult: null })
        } else {
          set({ lastResult: null })
        }
      },
    }),
    {
      name: 'polyme-battle-prefs',
      partialize: (state): BattlePrefs => ({
        scenarioId: state.scenarioId,
        arenaId: state.arenaId,
        cloneCount: state.cloneCount,
        battleMode: state.battleMode,
        customEnemies: state.customEnemies,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<BattlePrefs>
        return {
          ...current,
          ...p,
          customEnemies:
            Array.isArray(p.customEnemies) && p.customEnemies.length > 0
              ? p.customEnemies
              : current.customEnemies,
        }
      },
    },
  ),
)
