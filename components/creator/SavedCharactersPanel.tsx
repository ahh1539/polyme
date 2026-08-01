'use client';

import { useState } from 'react';
import type { AvatarConfig } from '@/lib/avatar/types';
import { useAvatarStore } from '@/lib/store/avatar-store';
import {
  useSavedCharactersStore,
  type RosterSyncStatus,
} from '@/lib/store/saved-characters-store';

const rowButtonClass =
  'rounded-lg border-[2px] border-[var(--poly-ink)] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[var(--poly-ink)] transition-colors hover:bg-[var(--poly-ink)] hover:text-white';

const rowButtonActiveClass =
  'rounded-lg border-[2px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white';

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export type SavedCharactersPanelProps = {
  /** Roster slot currently loaded for editing (from Load or `?slot=`). */
  activeSlotId?: string | null;
  workingConfig?: AvatarConfig | null;
  onWorkingConfigChange?: (config: AvatarConfig) => void;
  onLoadSlot: (slotId: string) => void;
  onSaveActive: () => void;
  onSaveAsNew: () => void;
  onRename: (slotId: string, name: string) => void | Promise<void>;
  onDelete: (slotId: string) => void | Promise<void>;
  justSaved?: boolean;
  syncStatus?: RosterSyncStatus;
  syncError?: string | null;
  onRetrySync?: () => void;
};

