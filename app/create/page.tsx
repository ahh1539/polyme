'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CharacterCreator } from '@/components/creator/CharacterCreator';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';

function CreatePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slotParam = searchParams.get('slot');
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const loadSlot = useSavedCharactersStore((s) => s.loadSlot);
  const [hydrated, setHydrated] = useState(() =>
    useSavedCharactersStore.persist.hasHydrated(),
  );

  useEffect(() => {
    if (useSavedCharactersStore.persist.hasHydrated()) return;
    return useSavedCharactersStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
  }, []);

  const editingSlotId =
    hydrated &&
    slotParam &&
    savedCharacters.some((savedCharacter) => savedCharacter.id === slotParam)
      ? slotParam
      : null;

  useEffect(() => {
    if (!hydrated || !slotParam) return;
    if (!savedCharacters.some((savedCharacter) => savedCharacter.id === slotParam)) {
      return;
    }
    loadSlot(slotParam);
  }, [hydrated, loadSlot, savedCharacters, slotParam]);

  return (
    <main className="relative min-h-full flex-1 overflow-hidden px-4 py-8 sm:px-6 sm:py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_10%,#ffe8a3_0%,transparent_45%),radial-gradient(ellipse_at_90%_20%,#9ad7ff_0%,transparent_40%),radial-gradient(ellipse_at_50%_100%,#ffb4a2_0%,transparent_50%),linear-gradient(180deg,#fff8ef_0%,#eaf6ff_100%)]"
      />
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 -z-10 opacity-40"
      />
      <CharacterCreator
        editingSlotId={editingSlotId}
        onContinue={() => router.push('/setup')}
      />
    </main>
  );
}

export default function CreatePage() {
  return (
    <Suspense
      fallback={
        <main className="relative min-h-full flex-1 px-4 py-8 sm:px-6 sm:py-10">
          <p className="text-sm font-bold text-[var(--poly-ink-muted)]">
            Loading creator…
          </p>
        </main>
      }
    >
      <CreatePageInner />
    </Suspense>
  );
}
