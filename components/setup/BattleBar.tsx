'use client'

import { OddsGauge } from '@/components/setup/OddsGauge'

type BattleBarProps = {
  scenarioTitle: string
  arenaName: string
  cloneCount: number
  odds: number | undefined
  busy: boolean
  disabled: boolean
  error: string | null
  onStart: () => void
}

export function BattleBar({
  scenarioTitle,
  arenaName,
  cloneCount,
  odds,
  busy,
  disabled,
  error,
  onStart,
}: BattleBarProps) {
  return (
    <div className="sticky bottom-0 z-20 mt-2 border-t-[3px] border-[var(--poly-ink)] bg-[var(--poly-paper)]/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="hidden sm:block">
            <OddsGauge odds={odds} size="sm" announce={false} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-black leading-tight">
              {scenarioTitle}
            </p>
            <p className="truncate text-xs font-semibold text-[var(--poly-ink-muted)]">
              {arenaName} · ×{cloneCount} clones
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {error ? (
            <p
              className="max-w-[14rem] text-xs font-bold text-[var(--poly-coral-deep)] sm:max-w-xs"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          <button
            type="button"
            disabled={busy || disabled}
            onClick={onStart}
            className="poly-cta-pulse shrink-0 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-6 py-3.5 text-base font-black shadow-[4px_4px_0_var(--poly-ink)] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_var(--poly-ink)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Starting…' : 'Start Battle'}
          </button>
        </div>
      </div>
    </div>
  )
}
