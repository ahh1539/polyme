'use client'

import type { ArenaDef, ArenaId } from '@/lib/arenas/types'

type ArenaPickerProps = {
  arenas: ArenaDef[]
  arenaId: ArenaId
  onSelect: (id: ArenaId) => void
  /** Scenario's bestArenaBadge (e.g. "Best on Plains"); "DIY" never matches an arena. */
  recommendedBadge?: string
}

function isRecommended(arena: ArenaDef, badge?: string): boolean {
  if (!badge) return false
  const shortName = arena.name.replace(/^The\s+/, '')
  return badge.includes(shortName)
}

function modifierPill(label: string, mult: number) {
  const pct = Math.round((mult - 1) * 100)
  const neutral = pct === 0
  return (
    <span
      key={label}
      className={`rounded-full border-2 border-[var(--poly-ink)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
        neutral
          ? 'bg-white/70 text-[var(--poly-ink-muted)]'
          : 'bg-[var(--poly-coral)] text-white'
      }`}
    >
      {label} {neutral ? '·' : pct > 0 ? `+${pct}%` : `${pct}%`}
    </span>
  )
}

export function ArenaPicker({
  arenas,
  arenaId,
  onSelect,
  recommendedBadge,
}: ArenaPickerProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {arenas.map((a) => {
        const selected = a.id === arenaId
        const recommended = isRecommended(a, recommendedBadge)
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => onSelect(a.id)}
            aria-pressed={selected}
            className={`group relative overflow-hidden rounded-2xl border-[3px] border-[var(--poly-ink)] text-left shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${
              selected ? 'ring-4 ring-[var(--poly-sky)]' : ''
            }`}
          >
            {recommended ? (
              <span className="absolute right-2 top-2 z-10 rounded-full bg-[var(--poly-banana)] px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
                Recommended
              </span>
            ) : null}

            <div
              className="relative flex h-20 items-end justify-center overflow-hidden"
              style={{
                background: `linear-gradient(180deg, ${a.skyColor} 0%, ${a.fogColor} 65%, ${a.groundColor} 65%, ${a.groundColor} 100%)`,
              }}
            >
              <span
                className="mb-1 text-4xl drop-shadow-[2px_2px_0_rgba(0,0,0,0.25)] transition group-hover:scale-110"
                aria-hidden
              >
                {a.thumbnailEmoji}
              </span>
            </div>

            <div
              className={`space-y-1.5 p-3 ${selected ? 'bg-[var(--poly-sky)]/15' : 'bg-white'}`}
            >
              <p className="font-display text-base font-bold leading-tight">
                {a.name}
              </p>
              <p className="text-xs font-semibold leading-snug text-[var(--poly-ink-muted)]">
                {a.description}
              </p>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {modifierPill('Speed', a.modifiers.speedMult)}
                {modifierPill('Chaos', a.modifiers.chaosMult)}
                {modifierPill('Pile-on', a.modifiers.pileOnBonus)}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
