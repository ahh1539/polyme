'use client'

import { SoundSettings } from '@/components/settings/SoundSettings'
import { AudioManager } from '@/lib/audio/manager'

type BattlePauseOverlayProps = {
  open: boolean
  onResume: () => void
  onQuit: () => void
}

/**
 * In-battle pause modal: sound settings + resume / quit. Keeps battle mounted.
 */
export function BattlePauseOverlay({
  open,
  onResume,
  onQuit,
}: BattlePauseOverlayProps) {
  if (!open) return null

  const click = () => {
    AudioManager.unlock()
    AudioManager.playSfx('uiClick')
  }

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-pause-title"
    >
      <div className="w-full max-w-sm rounded-3xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-paper)] p-5 text-[var(--poly-ink)] shadow-[8px_8px_0_#000] sm:p-6">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
          Battle
        </p>
        <h2
          id="battle-pause-title"
          className="mt-1 font-display text-3xl font-bold tracking-tight"
        >
          Paused
        </h2>
        <p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">
          Adjust sound or bail out. Sim stays frozen.
        </p>

        <div className="mt-5">
          <SoundSettings compact />
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              click()
              onResume()
            }}
            className="rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-mint)] px-4 py-3 text-base font-black shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={() => {
              click()
              onQuit()
            }}
            className="rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white px-4 py-3 text-sm font-black shadow-[3px_3px_0_var(--poly-ink)] transition hover:bg-[var(--poly-sky-soft)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Quit to Setup
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] font-bold uppercase tracking-wider text-[var(--poly-ink-muted)]">
          Esc toggles pause
        </p>
      </div>
    </div>
  )
}
