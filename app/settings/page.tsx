import Link from 'next/link'
import { AccountPanel } from '@/components/auth/AccountPanel'
import { SoundSettings } from '@/components/settings/SoundSettings'

export default function SettingsPage() {
  return (
    <main className="relative min-h-full flex-1 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,#ffd84d_0%,transparent_42%),radial-gradient(ellipse_at_85%_15%,#3db8ff_0%,transparent_38%),radial-gradient(ellipse_at_50%_110%,#ff6b5b_0%,transparent_48%),linear-gradient(165deg,#fff8ef_0%,#eaf6ff_55%,#ffe8df_100%)]"
      />
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 opacity-30"
      />

      <div className="relative z-10 mx-auto w-full max-w-lg px-6 py-10 sm:px-8 sm:py-14">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
          PolyMe
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-tight text-[var(--poly-ink)] sm:text-5xl">
          Settings
        </h1>
        <p className="mt-2 text-sm font-semibold text-[var(--poly-ink-muted)]">
          Tweak the vibes. More knobs coming later.
        </p>

        <nav className="mt-5 flex flex-wrap gap-3 text-sm font-bold">
          <Link
            href="/"
            className="text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
          >
            Home
          </Link>
          <span className="text-[var(--poly-ink-muted)]">·</span>
          <Link
            href="/create"
            className="text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
          >
            Create
          </Link>
          <span className="text-[var(--poly-ink-muted)]">·</span>
          <Link
            href="/setup"
            className="text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
          >
            Setup
          </Link>
        </nav>

        <section className="mt-8 space-y-5">
          <AccountPanel />
          <SoundSettings />

          <div className="rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)]/40 bg-white/70 p-4 shadow-[3px_3px_0_rgba(28,36,48,0.12)]">
            <h3 className="font-display text-lg font-bold text-[var(--poly-ink)]">
              More settings
            </h3>
            <p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">
              Coming soon — accessibility, graphics, and challenge prefs will live
              here.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
