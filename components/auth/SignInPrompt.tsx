'use client';

import { useState } from 'react';
import { useAuth } from './AuthProvider';
import { PolyMark } from '@/components/brand/PolyMark';

export function SignInPrompt({
  heading = 'Save your PolyMe everywhere',
  body = 'Sign in with Google to keep your characters across browsers.',
  callbackUrl = '/create',
  compact = false,
}: {
  heading?: string;
  body?: string;
  callbackUrl?: string;
  compact?: boolean;
}) {
  const { status, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    try {
      await signInWithGoogle(callbackUrl);
    } catch {
      setError('Google sign-in could not be started. Please try again.');
    }
  };

  const unavailable = status === 'unavailable';
  const loading = status === 'loading';

  return (
    <div
      className={`rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/90 shadow-[4px_4px_0_var(--poly-ink)] ${
        compact ? 'p-3.5' : 'p-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] shadow-[2px_2px_0_var(--poly-ink)]">
          <PolyMark size={30} />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold text-[var(--poly-ink)]">
            {heading}
          </h3>
          <p className="mt-1 text-sm font-semibold leading-5 text-[var(--poly-ink-muted)]">
            {body}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSignIn}
        disabled={loading || unavailable}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-4 py-2.5 text-sm font-extrabold text-white shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
      >
        <span aria-hidden className="rounded bg-white px-1 text-xs font-black text-[var(--poly-coral)]">
          G
        </span>
        {loading ? 'Checking account…' : unavailable ? 'Account unavailable' : 'Continue with Google'}
      </button>

      {error ? (
        <p role="alert" className="mt-2 text-xs font-bold text-[var(--poly-coral-deep)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
