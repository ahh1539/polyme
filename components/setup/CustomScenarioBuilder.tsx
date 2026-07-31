'use client'

import {
  ENEMY_CATALOG,
  totalCustomEnemyCount,
  type CustomEnemyPick,
  type EnemyKindId,
} from '@/lib/scenarios'
import { estimateMeLOFromCombatAttrs } from '@/lib/avatar'

type CustomScenarioBuilderProps = {
  picks: CustomEnemyPick[]
  onToggle: (kind: EnemyKindId, defaultCount: number) => void
  onSetCount: (kind: EnemyKindId, count: number) => void
}

export function CustomScenarioBuilder({
  picks,
  onToggle,
  onSetCount,
}: CustomScenarioBuilderProps) {
  const byKind = new Map(picks.map((p) => [p.kind, p.count]))
  const total = totalCustomEnemyCount(picks)

  return (
    <div className="space-y-4 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/80 p-4 shadow-[3px_3px_0_var(--poly-ink)]">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
            Enemy roster
          </h3>
          <p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">
            Tap to add types, then dial the counts. Mix freely.
          </p>
        </div>
        <span className="shrink-0 font-display text-xl font-bold tabular-nums">
          {total} foe{total === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {ENEMY_CATALOG.map((entry) => {
          const selected = byKind.has(entry.kind)
          const count = byKind.get(entry.kind) ?? entry.defaultCount
          return (
            <div
              key={entry.kind}
              className={`rounded-xl border-[3px] border-[var(--poly-ink)] p-3 transition ${
                selected
                  ? 'bg-[var(--poly-sky)]/70'
                  : 'bg-white hover:bg-[var(--poly-banana)]/30'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggle(entry.kind, entry.defaultCount)}
                className="flex w-full items-center gap-3 text-left"
                aria-pressed={selected}
              >
                <span className="text-2xl" aria-hidden>
                  {entry.emoji}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-black">{entry.label}</span>
                  <span className="block text-[11px] font-semibold text-[var(--poly-ink-muted)]">
                    HP {entry.hp} · PWR {entry.attrs.power} · MeLO{' '}
                    {estimateMeLOFromCombatAttrs(entry.attrs)}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                    selected
                      ? 'bg-[var(--poly-ink)] text-white'
                      : 'bg-white/80 text-[var(--poly-ink-muted)]'
                  }`}
                >
                  {selected ? 'On' : 'Off'}
                </span>
              </button>

              {selected ? (
                <div className="mt-3 space-y-1 border-t-2 border-[var(--poly-ink)]/15 pt-3">
                  <div className="flex items-center justify-between text-xs font-black uppercase tracking-wide">
                    <span>Count</span>
                    <span className="font-display text-lg font-bold tabular-nums normal-case tracking-normal">
                      {count}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={entry.countMax}
                    value={count}
                    onChange={(e) =>
                      onSetCount(entry.kind, Number(e.target.value))
                    }
                    className="w-full accent-[var(--poly-coral)]"
                  />
                  <p className="text-[10px] font-semibold text-[var(--poly-ink-muted)]">
                    1–{entry.countMax}
                  </p>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {total < 1 ? (
        <p
          className="text-sm font-bold text-[var(--poly-coral-deep)]"
          role="status"
        >
          Select at least one enemy type to launch.
        </p>
      ) : null}
    </div>
  )
}
