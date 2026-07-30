'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { CustomScenarioBuilder } from '@/components/setup/CustomScenarioBuilder'
import { ScenarioPicker } from '@/components/setup/ScenarioPicker'
import { listArenas } from '@/lib/arenas'
import type { ArenaId } from '@/lib/arenas/types'
import { launchBattle } from '@/lib/battle/launch'
import {
  CUSTOM_SCENARIO,
  getScenario,
  isCustomScenario,
  totalCustomEnemyCount,
} from '@/lib/scenarios'
import {
  useBattleStore,
  type BattleMode,
} from '@/lib/store/battle-store'

export default function SetupPage() {
  const router = useRouter()
  const arenas = useMemo(() => listArenas(), [])

  const {
    scenarioId,
    arenaId,
    cloneCount,
    battleMode,
    customEnemies,
    setScenarioId,
    setArenaId,
    setCloneCount,
    setBattleMode,
    setCustomEnemyCount,
    toggleCustomEnemy,
  } = useBattleStore()

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const scenario = getScenario(scenarioId) ?? getScenario('gorillas')!
  const customMode = isCustomScenario(scenarioId)

  const onSelectScenario = (id: string) => {
    const s = getScenario(id)
    if (!s) return
    setScenarioId(id)
    setArenaId(s.defaultArena)
    setCloneCount(s.defaultPlayerCount)
  }

  const clampedCount = Math.min(
    scenario.cloneCountMax,
    Math.max(scenario.cloneCountMin, cloneCount),
  )

  const customEnemyTotal = totalCustomEnemyCount(customEnemies)
  const canStart = !customMode || customEnemyTotal > 0

  const start = () => {
    setError(null)
    if (!canStart) {
      setError('Pick at least one enemy for Custom Battle')
      return
    }
    setBusy(true)
    try {
      setCloneCount(clampedCount)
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
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_#fff7d6_0%,_#e8f6ff_45%,_#ffe8ef_100%)] text-[var(--poly-ink)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="space-y-2">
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

        <section className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Scenario
          </h2>
          <ScenarioPicker
            scenarioId={scenarioId}
            onSelect={onSelectScenario}
          />
          {customMode ? (
            <CustomScenarioBuilder
              picks={customEnemies}
              onToggle={toggleCustomEnemy}
              onSetCount={setCustomEnemyCount}
            />
          ) : null}
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Arena
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {arenas.map((a) => {
              const selected = a.id === arenaId
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setArenaId(a.id as ArenaId)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-[3px] border-[var(--poly-ink)] px-3 py-4 shadow-[3px_3px_0_var(--poly-ink)] transition ${
                    selected
                      ? 'bg-[var(--poly-sky)]'
                      : 'bg-white hover:bg-[var(--poly-banana)]/40'
                  }`}
                >
                  <span className="text-3xl" aria-hidden>
                    {a.thumbnailEmoji}
                  </span>
                  <span className="text-sm font-bold">{a.name}</span>
                </button>
              )
            })}
          </div>
          {customMode ? (
            <p className="text-xs font-semibold text-[var(--poly-ink-muted)]">
              Custom default: {CUSTOM_SCENARIO.defaultArena} — switch anytime.
            </p>
          ) : null}
        </section>

        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
              Clone count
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
            className="w-full accent-[var(--poly-coral)]"
          />
          <p className="text-xs font-semibold text-[var(--poly-ink-muted)]">
            {scenario.cloneCountMin}–{scenario.cloneCountMax}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Mode
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'hybrid', label: 'Take Control' },
              ] as { id: BattleMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBattleMode(m.id)}
                className={`rounded-xl border-[3px] border-[var(--poly-ink)] px-4 py-2.5 text-sm font-black shadow-[2px_2px_0_var(--poly-ink)] transition ${
                  battleMode === m.id
                    ? 'bg-[var(--poly-coral)] text-white'
                    : 'bg-white hover:bg-[var(--poly-banana)]/50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-sm font-semibold text-[var(--poly-ink-muted)]">
            {battleMode === 'auto'
              ? 'Sim runs instantly — watch the replay.'
              : 'WASD to move, Space to attack. Crown marks your unit.'}
          </p>
        </section>

        {error ? (
          <p className="text-sm font-bold text-[var(--poly-coral-deep)]" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          disabled={busy || !canStart}
          onClick={start}
          className="rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-6 py-4 text-lg font-black shadow-[4px_4px_0_var(--poly-ink)] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_var(--poly-ink)] disabled:opacity-60"
        >
          {busy ? 'Starting…' : 'Start Battle'}
        </button>
      </div>
    </div>
  )
}
