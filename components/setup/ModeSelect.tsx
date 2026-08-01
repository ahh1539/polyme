'use client'

import type { BattleMode } from '@/lib/store/battle-store'

const MODES: {
  id: BattleMode
  emoji: string
  title: string
  copy: string
}[] = [
  {
    id: 'auto',
    emoji: '🎬',
    title: 'Auto',
    copy: 'Sim runs instantly — watch the replay unfold.',
  },
  {
    id: 'hybrid',
    emoji: '🎮',
    title: 'Take Control',
    copy: 'WASD to move, Space to attack. Crown marks your unit.',
  },
]

type ModeSelectProps = {
  mode: BattleMode
  onSelect: (mode: BattleMode) => void
}

export function ModeSelect({ mode, onSelect }: ModeSelectProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {MODES.map((m) => {
        const selected = mode === m.id
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelect(m.id)}
            aria-pressed={selected}
            className={`flex items-center gap-3 rounded-2xl border-[3px] border-[var(--poly-ink)] p-4 text-left shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${
              selected
                ? 'bg-[var(--poly-coral)] text-white'
                : 'bg-white hover:bg-[var(--poly-banana)]/30'
            }`}
          >
            <span className="text-3xl" aria-hidden>
              {m.emoji}
            </span>
            <span>
              <span className="font-display block text-lg font-bold">
                {m.title}
              </span>
              <span
                className={`block text-xs font-semibold leading-snug ${
                  selected ? 'text-white/90' : 'text-[var(--poly-ink-muted)]'
                }`}
              >
                {m.copy}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
