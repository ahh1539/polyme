'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ArenaId } from '@/lib/arenas/types'
import {
  DEFAULT_CUSTOM_ENEMIES,
  ENEMY_CATALOG,
  getEnemyCatalogEntry,
  type CustomEnemyPick,
  type EnemyKindId,
} from '@/lib/scenarios/enemy-catalog'
import { getScenario } from '@/lib/scenarios'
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
  /** Ephemeral: challenge link was encoded on an older sim version. */
  shareVersionBehind: boolean
  setScenarioId: (scenarioId: string) => void
  setArenaId: (arenaId: ArenaId) => void
  setCloneCount: (cloneCount: number) => void
  setSeed: (seed: string | null) => void
  setBattleMode: (battleMode: BattleMode) => void
  setLastResult: (lastResult: BattleResult | null) => void
  setShareVersionBehind: (shareVersionBehind: boolean) => void
  setCustomEnemies: (customEnemies: CustomEnemyPick[]) => void
  setCustomEnemyCount: (kind: EnemyKindId, count: number) => void
  toggleCustomEnemy: (kind: EnemyKindId, defaultCount: number) => void
  /** Ensures a seed exists, then battle UI/sim can run. */
  startBattle: () => void
}

function createSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function cloneCustomEnemies(enemies: CustomEnemyPick[]): CustomEnemyPick[] {
  return enemies.map((enemy) => ({ ...enemy }))
}

function normalizedCustomEnemies(
  value: unknown,
  fallback: CustomEnemyPick[],
  allowEmpty = false,
): CustomEnemyPick[] {
  if (!Array.isArray(value)) return cloneCustomEnemies(fallback)

  const enemies: CustomEnemyPick[] = []
  const seen = new Set<EnemyKindId>()
  // A valid roster has at most one entry per catalog kind. Bounding inspection
  // prevents corrupt persisted arrays from turning hydration into a long loop.
  for (const candidate of value.slice(0, ENEMY_CATALOG.length * 4)) {
    if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
      continue
    }
    const { kind, count } = candidate as { kind?: unknown; count?: unknown }
    if (typeof kind !== 'string' || typeof count !== 'number' || !Number.isFinite(count)) {
      continue
    }
    const entry = getEnemyCatalogEntry(kind)
    if (!entry || seen.has(entry.kind)) continue
    const normalizedCount = Math.min(entry.countMax, Math.max(0, Math.floor(count)))
    if (normalizedCount < 1) continue
    seen.add(entry.kind)
    enemies.push({ kind: entry.kind, count: normalizedCount })
  }

  return enemies.length > 0 || allowEmpty
    ? enemies
    : cloneCustomEnemies(fallback)
}

function normalizedCloneCount(value: unknown, scenarioId: string, fallback: number): number {
  const scenario = getScenario(scenarioId)
  if (!scenario) return fallback
  const count =
    typeof value === 'number' && Number.isFinite(value)
      ? Math.floor(value)
      : fallback
  return Math.min(scenario.cloneCountMax, Math.max(scenario.cloneCountMin, count))
}

export function sanitizePersistedBattlePrefs(
  value: unknown,
  current: BattlePrefs,
): BattlePrefs {
  const persisted =
    typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Partial<BattlePrefs>)
      : {}
  const scenarioId =
    typeof persisted.scenarioId === 'string' && getScenario(persisted.scenarioId)
      ? persisted.scenarioId
      : current.scenarioId
  const arenaId =
    persisted.arenaId === 'plains' ||
    persisted.arenaId === 'park' ||
    persisted.arenaId === 'city'
      ? persisted.arenaId
      : current.arenaId
  const battleMode =
    persisted.battleMode === 'auto' || persisted.battleMode === 'hybrid'
      ? persisted.battleMode
      : current.battleMode

  return {
    scenarioId,
    arenaId,
    battleMode,
    cloneCount: normalizedCloneCount(
      persisted.cloneCount,
      scenarioId,
      current.cloneCount,
    ),
    customEnemies: normalizedCustomEnemies(
      persisted.customEnemies,
      current.customEnemies,
    ),
  }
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
      shareVersionBehind: false,

      setScenarioId: (scenarioId) => {
        if (!getScenario(scenarioId)) return
        set((state) => ({
          scenarioId,
          cloneCount: normalizedCloneCount(
            state.cloneCount,
            scenarioId,
            state.cloneCount,
          ),
        }))
      },
      setArenaId: (arenaId) => {
        if (arenaId !== 'plains' && arenaId !== 'park' && arenaId !== 'city') return
        set({ arenaId })
      },
      setCloneCount: (cloneCount) =>
        set((state) => ({
          cloneCount: normalizedCloneCount(
            cloneCount,
            state.scenarioId,
            state.cloneCount,
          ),
        })),
      setSeed: (seed) => {
        if (seed === null) {
          set({ seed: null })
          return
        }
        if (
          seed.length >= 1 &&
          seed.length <= 128 &&
          !/[\u0000-\u001f\u007f]/u.test(seed)
        ) {
          set({ seed })
        }
      },
      setBattleMode: (battleMode) => {
        if (battleMode === 'auto' || battleMode === 'hybrid') set({ battleMode })
      },
      setLastResult: (lastResult) => set({ lastResult }),
      setShareVersionBehind: (shareVersionBehind) => set({ shareVersionBehind }),
      setCustomEnemies: (customEnemies) =>
        set({
          customEnemies: normalizedCustomEnemies(customEnemies, [], true),
        }),

      setCustomEnemyCount: (kind, count) => {
        const entry = getEnemyCatalogEntry(kind)
        if (!entry || !Number.isFinite(count)) return
        const next = Math.min(entry.countMax, Math.max(0, Math.floor(count)))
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
        const entry = getEnemyCatalogEntry(kind)
        if (!entry) return
        const existing = get().customEnemies
        if (existing.some((e) => e.kind === kind)) {
          set({ customEnemies: existing.filter((e) => e.kind !== kind) })
        } else {
          set({
            customEnemies: [
              ...existing,
              {
                kind,
                count: Math.min(
                  entry.countMax,
                  Math.max(1, Math.floor(defaultCount)),
                ),
              },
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
        const prefs = sanitizePersistedBattlePrefs(persisted, current)
        return {
          ...current,
          ...prefs,
        }
      },
    },
  ),
)
