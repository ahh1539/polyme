'use client'

import { useMemo, useState } from 'react'
import {
  CUSTOM_SCENARIO,
  DUEL_SCENARIO,
  FEATURED_SCENARIO_IDS,
  listScenarios,
  type ScenarioDef,
} from '@/lib/scenarios'
type ScenarioPickerProps = {
  scenarioId: string
  onSelect: (id: string) => void
  /** Pre-fight odds at each scenario's default arena/clone count, for a quick-glance chip. */
  oddsByScenario: Record<string, number>
}

function OddsChip({ odds }: { odds: number | undefined }) {
  if (odds == null) return null
  const pct = Math.round(odds * 100)
  return (
    <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black tabular-nums text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
      {pct}% odds
    </span>
  )
}

function ScenarioCard({
  scenario,
  selected,
  odds,
  onSelect,
}: {
  scenario: ScenarioDef
  selected: boolean
  odds: number | undefined
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-2xl border-[3px] border-[var(--poly-ink)] p-4 text-left shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${
        selected
          ? 'bg-[var(--poly-sky)]'
          : 'bg-white hover:bg-[var(--poly-banana)]/40'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-base font-bold leading-tight">
          {scenario.title}
        </h3>
        {scenario.bestArenaBadge ? (
          <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide">
            {scenario.bestArenaBadge}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-sm font-medium text-[var(--poly-ink-muted)]">
        {scenario.blurb}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <OddsChip odds={odds} />
        {scenario.tips && scenario.tips.length > 0 ? (
          <span className="min-w-0 truncate text-[11px] font-semibold text-[var(--poly-ink-muted)]">
            💡 {scenario.tips[0]}
          </span>
        ) : null}
      </div>
    </button>
  )
}

export function ScenarioPicker({
  scenarioId,
  onSelect,
  oddsByScenario,
}: ScenarioPickerProps) {
  const scenarios = useMemo(() => listScenarios(), [])
  const featuredIds = useMemo(() => new Set<string>(FEATURED_SCENARIO_IDS), [])

  const featured = useMemo(
    () =>
      FEATURED_SCENARIO_IDS.map((id) => scenarios.find((s) => s.id === id)).filter(
        (s): s is ScenarioDef => Boolean(s),
      ),
    [scenarios],
  )

  const more = useMemo(
    () => scenarios.filter((s) => !featuredIds.has(s.id)),
    [scenarios, featuredIds],
  )

  const moreContainsSelected = more.some((s) => s.id === scenarioId)
  const [moreOpen, setMoreOpen] = useState(moreContainsSelected)
  const customSelected = scenarioId === CUSTOM_SCENARIO.id
  const duelSelected = scenarioId === DUEL_SCENARIO.id

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {featured.map((s) => (
          <ScenarioCard
            key={s.id}
            scenario={s}
            selected={s.id === scenarioId}
            odds={oddsByScenario[s.id]}
            onSelect={() => onSelect(s.id)}
          />
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelect(DUEL_SCENARIO.id)}
          className={`w-full rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] p-4 text-left shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${
            duelSelected
              ? 'border-solid bg-[var(--poly-sky)]/30'
              : 'bg-white/70 hover:bg-[var(--poly-banana)]/40'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold">
                {DUEL_SCENARIO.title}
              </h3>
              <p className="mt-1 text-sm font-medium text-[var(--poly-ink-muted)]">
                {DUEL_SCENARIO.blurb}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide">
              Roster
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelect(CUSTOM_SCENARIO.id)}
          className={`w-full rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] p-4 text-left shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${
            customSelected
              ? 'border-solid bg-[var(--poly-coral)]/20'
              : 'bg-white/70 hover:bg-[var(--poly-banana)]/40'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold">
                <span aria-hidden>🧪</span> {CUSTOM_SCENARIO.title}
              </h3>
              <p className="mt-1 text-sm font-medium text-[var(--poly-ink-muted)]">
                {CUSTOM_SCENARIO.blurb}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide">
              DIY
            </span>
          </div>
        </button>
      </div>

      {more.length > 0 ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            className="flex w-full items-center justify-between rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-4 py-2.5 text-sm font-black shadow-[2px_2px_0_var(--poly-ink)] transition hover:bg-[var(--poly-banana)]/40"
            aria-expanded={moreOpen}
          >
            <span>More scenarios</span>
            <span aria-hidden className="tabular-nums">
              {moreOpen ? '▴' : '▾'} {more.length}
            </span>
          </button>
          {moreOpen ? (
            <div className="grid max-h-72 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
              {more.map((s) => (
                <ScenarioCard
                  key={s.id}
                  scenario={s}
                  selected={s.id === scenarioId}
                  odds={oddsByScenario[s.id]}
                  onSelect={() => onSelect(s.id)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
