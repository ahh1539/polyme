'use client'

import { AudioManager } from '@/lib/audio/manager'
import { useSettingsUiStore } from '@/lib/store/settings-ui-store'

/**
 * Fixed top-right gear that opens the dismissible settings modal.
 */
export function SettingsEntry() {
  const open = useSettingsUiStore((state) => state.open)
  const openSettings = useSettingsUiStore((state) => state.openSettings)

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-40 sm:right-6 sm:top-6">
      <button
        type="button"
        onClick={() => {
          AudioManager.unlock()
          AudioManager.playSfx('uiClick')
          openSettings()
        }}
        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] transition hover:-translate-y-0.5 active:translate-y-0"
        aria-label="Settings"
        title="Settings"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
          <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.59.22-1.14.53-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.64.22l2.39-.96c.49.41 1.04.72 1.63.94l.36 2.54c.05.24.25.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.59-.22 1.14-.53 1.63-.94l2.39.96c.24.1.51 0 .64-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7Z" />
        </svg>
      </button>
    </div>
  )
}
