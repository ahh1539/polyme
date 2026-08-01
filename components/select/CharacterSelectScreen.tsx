'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CreatorPreview } from '@/components/creator/CreatorPreview';
import { CharacterCardPreview } from '@/components/select/CharacterCardPreview';
import { useCharacterActions } from '@/components/characters/useCharacterActions';
import {
  useSavedCharactersStore,
  type SavedCharacter,
} from '@/lib/store/saved-characters-store';

export type CharacterSelectScreenProps = {
  /** Denser layout for `?mode=quick` deep-links. */
  brief?: boolean;
};

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

const chipClass =
  'rounded-lg border-[2px] border-[var(--poly-ink)] bg-white px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[var(--poly-ink)] transition-colors hover:bg-[var(--poly-ink)] hover:text-white disabled:opacity-40';

export function CharacterSelectScreen({ brief = false }: CharacterSelectScreenProps) {
  const router = useRouter();
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const loadSlot = useSavedCharactersStore((s) => s.loadSlot);
  const { rename, remove, syncStatus, syncError, requestSync } = useCharacterActions();

  const [hydrated, setHydrated] = useState(false);
  const [selectedIdState, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const finish = () => setHydrated(true);
    if (useSavedCharactersStore.persist.hasHydrated()) {
      finish();
      return;
    }
    return useSavedCharactersStore.persist.onFinishHydration(finish);
  }, []);

  const selectedId =
    selectedIdState !== null &&
    savedCharacters.some((savedCharacter) => savedCharacter.id === selectedIdState)
      ? selectedIdState
      : hydrated
        ? (savedCharacters[0]?.id ?? null)
        : null;

  useEffect(() => {
    if (!hydrated || savedCharacters.length === 0) return;
    const stillValid =
      selectedIdState !== null &&
      savedCharacters.some((s) => s.id === selectedIdState);
    if (stillValid) return;
    const first = savedCharacters[0];
    loadSlot(first.id);
  }, [hydrated, loadSlot, savedCharacters, selectedIdState]);

  const selected: SavedCharacter | undefined = savedCharacters.find(
    (s) => s.id === selectedId,
  );

  const handleSelect = (id: string) => {
    loadSlot(id);
    setSelectedId(id);
    setConfirmingDeleteId(null);
    setEditingId(null);
  };

  const startRename = (slot: SavedCharacter) => {
    setEditingId(slot.id);
    setDraftName(slot.name);
    setConfirmingDeleteId(null);
  };

  const commitRename = async (id: string) => {
    setActionError(null);
    try {
      await rename(id, draftName);
      setEditingId(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not rename this character.',
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (confirmingDeleteId !== id) {
      setConfirmingDeleteId(id);
      return;
    }
    setActionError(null);
    try {
      await remove(id);
      setConfirmingDeleteId(null);
      if (selectedId === id) {
        setSelectedId(null);
      }
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not delete this character.',
      );
    }
  };

  const handleEdit = () => {
    if (!selectedId) return;
    loadSlot(selectedId);
    router.push(`/create?slot=${encodeURIComponent(selectedId)}`);
  };

  const handleContinue = () => {
    if (!selectedId) return;
    loadSlot(selectedId);
    router.push('/setup');
  };

  if (!hydrated) {
    return (
      <main className="relative min-h-full flex-1 overflow-hidden px-4 py-8 sm:px-6 sm:py-10">
        <Atmosphere />
        <div className="mx-auto flex w-full max-w-6xl items-center justify-center py-24">
          <p className="text-sm font-bold text-[var(--poly-ink-muted)]">
            Loading roster…
          </p>
        </div>
      </main>
    );
  }

  if (savedCharacters.length === 0) {
    return (
      <main className="relative min-h-full flex-1 overflow-hidden px-4 py-8 sm:px-6 sm:py-10">
        <Atmosphere />
        <div className="relative z-10 mx-auto flex w-full max-w-lg flex-col items-start gap-6 py-10 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            Character select
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--poly-ink)] sm:text-5xl">
            No fighters yet
          </h1>
          <p className="text-base font-semibold text-[var(--poly-ink-muted)]">
            Build your first blocky self, then come back to pick who jumps into
            battle.
          </p>
          <Link
            href="/create"
            className="poly-cta-pulse inline-flex items-center justify-center rounded-2xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-7 py-3.5 text-base font-extrabold text-white shadow-[5px_5px_0_var(--poly-ink)] transition-transform hover:-translate-y-1 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
          >
            Create your PolyMe
          </Link>
          <Link
            href="/"
            className="text-sm font-bold text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
          >
            ← Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-full flex-1 overflow-hidden px-4 pb-28 pt-8 sm:px-6 sm:pb-32 sm:pt-10">
      <Atmosphere />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-6 lg:gap-8">
        <header
          className={`flex flex-wrap items-end justify-between gap-4 ${
            brief ? 'gap-2' : ''
          }`}
        >
          <div className={brief ? 'space-y-0.5' : 'space-y-1'}>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
              Character select
            </p>
            <h1
              className={`font-display font-bold tracking-tight text-[var(--poly-ink)] ${
                brief
                  ? 'text-3xl sm:text-4xl'
                  : 'text-4xl sm:text-5xl'
              }`}
            >
              Pick your PolyMe
            </h1>
            {!brief ? (
              <p className="max-w-md text-sm font-semibold text-[var(--poly-ink-muted)]">
                Load a saved fighter, tweak them, or jump straight into setup.
              </p>
            ) : null}
          </div>
          <Link
            href="/create"
            className="inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-5 py-2.5 text-sm font-extrabold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
          >
            + Create new
          </Link>
        </header>

        {syncStatus === 'syncing' ? (
          <p className="rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)]/45 px-3 py-2 text-xs font-bold text-[var(--poly-ink)]">
            Linking your local roster to your account…
          </p>
        ) : null}
        {syncStatus === 'error' && syncError ? (
          <div className="flex flex-col gap-2 rounded-xl border-[3px] border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-[var(--poly-coral-deep)]">
              {syncError}
            </p>
            <button
              type="button"
              onClick={() => requestSync()}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border-[2px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[var(--poly-ink)]"
            >
              Retry sync
            </button>
          </div>
        ) : null}
        {actionError ? (
          <p role="alert" className="rounded-xl border-[3px] border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-3 py-2 text-xs font-bold text-[var(--poly-coral-deep)]">
            {actionError}
          </p>
        ) : null}

        <div
          className={`grid gap-6 lg:items-start ${
            brief
              ? 'lg:grid-cols-[minmax(240px,0.85fr)_minmax(280px,1.15fr)] lg:gap-5'
              : 'lg:grid-cols-[minmax(280px,0.95fr)_minmax(320px,1.05fr)] lg:gap-8'
          }`}
        >
          <aside className="space-y-4 lg:sticky lg:top-6">
            <CreatorPreview compact={brief} />

            {selected ? (
              <div className="rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-4 shadow-[4px_4px_0_var(--poly-ink)] backdrop-blur-sm">
                {editingId === selected.id ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={draftName}
                      autoFocus
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void commitRename(selected.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="min-w-0 flex-1 rounded-xl border-[3px] border-[var(--poly-ink)] px-3 py-2 text-sm font-bold text-[var(--poly-ink)] outline-none focus:border-[var(--poly-coral)]"
                      aria-label="Rename character"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void commitRename(selected.id)}
                        className={chipClass}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className={chipClass}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-2xl font-bold text-[var(--poly-ink)]">
                      {selected.name}
                    </h2>
                    <span className="text-xs font-semibold text-[var(--poly-ink-muted)]">
                      Saved {formatSavedAt(selected.savedAt)}
                    </span>
                  </div>
                )}

                {editingId !== selected.id ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startRename(selected)}
                      className={chipClass}
                    >
                      Rename
                    </button>
                    <button type="button" onClick={handleEdit} className={chipClass}>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(selected.id)}
                      onBlur={() => {
                        if (confirmingDeleteId === selected.id) {
                          setConfirmingDeleteId(null);
                        }
                      }}
                      className={`${chipClass} ${
                        confirmingDeleteId === selected.id
                          ? '!bg-[var(--poly-coral)] !text-white hover:!bg-[var(--poly-coral-deep)]'
                          : ''
                      }`}
                    >
                      {confirmingDeleteId === selected.id ? 'Sure?' : 'Delete'}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </aside>

          <section className="space-y-3">
            <p className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
              Roster · {savedCharacters.length}
            </p>
            <ul
              className={`grid gap-3 ${
                brief
                  ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'
                  : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
              }`}
            >
              {savedCharacters.map((slot, index) => {
                const isSelected = slot.id === selectedId;
                return (
                  <li
                    key={slot.id}
                    className="poly-fade-up"
                    style={{ animationDelay: `${Math.min(index, 8) * 0.05}s` }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(slot.id)}
                      className={`group flex w-full flex-col overflow-hidden rounded-2xl border-[3px] border-[var(--poly-ink)] text-left shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)] ${
                        isSelected
                          ? 'bg-[var(--poly-sky)]/35 ring-4 ring-[var(--poly-coral)] ring-offset-2 ring-offset-[var(--poly-paper)]'
                          : 'bg-white/90 hover:bg-[var(--poly-banana)]/30'
                      }`}
                      aria-pressed={isSelected}
                    >
                      <CharacterCardPreview
                        quick={slot.config.quick}
                        active={isSelected}
                        compact={brief}
                      />
                      <div className="flex items-center justify-between gap-2 border-t-[3px] border-[var(--poly-ink)] px-3 py-2.5">
                        <span className="min-w-0 truncate font-display text-base font-bold text-[var(--poly-ink)]">
                          {slot.name}
                        </span>
                        {isSelected ? (
                          <span className="shrink-0 rounded-md bg-[var(--poly-coral)] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                            Selected
                          </span>
                        ) : null}
                      </div>
                    </button>
                  </li>
                );
              })}

              <li
                className="poly-fade-up"
                style={{
                  animationDelay: `${Math.min(savedCharacters.length, 8) * 0.05}s`,
                }}
              >
                <Link
                  href="/create"
                  className={`flex h-full min-h-[10rem] flex-col items-center justify-center gap-2 rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] bg-white/50 px-4 py-6 text-center shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--poly-banana)]/40 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)] ${
                    brief ? 'min-h-[8.5rem]' : ''
                  }`}
                >
                  <span className="font-display text-3xl font-bold text-[var(--poly-ink)]">
                    +
                  </span>
                  <span className="text-sm font-extrabold text-[var(--poly-ink)]">
                    Create new
                  </span>
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-[3px] border-[var(--poly-ink)] bg-[color-mix(in_srgb,var(--poly-paper)_92%,transparent)] px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="text-sm font-bold text-[var(--poly-ink-muted)] underline-offset-2 hover:text-[var(--poly-ink)] hover:underline"
          >
            ← Home
          </Link>
          <button
            type="button"
            disabled={!selectedId}
            onClick={handleContinue}
            className="poly-cta-pulse inline-flex flex-1 items-center justify-center rounded-2xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-6 py-3.5 text-base font-extrabold text-white shadow-[5px_5px_0_var(--poly-ink)] transition-transform hover:-translate-y-1 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:flex-none sm:min-w-[14rem]"
          >
            Continue to setup →
          </button>
        </div>
      </div>
    </main>
  );
}

function Atmosphere() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_10%,#ffe8a3_0%,transparent_45%),radial-gradient(ellipse_at_90%_20%,#9ad7ff_0%,transparent_40%),radial-gradient(ellipse_at_50%_100%,#ffb4a2_0%,transparent_50%),linear-gradient(180deg,#fff8ef_0%,#eaf6ff_100%)]"
      />
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 -z-10 opacity-40"
      />
    </>
  );
}
