'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { ArenaPicker } from '@/components/setup/ArenaPicker'
import { BattleBar } from '@/components/setup/BattleBar'
import { CustomScenarioBuilder } from '@/components/setup/CustomScenarioBuilder'
import { MatchupHero, type MatchupEnemy } from '@/components/setup/MatchupHero'
import { ModeSelect } from '@/components/setup/ModeSelect'
import { OpponentRosterPicker } from '@/components/setup/OpponentRosterPicker'
import { ScenarioPicker } from '@/components/setup/ScenarioPicker'
import { listArenas } from '@/lib/arenas'
import { computeMeLO } from '@/lib/avatar'
import { buildBattleOptions, estimateOdds } from '@/lib/battle/options'
import { launchBattle } from '@/lib/battle/launch'
import {
  getEnemyCatalogEntry,
  getScenario,
  isCustomScenario,
  isDuelScenario,
  listScenarios,
  tryResolveScenarioEnemies,
  totalCustomEnemyCount,
} from '@/lib/scenarios'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'

function enemyLabel(nameTemplate: string): string {
  return nameTemplate.replace(/\s*#\{n\}\s*/g, '').trim() || 'Enemy'
}

export default function SetupPage() {
  const router = useRouter()
  const arenas = useMemo(() => listArenas(), [])
  const scenarios = useMemo(() => listScenarios(), [])

  const {
    scenarioId,
    arenaId,
    cloneCount,
    battleMode,
    customEnemies,
    opponentConfig,
    opponentCloneCount,
    setScenarioId,
    setArenaId,
    setCloneCount,
    setOpponentCloneCount,
    setOpponentConfig,
    setBattleMode,
    clearSocialBattle,
    setCustomEnemyCount,
    toggleCustomEnemy,
  } = useBattleStore()

  const avatarConfig = useAvatarStore((s) => s.config)

  useEffect(() => {
    // Setup is the boundary back into ordinary solo battles. A social card
    // can still be replayed from its result page, which passes its context
    // explicitly to launchBattle instead.
    clearSocialBattle()
  }, [clearSocialBattle])

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const scenario = getScenario(scenarioId) ?? getScenario('gorillas')!
  const customMode = isCustomScenario(scenarioId)
  const duelMode = isDuelScenario(scenarioId)

  const onSelectScenario = (id: string) => {
    const s = getScenario(id)
    if (!s) return
    setScenarioId(id)
    setArenaId(s.defaultArena)
    setCloneCount(s.defaultPlayerCount)
    if (isDuelScenario(id)) {
      setOpponentCloneCount(s.defaultPlayerCount)
    }
  }

  const clampedCount = Math.min(
    scenario.cloneCountMax,
    Math.max(scenario.cloneCountMin, cloneCount),
  )

  const clampedOpponentCount = Math.min(
    scenario.cloneCountMax,
    Math.max(scenario.cloneCountMin, opponentCloneCount),
  )

  const customEnemyTotal = totalCustomEnemyCount(customEnemies)
  const canStart = customMode
    ? customEnemyTotal > 0
    : duelMode
      ? opponentConfig != null
      : true

  const melo = useMemo(() => computeMeLO(avatarConfig), [avatarConfig])
  const opponentMelo = useMemo(
    () => (opponentConfig ? computeMeLO(opponentConfig) : null),
    [opponentConfig],
  )

  /** Live pre-fight odds for the current scenario/arena/roster — same math the battle HUD uses. */
  const odds = useMemo(() => {
    const options = buildBattleOptions({
      scenarioId,
      arenaId,
      cloneCount: clampedCount,
      seed: 'setup-preview',
      avatar: avatarConfig,
      customEnemies,
      opponentConfig,
      opponentCloneCount: clampedOpponentCount,
    })
    if (!options) return undefined
    return estimateOdds(options.playerAttrs, options.playerCount, options.enemies)
  }, [
    scenarioId,
    arenaId,
    clampedCount,
    avatarConfig,
    customEnemies,
    opponentConfig,
    clampedOpponentCount,
  ])

  /** Odds at each preset's own defaults, for a quick-glance chip on scenario cards. */
  const oddsByScenario = useMemo(() => {
    const map: Record<string, number> = {}
    for (const s of scenarios) {
      const options = buildBattleOptions({
        scenarioId: s.id,
        arenaId: s.defaultArena,
        cloneCount: s.defaultPlayerCount,
        seed: 'setup-preview',
        avatar: avatarConfig,
      })
      if (options) {
        map[s.id] = estimateOdds(
          options.playerAttrs,
          options.playerCount,
          options.enemies,
        )
      }
    }
    return map
  }, [scenarios, avatarConfig])

  const enemies: MatchupEnemy[] = useMemo(() => {
    if (duelMode) return []
    if (customMode) {
      const picks: MatchupEnemy[] = []
      for (const pick of customEnemies) {
        const entry = getEnemyCatalogEntry(pick.kind)
        if (!entry) continue
        picks.push({
          kind: entry.kind,
          emoji: entry.emoji,
          label: entry.label,
          count: pick.count,
          hp: entry.hp,
          attrs: entry.attrs,
        })
      }
      return picks
    }
    return (tryResolveScenarioEnemies(scenario.enemies) ?? []).map((e) => {
      const entry = getEnemyCatalogEntry(e.kind)
      return {
        kind: e.kind,
        emoji: entry?.emoji ?? '❓',
        // Match the name /battle will actually display (buildBattleOptions
        // derives it the same way), not the catalog's generic label.
        label: enemyLabel(e.nameTemplate),
        count: e.count,
        hp: e.hp,
        attrs: e.attrs,
      }
    })
  }, [customMode, duelMode, customEnemies, scenario])

  const matchupOpponent =
    duelMode && opponentConfig && opponentMelo
      ? {
          config: opponentConfig,
          name: opponentConfig.quick.name?.trim() || 'Rival',
          cloneCount: clampedOpponentCount,
          meloScore: opponentMelo.score,
          meloLabel: opponentMelo.label,
        }
      : null

  const start = () => {
    setError(null)
    if (!canStart) {
      setError(
        customMode
          ? 'Pick at least one enemy for Custom Battle'
          : 'Pick an opponent from your roster',
      )
      return
    }
    setBusy(true)
    try {
      setCloneCount(clampedCount)
      if (duelMode) setOpponentCloneCount(clampedOpponentCount)
      const launched = launchBattle()
      if (!launched.ok) {
        setError(launched.error)
        setBusy(false)
        return
      }
      router.push('/battle')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start battle')
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(ellipse_at_top,_#fff7d6_0%,_#e8f6ff_45%,_#ffe8ef_100%)] text-[var(--poly-ink)]">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pb-8 pt-10 sm:px-6">
        <header className="poly-fade-up space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            Create → Setup
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Battle Setup
          </h1>
          <p className="max-w-xl text-sm font-semibold text-[var(--poly-ink-muted)]">
            Pick a scenario, arena, and clone count — then auto-sim or take the
            wheel.
          </p>
          <Link
            href="/create"
            className="inline-block text-sm font-bold text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
          >
            ← Edit avatar
          </Link>
        </header>

        <section
          className="poly-fade-up"
          style={{ animationDelay: '60ms' }}
        >
          <MatchupHero
            scenarioTitle={scenario.title}
            scenarioBlurb={scenario.blurb}
            tips={customMode ? undefined : scenario.tips}
            cloneCount={clampedCount}
            meloScore={melo.score}
            meloLabel={melo.label}
            odds={odds}
            enemies={enemies}
            opponent={matchupOpponent}
            duelMode={duelMode}
          />
        </section>

        <section
          className="poly-fade-up space-y-3"
          style={{ animationDelay: '120ms' }}
        >
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Scenario
          </h2>
          <ScenarioPicker
            scenarioId={scenarioId}
            onSelect={onSelectScenario}
            oddsByScenario={oddsByScenario}
          />
          {customMode ? (
            <CustomScenarioBuilder
              picks={customEnemies}
              onToggle={toggleCustomEnemy}
              onSetCount={setCustomEnemyCount}
            />
          ) : null}
          {duelMode ? (
            <OpponentRosterPicker
              opponentConfig={opponentConfig}
              onPick={setOpponentConfig}
            />
          ) : null}
        </section>

        <section
          className="poly-fade-up space-y-3"
          style={{ animationDelay: '160ms' }}
        >
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Arena
          </h2>
          <ArenaPicker
            arenas={arenas}
            arenaId={arenaId}
            onSelect={setArenaId}
            recommendedBadge={scenario.bestArenaBadge}
          />
        </section>

        <section
          className="poly-fade-up space-y-3"
          style={{ animationDelay: '200ms' }}
        >
          <div className="flex items-end justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
              {duelMode ? 'Your clone count' : 'Clone count'}
            </h2>
            <span className="font-display text-2xl font-bold tabular-nums">
              {clampedCount}
            </span>
          </div>
          <input
            type="range"
            min={scenario.cloneCountMin}
            max={scenario.cloneCountMax}
            value={clampedCount}
            onChange={(e) => setCloneCount(Number(e.target.value))}
            className="poly-slider w-full"
          />
          <p className="text-xs font-semibold text-[var(--poly-ink-muted)]">
            {scenario.cloneCountMin}–{scenario.cloneCountMax}
          </p>
        </section>

        {duelMode ? (
          <section
            className="poly-fade-up space-y-3"
            style={{ animationDelay: '220ms' }}
          >
            <div className="flex items-end justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
                Opponent clone count
              </h2>
              <span className="font-display text-2xl font-bold tabular-nums">
                {clampedOpponentCount}
              </span>
            </div>
            <input
              type="range"
              min={scenario.cloneCountMin}
              max={scenario.cloneCountMax}
              value={clampedOpponentCount}
              onChange={(e) => setOpponentCloneCount(Number(e.target.value))}
              className="poly-slider w-full"
            />
            <p className="text-xs font-semibold text-[var(--poly-ink-muted)]">
              {scenario.cloneCountMin}–{scenario.cloneCountMax}
            </p>
          </section>
        ) : null}

        <section
          className="poly-fade-up space-y-3"
          style={{ animationDelay: '240ms' }}
        >
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Mode
          </h2>
          <ModeSelect mode={battleMode} onSelect={setBattleMode} />
        </section>
      </div>

      <BattleBar
        scenarioTitle={scenario.title}
        arenaName={arenas.find((a) => a.id === arenaId)?.name ?? ''}
        cloneCount={clampedCount}
        odds={odds}
        busy={busy}
        disabled={!canStart}
        error={error}
        onStart={start}
      />
    </div>
  )
}
