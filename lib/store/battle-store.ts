'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ArenaId } from '@/lib/arenas/types'
import type { AvatarConfig } from '@/lib/avatar/types'
import { sanitizeAvatarConfig } from '@/lib/avatar/validation'
import { cloneConfig } from '@/lib/characters/types'
import {
  DEFAULT_CUSTOM_ENEMIES,
  DUEL_SCENARIO,
  ENEMY_CATALOG,
  getEnemyCatalogEntry,
  getScenario,
  type CustomEnemyPick,
  type EnemyKindId,
} from '@/lib/scenarios'
import type { BattleResult } from '@/lib/sim/types'

export type BattleMode = 'auto' | 'hybrid'

export type SocialBattleSetup = {
  challengeId: string
  acceptanceId: string
  mode: 'duel' | 'squad'
  title: string
  description: string
  senderName: string
  senderConfig: AvatarConfig
  senderCloneCount: number
  playerSourceKey: string
  playerCloneCount: number
}

type BattlePrefs = {
  scenarioId: string
  arenaId: ArenaId
  cloneCount: number
  battleMode: BattleMode
  customEnemies: CustomEnemyPick[]
  /** Snapshot of the duel opponent (not a live roster slot id). */
  opponentConfig: AvatarConfig | null
  opponentCloneCount: number
}

type BattleStore = BattlePrefs & {
  seed: string | null
  lastResult: BattleResult | null
  /** Ephemeral: challenge link was encoded on an older sim version. */
  shareVersionBehind: boolean
  /** Ephemeral account-backed challenge context for the current battle. */
  socialBattle: SocialBattleSetup | null
  setScenarioId: (scenarioId: string) => void
  setArenaId: (arenaId: ArenaId) => void
  setCloneCount: (cloneCount: number) => void
  setOpponentCloneCount: (opponentCloneCount: number) => void
  setOpponentConfig: (opponentConfig: AvatarConfig | null) => void
  setSeed: (seed: string | null) => void
  setBattleMode: (battleMode: BattleMode) => void
  setLastResult: (lastResult: BattleResult | null) => void
  setShareVersionBehind: (shareVersionBehind: boolean) => void
  setSocialBattle: (socialBattle: SocialBattleSetup | null) => void
  clearSocialBattle: () => void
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

function normalizedOpponentConfig(value: unknown): AvatarConfig | null {
  if (value == null) return null
  const sanitized = sanitizeAvatarConfig(value)
  return sanitized ? cloneConfig(sanitized) : null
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
    opponentConfig:
      'opponentConfig' in persisted
        ? normalizedOpponentConfig(persisted.opponentConfig)
        : current.opponentConfig,
    opponentCloneCount: normalizedCloneCount(
      persisted.opponentCloneCount,
      scenarioId === DUEL_SCENARIO.id ? scenarioId : DUEL_SCENARIO.id,
      current.opponentCloneCount,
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
      opponentConfig: null,
      opponentCloneCount: DUEL_SCENARIO.defaultPlayerCount,
      shareVersionBehind: false,
      socialBattle: null,

      setScenarioId: (scenarioId) => {
        if (!getScenario(scenarioId)) return
        set((state) => ({
          scenarioId,
          cloneCount: normalizedCloneCount(
            state.cloneCount,
            scenarioId,
            state.cloneCount,
          ),
          opponentCloneCount: normalizedCloneCount(
            state.opponentCloneCount,
            scenarioId === DUEL_SCENARIO.id ? scenarioId : DUEL_SCENARIO.id,
            state.opponentCloneCount,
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
      setOpponentCloneCount: (opponentCloneCount) =>
        set((state) => ({
          opponentCloneCount: normalizedCloneCount(
            opponentCloneCount,
            state.scenarioId === DUEL_SCENARIO.id
              ? state.scenarioId
              : DUEL_SCENARIO.id,
            state.opponentCloneCount,
          ),
        })),
      setOpponentConfig: (opponentConfig) => {
        if (opponentConfig == null) {
          set({ opponentConfig: null })
          return
        }
        const sanitized = sanitizeAvatarConfig(opponentConfig)
        if (!sanitized) return
        set({ opponentConfig: cloneConfig(sanitized) })
      },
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
      setSocialBattle: (socialBattle) => {
        if (socialBattle == null) {
          set({ socialBattle: null })
          return
        }
        set({
          socialBattle: {
            ...socialBattle,
            senderConfig: cloneConfig(socialBattle.senderConfig),
          },
        })
      },
      clearSocialBattle: () => set({ socialBattle: null }),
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
        opponentConfig: state.opponentConfig,
        opponentCloneCount: state.opponentCloneCount,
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
