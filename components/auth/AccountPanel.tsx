'use client'

import { useState } from 'react'
import { SignInPrompt } from './SignInPrompt'
import { useAuth } from './AuthProvider'
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store'

function syncBadge(status: string): { label: string; className: string } {
  switch (status) {
    case 'synced':
      return {
        label: 'Synced',
        className: 'bg-[var(--poly-sky)]',
      }
    case 'syncing':
      return {
        label: 'Syncing',
        className: 'bg-[var(--poly-banana)]',
      }
    case 'error':
      return {
        label: 'Sync error',
        className: 'bg-[var(--poly-coral)] text-white',
      }
    default:
      return {
        label: 'Signed in',
        className: 'bg-[var(--poly-mint)]',
      }
  }
}

export function AccountPanel() {
  const { status, user, signOut } = useAuth()
  const syncStatus = useSavedCharactersStore((state) => state.syncStatus)
  const syncError = useSavedCharactersStore((state) => state.syncError)
  const requestSync = useSavedCharactersStore((state) => state.requestSync)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (status === 'signed-out' || status === 'loading' || status === 'unavailable') {
    return (
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
              Account
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--poly-ink)]">
              Optional sign-in
            </h2>
          </div>
          <span className="rounded-full border-2 border-[var(--poly-ink)] bg-[var(--poly-mint)] px-2 py-1 text-[10px] font-black uppercase tracking-wide">
            Guest friendly
          </span>
        </div>
        <SignInPrompt
          compact
          heading="Keep your roster in the cloud"
          body="Manual building and local saves work as a guest. Sign in when you want your characters on another browser."
          callbackUrl="/settings"
        />
      </section>
    )
  }

  if (!user) return null

  const initial = user.name.trim().charAt(0).toUpperCase() || 'P'
  const badge = syncBadge(syncStatus)
  const handleSignOut = async () => {
    setError(null)
    setIsSigningOut(true)
    try {
      await signOut()
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
            Account
          </p>
          <h2 className="font-display text-2xl font-bold text-[var(--poly-ink)]">
            Your cloud roster
          </h2>
        </div>
        <span
          className={`rounded-full border-2 border-[var(--poly-ink)] px-2 py-1 text-[10px] font-black uppercase tracking-wide ${badge.className}`}
        >
          {badge.label}
        </span>
      </div>
      <div className="flex flex-col gap-4 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/90 p-4 shadow-[4px_4px_0_var(--poly-ink)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt=""
              className="size-11 rounded-xl border-[3px] border-[var(--poly-ink)] object-cover"
            />
          ) : (
            <span className="grid size-11 place-items-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] font-display text-xl font-bold">
              {initial}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-bold text-[var(--poly-ink)]">
              {user.name}
            </p>
            <p className="truncate text-sm font-semibold text-[var(--poly-ink-muted)]">
              {user.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {syncStatus === 'error' ? (
            <button
              type="button"
              onClick={() => requestSync()}
              className="rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-4 py-2 text-sm font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5"
            >
              Retry sync
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-paper)] px-4 py-2 text-sm font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSigningOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
      {syncError ? (
        <p role="alert" className="mt-2 text-xs font-bold text-[var(--poly-coral-deep)]">
          {syncError}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-xs font-bold text-[var(--poly-coral-deep)]">
          {error}
        </p>
      ) : null}
    </section>
  )
}
