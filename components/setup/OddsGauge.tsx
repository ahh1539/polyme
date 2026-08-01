'use client'

import { useId } from 'react'

/** Semicircle path length for r=80 (π × 80) — matches MeLODial's arc math. */
const ARC_LEN = Math.PI * 80

function needleAngle(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return -180 + clamped * 180
}

/** Jokey odds label — mirrors the MeLO label's tone, never phrased as a guarantee. */
export function oddsLabel(odds: number): string {
  if (odds >= 0.85) return 'curb-stomp incoming'
  if (odds >= 0.65) return 'you’re favored'
  if (odds >= 0.45) return 'coin flip energy'
  if (odds >= 0.25) return 'underdog arc'
  return 'bring backup'
}

export type OddsGaugeProps = {
  /** 0–1 win probability from estimateOdds; undefined while unresolved. */
  odds: number | undefined
  size?: 'md' | 'sm'
  /** Set false for a secondary/duplicate gauge on screen (e.g. the sticky bar) to avoid double screen-reader announcements. */
  announce?: boolean
}

export function OddsGauge({ odds, size = 'md', announce = true }: OddsGaugeProps) {
  const gradId = useId()
  const t = odds ?? 0.5
  const angle = needleAngle(t)
  const pct = odds != null ? Math.round(odds * 100) : null
  const dims = size === 'sm' ? 'h-[3.6rem] w-[6.2rem]' : 'h-[4.5rem] w-[7.5rem] sm:h-[5rem] sm:w-[8.5rem]'

  return (
    <div
      className="flex items-end gap-3"
      aria-live={announce ? 'polite' : undefined}
      aria-hidden={announce ? undefined : true}
      aria-label={
        announce
          ? pct != null
            ? `Pre-fight odds ${pct} percent, ${oddsLabel(t)}`
            : 'Pre-fight odds unavailable'
          : undefined
      }
    >
      <div className={`relative shrink-0 ${dims}`}>
        <svg viewBox="0 0 200 120" className="h-full w-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--poly-coral)" />
              <stop offset="55%" stopColor="var(--poly-banana)" />
              <stop offset="100%" stopColor="var(--poly-mint)" />
            </linearGradient>
          </defs>
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="var(--poly-ink)"
            strokeWidth="14"
            strokeLinecap="round"
            opacity="0.12"
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${t * ARC_LEN} ${ARC_LEN}`}
            style={{ transition: 'stroke-dasharray 0.45s ease-out' }}
          />
          <g
            style={{
              transform: `translate(100px, 100px) rotate(${angle}deg)`,
              transition: 'transform 0.45s ease-out',
            }}
          >
            <polygon points="0,-6 58,0 0,6" fill="var(--poly-ink)" />
            <circle r="9" fill="var(--poly-sky)" stroke="var(--poly-ink)" strokeWidth="3" />
          </g>
        </svg>
      </div>
      <div className="min-w-0 pb-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
          Pre-fight odds
        </p>
        <p
          key={pct ?? -1}
          className="font-display text-2xl font-bold leading-none tabular-nums text-[var(--poly-ink)] melo-score-pop sm:text-3xl"
        >
          {pct != null ? `${pct}%` : '—'}
        </p>
        <p className="mt-1 inline-block max-w-[10rem] truncate rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold leading-snug text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
          {pct != null ? oddsLabel(t) : 'dial it in'}
        </p>
      </div>
    </div>
  )
}
