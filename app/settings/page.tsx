'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSettingsUiStore } from '@/lib/store/settings-ui-store'

/**
 * Deep link / OAuth return: open the settings modal, then land on home.
 */
export default function SettingsPage() {
  const router = useRouter()
  const openSettings = useSettingsUiStore((state) => state.openSettings)

  useEffect(() => {
    openSettings()
    router.replace('/')
  }, [openSettings, router])

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-[var(--poly-paper)] p-6 text-[var(--poly-ink)]">
      <p className="text-sm font-bold text-[var(--poly-ink-muted)]">
        Opening settings…
      </p>
    </main>
  )
}
