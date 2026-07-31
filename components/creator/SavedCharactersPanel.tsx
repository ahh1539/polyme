'use client';

import { useState } from 'react';
import type { AvatarConfig } from '@/lib/avatar/types';
import { useAvatarStore } from '@/lib/store/avatar-store';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';

const rowButtonClass =
  'rounded-lg border-[2px] border-[var(--poly-ink)] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[var(--poly-ink)] transition-colors hover:bg-[var(--poly-ink)] hover:text-white';

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export type SavedCharactersPanelProps = {
  /** Highlight + enable “update this slot” when creator opened with `?slot=`. */
  editingSlotId?: string | null;
  /**
   * When set (e.g. pending AI draft), roster save/name use this config
   * instead of the avatar store — so what you see is what gets saved.
   */
  workingConfig?: AvatarConfig | null;
  onWorkingConfigChange?: (config: AvatarConfig) => void;
  /** After a roster write that used workingConfig — parent should apply + clear draft. */
  onCommitWorkingConfig?: (config: AvatarConfig) => void;
  /** Discard pending working config without applying (e.g. loading another slot). */
  onClearWorkingConfig?: () => void;
};

export function SavedCharactersPanel({
  editingSlotId = null,
  workingConfig = null,
  onWorkingConfigChange,
  onCommitWorkingConfig,
  onClearWorkingConfig,
}: SavedCharactersPanelProps) {
  const storedName = useAvatarStore((s) => s.config.quick.name) ?? '';
  const setQuick = useAvatarStore((s) => s.setQuick);
  const setConfig = useAvatarStore((s) => s.setConfig);
  const storedConfig = useAvatarStore((s) => s.config);
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const saveCurrentAsNew = useSavedCharactersStore((s) => s.saveCurrentAsNew);
  const updateSlot = useSavedCharactersStore((s) => s.updateSlot);
  const loadSlot = useSavedCharactersStore((s) => s.loadSlot);
  const renameSlot = useSavedCharactersStore((s) => s.renameSlot);
  const deleteSlot = useSavedCharactersStore((s) => s.deleteSlot);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [justUpdatedId, setJustUpdatedId] = useState<string | null>(null);

  const editingSlot = editingSlotId
    ? savedCharacters.find((s) => s.id === editingSlotId)
    : undefined;

  const activeConfig = workingConfig ?? storedConfig;
  const currentName = activeConfig.quick.name ?? '';

  const commitWorkingIfNeeded = (config: AvatarConfig) => {
    if (!workingConfig) return;
    setConfig(config);
    onCommitWorkingConfig?.(config);
  };

  const handleSaveAsNew = () => {
    const toSave = activeConfig;
    commitWorkingIfNeeded(toSave);
    saveCurrentAsNew(toSave.quick.name, toSave);
  };

  const handleUpdateEditing = () => {
    if (!editingSlotId || !editingSlot) return;
    const toSave = activeConfig;
    const label = toSave.quick.name?.trim() || editingSlot.name;
    commitWorkingIfNeeded(toSave);
    updateSlot(editingSlotId, toSave, label);
    setJustUpdatedId(editingSlotId);
    window.setTimeout(() => setJustUpdatedId(null), 1600);
  };

  const startRename = (id: string, name: string) => {
    setEditingId(id);
    setDraftName(name);
  };

  const commitRename = (id: string) => {
    renameSlot(id, draftName);
    setEditingId(null);
  };

  const handleDeleteClick = (id: string) => {
    if (confirmingDeleteId === id) {
      deleteSlot(id);
      setConfirmingDeleteId(null);
    } else {
      setConfirmingDeleteId(id);
    }
  };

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

  return (
    <details className="group rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky-soft)]/60 shadow-[4px_4px_0_var(--poly-ink)] open:bg-white/70">
      <summary className="cursor-pointer list-none px-4 py-3 font-bold text-[var(--poly-ink)] marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm uppercase tracking-wide">
            Roster
            <span className="ml-2 font-medium text-[var(--poly-ink-muted)] normal-case tracking-normal">
              {savedCharacters.length} saved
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
            Saving will store the AI draft you&apos;re previewing
            {storedName && storedName !== currentName
              ? ` (not “${storedName}”)`
              : ''}
            .
          </p>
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
          {editingSlot ? (
            <button
              type="button"
              onClick={handleUpdateEditing}
              className="inline-flex items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-4 py-2 text-sm font-bold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)]"
            >
              {justUpdatedId === editingSlotId
                ? 'Updated!'
                : `Update ${editingSlot.name}`}
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSaveAsNew}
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
            {savedCharacters.map((slot) => (
              <li
                key={slot.id}
                className={`flex flex-wrap items-center gap-2 rounded-xl border-[2px] px-3 py-2 ${
                  slot.id === editingSlotId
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

                {editingId === slot.id ? (
                  <input
                    type="text"
                    value={draftName}
                    autoFocus
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(slot.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="min-w-0 flex-1 rounded-lg border-[2px] border-[var(--poly-ink)] px-2 py-1 text-sm font-semibold text-[var(--poly-ink)] outline-none"
                  />
                ) : (
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--poly-ink)]">
                    {slot.name}
                    {slot.id === editingSlotId ? (
                      <span className="ml-2 text-[10px] font-black uppercase tracking-wide text-[var(--poly-coral-deep)]">
                        editing
                      </span>
                    ) : null}
                  </span>
                )}

                <span className="text-xs text-[var(--poly-ink-muted)]">
                  {formatSavedAt(slot.savedAt)}
                </span>

                <span className="flex gap-1.5">
                  {editingId === slot.id ? (
                    <>
                      <button type="button" onClick={() => commitRename(slot.id)} className={rowButtonClass}>
                        Save
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} className={rowButtonClass}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onClearWorkingConfig?.();
                          loadSlot(slot.id);
                        }}
                        className={rowButtonClass}
                      >
                        Load
                      </button>
                      {slot.id === editingSlotId ? (
                        <button
                          type="button"
                          onClick={handleUpdateEditing}
                          className={rowButtonClass}
                        >
                          {justUpdatedId === slot.id ? 'Done' : 'Update'}
                        </button>
                      ) : null}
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
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
