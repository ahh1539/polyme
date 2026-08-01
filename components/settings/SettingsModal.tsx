'use client'

import { useEffect } from 'react'
import { AccountPanel } from '@/components/auth/AccountPanel'
import { SoundSettings } from '@/components/settings/SoundSettings'
import { AudioManager } from '@/lib/audio/manager'
import { useSettingsUiStore } from '@/lib/store/settings-ui-store'

/**
 * App-wide settings dialog. Dismiss via Close, backdrop, or Escape.
 */
export function SettingsModal() {
  const open = useSettingsUiStore((state) => state.open)
  const closeSettings = useSettingsUiStore((state) => state.closeSettings)

  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat) return
      event.preventDefault()
      event.stopPropagation()
      closeSettings()
    }

    // Capture so battle Esc-to-pause does not also fire.
    window.addEventListener('keydown', onKey, true)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = previousOverflow
    }
  }, [open, closeSettings])

  if (!open) return null

  const click = () => {
    AudioManager.unlock()
    AudioManager.playSfx('uiClick')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--poly-ink)]/55 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={() => {
        click()
        closeSettings()
      }}
    >
      <div
        className="max-h-[min(92dvh,40rem)] w-full max-w-lg overflow-y-auto rounded-3xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-paper)] p-5 text-[var(--poly-ink)] shadow-[8px_8px_0_#000] sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
              PolyMe
            </p>
            <h2
              id="settings-modal-title"
              className="mt-1 font-display text-3xl font-bold tracking-tight"
            >
              Settings
            </h2>
            <p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">
              Account, sound, and vibes. Esc or backdrop closes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              click()
              closeSettings()
            }}
            className="rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-1.5 text-sm font-black uppercase tracking-wide shadow-[2px_2px_0_var(--poly-ink)] transition hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            aria-label="Close settings"
          >
            Close
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <AccountPanel />
          <SoundSettings compact />

          <div className="rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)]/40 bg-white/70 p-4 shadow-[3px_3px_0_rgba(28,36,48,0.12)]">
            <h3 className="font-display text-lg font-bold text-[var(--poly-ink)]">
              More settings
            </h3>
            <p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">
              Coming soon — accessibility, graphics, and challenge prefs will live
              here.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
