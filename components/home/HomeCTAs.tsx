'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';

const primaryClass =
  'poly-cta-pulse inline-flex items-center justify-center rounded-2xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-7 py-3.5 text-base font-extrabold text-white shadow-[5px_5px_0_var(--poly-ink)] transition-transform hover:-translate-y-1 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]';

const secondaryClass =
  'inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-paper)] px-5 py-3 text-sm font-extrabold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]';

export function HomeCTAs() {
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const finish = () => setReady(true);
    if (useSavedCharactersStore.persist.hasHydrated()) {
      finish();
      return;
    }
    return useSavedCharactersStore.persist.onFinishHydration(finish);
  }, []);

  const hasRoster = ready && savedCharacters.length > 0;
  const count = savedCharacters.length;

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {hasRoster ? (
          <>
            <Link href="/select?mode=quick" className={primaryClass}>
              Jump in
            </Link>
            <Link href="/create" className={secondaryClass}>
              Create new
            </Link>
          </>
        ) : (
          <Link href="/create" className={primaryClass}>
            Create your PolyMe
          </Link>
        )}
        <Link href="/friends" className={secondaryClass}>
          Play with friends
        </Link>
      </div>
      {hasRoster ? (
        <p
          className="text-sm font-bold text-[var(--poly-ink-muted)] transition-opacity duration-300"
          style={{ opacity: ready ? 1 : 0 }}
        >
          {count} {count === 1 ? 'fighter' : 'fighters'} ready — pick yours and go
        </p>
      ) : null}
    </div>
  );
}
