'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * Fixed top-right gear → /settings. Hidden on battle (pause overlay handles sound).
 */
export function SettingsEntry() {
  const pathname = usePathname()
  if (pathname === '/battle' || pathname.startsWith('/battle/')) {
    return null
  }

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-40 sm:right-6 sm:top-6">
      <Link
        href="/settings"
        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] text-xl shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        aria-label="Settings"
        title="Settings"
      >
        ⚙
      </Link>
    </div>
  )
}