export function SavedCharactersPanel({
  activeSlotId = null,
  workingConfig = null,
  onWorkingConfigChange,
  onLoadSlot,
  onSaveActive,
  onSaveAsNew,
  onRename,
  onDelete,
  justSaved = false,
  syncStatus = 'idle',
  syncError = null,
  onRetrySync,
}: SavedCharactersPanelProps) {
  const setQuick = useAvatarStore((s) => s.setQuick);
  const storedConfig = useAvatarStore((s) => s.config);
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const activeSlot = activeSlotId
    ? savedCharacters.find((s) => s.id === activeSlotId)
    : undefined;

  const activeConfig = workingConfig ?? storedConfig;
  const currentName = activeConfig.quick.name ?? '';

  const handleNameChange = (value: string) => {
    const name = value || undefined;
    if (workingConfig && onWorkingConfigChange) {
      onWorkingConfigChange({
        ...workingConfig,
        quick: { ...workingConfig.quick, name },
      });
      return;
    }
    setQuick({ name });
  };

  const startRename = (id: string, name: string) => {
    setRenamingId(id);
    setDraftName(name);
  };

  const commitRename = (id: string) => {
    void onRename(id, draftName);
    setRenamingId(null);
  };

  const handleDeleteClick = (id: string) => {
    if (confirmingDeleteId === id) {
      void onDelete(id);
      setConfirmingDeleteId(null);
    } else {
      setConfirmingDeleteId(id);
    }
  };

  return (
    <details className="group rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky-soft)]/60 shadow-[4px_4px_0_var(--poly-ink)] open:bg-white/70">
      <summary className="cursor-pointer list-none px-4 py-3 font-bold text-[var(--poly-ink)] marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm uppercase tracking-wide">
            Roster
            <span className="ml-2 font-medium text-[var(--poly-ink-muted)] normal-case tracking-normal">
              {savedCharacters.length} saved
              {activeSlot ? (
                <span className="ml-1.5 text-[var(--poly-coral-deep)]">
                  · editing {activeSlot.name}
                </span>
              ) : null}
            </span>
          </span>
          <span className="text-lg transition-transform group-open:rotate-180">
            ▾
          </span>
        </span>
      </summary>

      <div className="space-y-4 border-t-[3px] border-[var(--poly-ink)] px-4 py-4">
        {workingConfig ? (
          <p className="rounded-lg border-[2px] border-[var(--poly-ink)] bg-[var(--poly-mint)]/40 px-3 py-2 text-xs font-bold text-[var(--poly-ink)]">
            Saving stores the AI draft you&apos;re previewing.
          </p>
        ) : null}

        {syncStatus === 'syncing' ? (
          <p className="rounded-lg border-[2px] border-[var(--poly-ink)] bg-[var(--poly-banana)]/45 px-3 py-2 text-xs font-bold text-[var(--poly-ink)]">
            Linking your local roster to your account…
          </p>
        ) : null}
        {syncStatus === 'error' && syncError ? (
          <div className="flex flex-col gap-2 rounded-lg border-[2px] border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-[var(--poly-coral-deep)]">
              {syncError}
            </p>
            {onRetrySync ? (
              <button
                type="button"
                onClick={onRetrySync}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border-[2px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[var(--poly-ink)]"
              >
                Retry sync
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={currentName}
            onChange={(e) => handleNameChange(e.target.value)}
            maxLength={24}
            placeholder="Name this build…"
            className="flex-1 rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2 text-sm font-semibold text-[var(--poly-ink)] outline-none focus:border-[var(--poly-coral)]"
            aria-label="Roster save name"
          />
          {activeSlot ? (
            <button
              type="button"
              onClick={onSaveActive}
              disabled={syncStatus === 'syncing'}
              className="inline-flex items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-4 py-2 text-sm font-bold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)]"
            >
              {justSaved ? 'Saved!' : `Save ${activeSlot.name}`}
            </button>
          ) : null}
          <button
            type="button"
            onClick={onSaveAsNew}
            disabled={syncStatus === 'syncing'}
            className="inline-flex items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-4 py-2 text-sm font-bold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)]"
          >
            Save as new
          </button>
        </div>

        {savedCharacters.length === 0 ? (
          <p className="text-sm text-[var(--poly-ink-muted)]">
            No saved builds yet — save your current character to start a roster.
          </p>
        ) : (
          <ul className="space-y-2">
            {savedCharacters.map((slot) => {
              const isActive = slot.id === activeSlotId;
              return (
                <li
                  key={slot.id}
                  className={`flex flex-wrap items-center gap-2 rounded-xl border-[2px] px-3 py-2 ${
                    isActive
                      ? 'border-[var(--poly-coral)] bg-[var(--poly-coral)]/10'
                      : 'border-[var(--poly-ink)]/40 bg-white/80'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-[var(--poly-ink)]/40"
                      style={{ backgroundColor: slot.config.quick.outfitColor }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-[var(--poly-ink)]/40"
                      style={{ backgroundColor: slot.config.quick.skinTone }}
                    />
                  </span>

                  {renamingId === slot.id ? (
                    <input
                      type="text"
                      value={draftName}
                      autoFocus
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(slot.id);
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      className="min-w-0 flex-1 rounded-lg border-[2px] border-[var(--poly-ink)] px-2 py-1 text-sm font-semibold text-[var(--poly-ink)] outline-none"
                    />
                  ) : (
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--poly-ink)]">
                      {slot.name}
                      {isActive ? (
                        <span className="ml-2 text-[10px] font-black uppercase tracking-wide text-[var(--poly-coral-deep)]">
                          loaded
                        </span>
                      ) : null}
                    </span>
                  )}

                  <span className="text-xs text-[var(--poly-ink-muted)]">
                    {formatSavedAt(slot.savedAt)}
                  </span>

                  <span className="flex gap-1.5">
                    {renamingId === slot.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => commitRename(slot.id)}
                          className={rowButtonClass}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className={rowButtonClass}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onLoadSlot(slot.id)}
                          className={isActive ? rowButtonActiveClass : rowButtonClass}
                          disabled={isActive}
                        >
                          {isActive ? 'Loaded' : 'Load'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startRename(slot.id, slot.name)}
                          className={rowButtonClass}
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(slot.id)}
                          onBlur={() => setConfirmingDeleteId(null)}
                          className={rowButtonClass}
                        >
                          {confirmingDeleteId === slot.id ? 'Sure?' : 'Delete'}
                        </button>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}
