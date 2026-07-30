'use client';

import { useState } from 'react';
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

export function SavedCharactersPanel() {
  const currentName = useAvatarStore((s) => s.config.quick.name) ?? '';
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const saveCurrentAsNew = useSavedCharactersStore((s) => s.saveCurrentAsNew);
  const loadSlot = useSavedCharactersStore((s) => s.loadSlot);
  const renameSlot = useSavedCharactersStore((s) => s.renameSlot);
  const deleteSlot = useSavedCharactersStore((s) => s.deleteSlot);

  const [saveName, setSaveName] = useState(currentName);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const handleSaveAsNew = () => {
    saveCurrentAsNew(saveName);
    setSaveName('');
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
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Name this build…"
            className="flex-1 rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2 text-sm font-semibold text-[var(--poly-ink)] outline-none focus:border-[var(--poly-coral)]"
          />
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
                className="flex flex-wrap items-center gap-2 rounded-xl border-[2px] border-[var(--poly-ink)]/40 bg-white/80 px-3 py-2"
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
                      <button type="button" onClick={() => loadSlot(slot.id)} className={rowButtonClass}>
                        Load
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
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
