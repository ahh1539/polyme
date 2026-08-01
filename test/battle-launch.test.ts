import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import { buildBattleOptions } from '@/lib/battle/options'
import { canReplayBattle, launchBattle } from '@/lib/battle/launch'
import { DEFAULT_CUSTOM_ENEMIES } from '@/lib/scenarios/enemy-catalog'
import { runBattle } from '@/lib/sim'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'

function resetStores() {
  useAvatarStore.setState({ config: defaultAvatarConfig() })
  useBattleStore.setState({
    scenarioId: 'gorillas',
    arenaId: 'plains',
    cloneCount: 20,
    battleMode: 'auto',
    customEnemies: DEFAULT_CUSTOM_ENEMIES.map((enemy) => ({ ...enemy })),
    seed: null,
    lastResult: null,
    shareVersionBehind: false,
  })
}

describe('battle launch modes', () => {
  beforeEach(() => {
    resetStores()
    vi.restoreAllMocks()
  })

  it('starts a fresh rematch with the existing battle settings', () => {
    const initialSettings = useBattleStore.getState()
    const initialAvatar = useAvatarStore.getState().config
    const first = launchBattle({ seed: 'original-seed' })

    expect(first.ok).toBe(true)
    if (!first.ok) return

    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000)
    vi.spyOn(Math, 'random').mockReturnValue(0.123456789)

    const rematch = launchBattle()

    expect(rematch.ok).toBe(true)
    if (!rematch.ok) return

    expect(rematch.seed).not.toBe(first.seed)
    expect(rematch.result?.seed).toBe(rematch.seed)
    expect(useBattleStore.getState()).toMatchObject({
      scenarioId: initialSettings.scenarioId,
      arenaId: initialSettings.arenaId,
      cloneCount: initialSettings.cloneCount,
      battleMode: initialSettings.battleMode,
      customEnemies: initialSettings.customEnemies,
    })
    expect(useAvatarStore.getState().config).toEqual(initialAvatar)

    const options = buildBattleOptions({
      scenarioId: initialSettings.scenarioId,
      arenaId: initialSettings.arenaId,
      cloneCount: initialSettings.cloneCount,
      seed: rematch.seed,
      avatar: initialAvatar,
      customEnemies: initialSettings.customEnemies,
    })
    expect(options).not.toBeNull()
    expect(rematch.result).toEqual(runBattle(options!))
  })

  it('replays an Auto match with the same seed and result', () => {
    const first = launchBattle({ seed: 'replay-seed' })

    expect(first.ok).toBe(true)
    if (!first.ok) return

    const replay = launchBattle({ reuseSeed: true })

    expect(replay.ok).toBe(true)
    if (!replay.ok) return

    expect(replay.seed).toBe(first.seed)
    expect(replay.result).toEqual(first.result)
  })

  it('starts a Hybrid rematch with a fresh seed', () => {
    useBattleStore.getState().setBattleMode('hybrid')
    const first = launchBattle({ seed: 'hybrid-seed' })

    expect(first.ok).toBe(true)
    if (!first.ok) return

    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000)
    vi.spyOn(Math, 'random').mockReturnValue(0.987654321)

    const rematch = launchBattle()

    expect(rematch.ok).toBe(true)
    if (!rematch.ok) return

    expect(rematch.seed).not.toBe(first.seed)
    expect(rematch.result).toBeNull()
    expect(useBattleStore.getState().lastResult).toBeNull()
  })

  it('only allows exact replay for Auto mode', () => {
    expect(canReplayBattle('auto')).toBe(true)
    expect(canReplayBattle('hybrid')).toBe(false)
  })
})
