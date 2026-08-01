'use client'

import { CreatorPreview } from '@/components/creator/CreatorPreview'
import type { AvatarConfig } from '@/lib/avatar/types'
import type { CombatAttrs } from '@/lib/sim/types'
import { EnemyPreview } from '@/components/setup/EnemyPreview'
import { OddsGauge } from '@/components/setup/OddsGauge'

export type MatchupEnemy = {
  kind: string
  emoji: string
  label: string
  count: number
  hp: number
  attrs: CombatAttrs
}

export type MatchupOpponent = {
  config: AvatarConfig
  name: string
  cloneCount: number
  meloScore: number
  meloLabel: string
}

export type MatchupHeroProps = {
  scenarioTitle: string
  scenarioBlurb: string
  tips?: string[]
  cloneCount: number
  meloScore: number
  meloLabel: string
  odds: number | undefined
  enemies: MatchupEnemy[]
  /** When set, shows a character preview instead of catalog enemies. */
  opponent?: MatchupOpponent | null
  /** Character Duel with no opponent picked yet. */
  duelMode?: boolean
}

export function MatchupHero({
  scenarioTitle,
  scenarioBlurb,
  tips,
  cloneCount,
  meloScore,
  meloLabel,
  odds,
  enemies,
  opponent,
  duelMode = false,
}: MatchupHeroProps) {
  const showOpponent = opponent != null

  return (
    <div className="relative overflow-hidden rounded-[2rem] border-[4px] border-[var(--poly-ink)] bg-[linear-gradient(165deg,#e8f6ff_0%,#fff6d6_55%,#ffe0d6_100%)] p-4 shadow-[6px_6px_0_var(--poly-ink)] sm:p-6">
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 opacity-40"
      />

      <div className="relative grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-start sm:gap-3">
        {/* You */}
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            Your roster
          </p>
          <div className="mx-auto max-w-[220px] sm:mx-0">
            <CreatorPreview compact />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[var(--poly-sky)] px-2.5 py-1 text-xs font-black text-white shadow-[2px_2px_0_var(--poly-ink)]">
              ×{cloneCount} clones
            </span>
            <span
              key={meloScore}
              className="melo-score-pop rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]"
            >
              MeLO {meloScore} · {meloLabel}
            </span>
          </div>
        </div>

        {/* VS badge */}
        <div className="flex justify-center py-1 sm:self-center sm:py-0">
          <div className="poly-wiggle flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)] shadow-[3px_3px_0_var(--poly-ink)] sm:h-20 sm:w-20">
            <span className="font-display text-xl font-bold text-white sm:text-2xl">
              VS
            </span>
          </div>
        </div>

        {/* Them */}
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)] sm:text-right">
            {duelMode || showOpponent ? 'Opponent' : 'The enemy'}
          </p>
          {showOpponent ? (
            <>
              <div className="mx-auto max-w-[220px] sm:mx-0 sm:ml-auto">
                <CreatorPreview compact config={opponent.config} />
              </div>
              <div className="flex flex-wrap gap-1.5 sm:justify-end">
                <span className="rounded-full bg-[var(--poly-coral)] px-2.5 py-1 text-xs font-black text-white shadow-[2px_2px_0_var(--poly-ink)]">
                  ×{opponent.cloneCount} clones
                </span>
                <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
                  {opponent.name}
                </span>
                <span
                  key={opponent.meloScore}
                  className="melo-score-pop rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]"
                >
                  MeLO {opponent.meloScore} · {opponent.meloLabel}
                </span>
              </div>
            </>
          ) : enemies.length > 0 ? (
            <>
              <div className="mx-auto max-w-[220px] sm:mx-0 sm:ml-auto">
                <EnemyPreview kinds={[...new Set(enemies.map((e) => e.kind))]} />
              </div>
              <div className="flex flex-wrap gap-1.5 sm:justify-end">
                {enemies.map((e, i) => (
                  <span
                    key={`${e.kind}-${i}`}
                    className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]"
                  >
                    {e.emoji} {e.label} ×{e.count} · HP {e.hp}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] bg-white/70 px-3 py-2 text-sm font-bold text-[var(--poly-ink-muted)] sm:text-right">
              {duelMode ? 'Pick an opponent below ↓' : 'Pick your chaos below ↓'}
            </p>
          )}
        </div>
      </div>

      <div className="relative mt-4 space-y-1">
        <h2 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
          {scenarioTitle}
        </h2>
        <p className="text-sm font-semibold text-[var(--poly-ink-muted)]">
          {scenarioBlurb}
        </p>
      </div>

      <div className="relative mt-4 flex flex-col gap-4 border-t-[3px] border-[var(--poly-ink)]/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <OddsGauge odds={odds} />
        {tips && tips.length > 0 ? (
          <div className="max-w-sm rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)]/30 px-3 py-2 shadow-[2px_2px_0_var(--poly-ink)]">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
              Battle intel
            </p>
            <ul className="mt-1 space-y-0.5">
              {tips.slice(0, 2).map((tip) => (
                <li key={tip} className="text-xs font-semibold leading-snug">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  )
}
