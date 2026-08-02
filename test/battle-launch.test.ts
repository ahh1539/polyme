import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computeCombatAttrs } from '@/lib/avatar'
import { defaultAvatarConfig } from '@/lib/avatar/defaults'
import { buildBattleOptions } from '@/lib/battle/options'
import { canReplayBattle, launchBattle } from '@/lib/battle/launch'
import { cloneConfig } from '@/lib/characters/types'
import {
  DEFAULT_CUSTOM_ENEMIES,
  DUEL_SCENARIO,
} from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'

function rivalConfig() {
  const config = defaultAvatarConfig()
  return {
    ...config,
    quick: {
      ...config.quick,
      name: 'Rival',
      fitness: 'beast' as const,
      build: 'tank' as const,
      outfitColor: '#ef476f',
    },
  }
}

function resetStores() {
  useAvatarStore.setState({ config: defaultAvatarConfig() })
  useBattleStore.setState({
    scenarioId: 'gorillas',
    arenaId: 'plains',
    cloneCount: 20,
    battleMode: 'auto',
    customEnemies: DEFAULT_CUSTOM_ENEMIES.map((enemy) => ({ ...enemy })),
    opponentConfig: null,
    opponentCloneCount: DUEL_SCENARIO.defaultPlayerCount,
    seed: null,
    lastResult: null,
    shareVersionBehind: false,
    socialBattle: null,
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

  it('clears stale social context for an ordinary launch', () => {
    const friend = rivalConfig()
    useBattleStore.getState().setSocialBattle({
      challengeId: 'stale-challenge',
      acceptanceId: 'stale-acceptance',
      mode: 'squad',
      title: 'Old squad run',
      description: '',
      senderName: 'Friend',
      senderConfig: friend,
      senderCloneCount: 4,
      playerSourceKey: 'you',
      playerCloneCount: 4,
    })

    const launched = launchBattle({ seed: 'ordinary-after-social' })

    expect(launched.ok).toBe(true)
    expect(useBattleStore.getState().socialBattle).toBeNull()
    if (!launched.ok) return
    expect(launched.result?.units.filter((unit) => unit.team === 'player')).toHaveLength(20)
    expect(launched.result?.units.every((unit) => unit.squadId == null)).toBe(true)
  })

  it('keeps social context only when the launch opts into it', () => {
    const friend = rivalConfig()
    const socialBattle = {
      challengeId: 'explicit-challenge',
      acceptanceId: 'explicit-acceptance',
      mode: 'duel' as const,
      title: 'Explicit rivalry',
      description: '',
      senderName: 'Friend',
      senderConfig: friend,
      senderCloneCount: 4,
      playerSourceKey: 'you',
      playerCloneCount: 4,
    }
    useBattleStore.setState({
      scenarioId: 'duel',
      cloneCount: 4,
      opponentConfig: friend,
      opponentCloneCount: 4,
    })

    const launched = launchBattle({ seed: 'explicit-social', socialBattle })

    expect(launched.ok).toBe(true)
    expect(useBattleStore.getState().socialBattle?.challengeId).toBe(
      'explicit-challenge',
    )
  })
})

describe('character duel launch', () => {
  beforeEach(() => {
    resetStores()
    vi.restoreAllMocks()
  })

  it('fails without an opponent snapshot', () => {
    useBattleStore.setState({
      scenarioId: 'duel',
      arenaId: 'plains',
      cloneCount: 10,
      opponentConfig: null,
      opponentCloneCount: 8,
    })

    const launched = launchBattle({ seed: 'duel-no-opp' })
    expect(launched.ok).toBe(false)
    if (launched.ok) return
    expect(launched.error).toMatch(/opponent/i)
  })

  it('builds a clone enemy wave from the opponent snapshot', () => {
    const opponent = rivalConfig()
    useBattleStore.setState({
      scenarioId: 'duel',
      arenaId: 'plains',
      cloneCount: 12,
      opponentConfig: cloneConfig(opponent),
      opponentCloneCount: 7,
    })

    const options = buildBattleOptions({
      scenarioId: 'duel',
      arenaId: 'plains',
      cloneCount: 12,
      seed: 'duel-options',
      avatar: defaultAvatarConfig(),
      opponentConfig: opponent,
      opponentCloneCount: 7,
    })

    expect(options).not.toBeNull()
    expect(options!.playerCount).toBe(12)
    expect(options!.playerName).toBe('PolyMe')
    expect(options!.enemies).toHaveLength(1)
    expect(options!.enemies[0]).toMatchObject({
      kind: 'clone',
      name: 'Rival',
      count: 7,
      attrs: computeCombatAttrs(opponent),
    })
    expect(options!.enemies[0]?.hp).toBeUndefined()
  })

  it('launches a duel and keeps opponent snapshot on rematch', () => {
    const opponent = rivalConfig()
    useBattleStore.setState({
      scenarioId: 'duel',
      arenaId: 'plains',
      cloneCount: 10,
      opponentConfig: cloneConfig(opponent),
      opponentCloneCount: 9,
      battleMode: 'auto',
    })

    const first = launchBattle({ seed: 'duel-seed' })
    expect(first.ok).toBe(true)
    if (!first.ok) return

    expect(first.result?.units.filter((u) => u.team === 'player')).toHaveLength(
      10,
    )
    expect(first.result?.units.filter((u) => u.team === 'enemy')).toHaveLength(9)
    expect(
      first.result?.units.every(
        (u) => u.kind === 'clone' && (u.team === 'player' || u.team === 'enemy'),
      ),
    ).toBe(true)

    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_111)
    vi.spyOn(Math, 'random').mockReturnValue(0.424242)

    const rematch = launchBattle()
    expect(rematch.ok).toBe(true)
    if (!rematch.ok) return

    expect(rematch.seed).not.toBe(first.seed)
    expect(useBattleStore.getState()).toMatchObject({
      scenarioId: 'duel',
      cloneCount: 10,
      opponentCloneCount: 9,
      opponentConfig: cloneConfig(opponent),
    })

    const options = buildBattleOptions({
      scenarioId: 'duel',
      arenaId: 'plains',
      cloneCount: 10,
      seed: rematch.seed,
      avatar: defaultAvatarConfig(),
      opponentConfig: opponent,
      opponentCloneCount: 9,
    })
    expect(options).not.toBeNull()
    expect(rematch.result).toEqual(runBattle(options!))
  })
})
