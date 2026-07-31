'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { CharacterDraft, CharacterDraftResponse } from '@/lib/ai/types';
import { CharacterAIComposer } from '@/components/creator/CharacterAIComposer';
import { AdvancedStatsPanel } from '@/components/creator/AdvancedStatsPanel';
import { CreatorPreview } from '@/components/creator/CreatorPreview';
import { MeLODial } from '@/components/creator/MeLODial';
import { QuickStatsPanel } from '@/components/creator/QuickStatsPanel';
import { SavedCharactersPanel } from '@/components/creator/SavedCharactersPanel';
import {
  computeCombatAttrs,
  computeMeLO,
  resolveAdvanced,
  type AvatarConfig,
} from '@/lib/avatar';
import { useAvatarStore } from '@/lib/store/avatar-store';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';

export type CharacterCreatorProps = {
  onContinue?: () => void;
  continueHref?: string;
  /** When set (e.g. `/create?slot=`), enables update-existing-slot save. */
  editingSlotId?: string | null;
};

export function CharacterCreator({
  onContinue,
  continueHref = '/setup',
  editingSlotId = null,
}: CharacterCreatorProps) {
  const randomize = useAvatarStore((s) => s.randomize);
  const setConfig = useAvatarStore((s) => s.setConfig);
  const storedName = useAvatarStore((s) => s.config.quick.name) ?? 'PolyMe';
  const config = useAvatarStore((s) => s.config);
  const updateSlot = useSavedCharactersStore((s) => s.updateSlot);
  const editingSlot = useSavedCharactersStore((s) =>
    editingSlotId
      ? s.savedCharacters.find((c) => c.id === editingSlotId)
      : undefined,
  );
  const [prompt, setPrompt] = useState('');
  const [pendingDraft, setPendingDraft] = useState<CharacterDraft | null>(null);
  const [pendingEvaluation, setPendingEvaluation] = useState<
    CharacterDraftResponse['evaluation'] | null
  >(null);
  const [pendingProvider, setPendingProvider] = useState<
    CharacterDraftResponse['provider'] | null
  >(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [forgeError, setForgeError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const generatingRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      requestIdRef.current += 1;
      generatingRef.current = false;
    };
  }, []);

  const clearPendingDraft = useCallback(() => {
    setPendingDraft(null);
    setPendingEvaluation(null);
    setPendingProvider(null);
    setForgeError(null);
  }, []);

  const handleGenerate = useCallback(async (
    requestedMode: 'create' | 'refine' = 'create',
  ) => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || generatingRef.current) return;
    const mode = requestedMode === 'refine' && pendingDraft ? 'refine' : 'create';

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestIdRef.current;

    generatingRef.current = true;
    setIsGenerating(true);
    setForgeError(null);

    try {
      const response = await fetch('/api/character/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          mode,
          ...(mode === 'refine' && pendingDraft
            ? { baseConfig: pendingDraft.config }
            : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error('Character Forge request failed');

      const result = (await response.json()) as CharacterDraftResponse;
      if (!result?.draft?.config || !result.draft.concept) {
        throw new Error('Character Forge returned an incomplete draft');
      }

      if (requestId !== requestIdRef.current) return;
      setPendingDraft(result.draft);
      setPendingEvaluation(result.evaluation ?? null);
      setPendingProvider(result.provider ?? null);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (requestId !== requestIdRef.current) return;
      setForgeError(
        'The Forge hit a snag. Try a shorter character brief and give it another swing.',
      );
    } finally {
      if (requestId === requestIdRef.current) {
        generatingRef.current = false;
        setIsGenerating(false);
        abortRef.current = null;
      }
    }
  }, [pendingDraft, prompt]);

  const cancelForgeRequest = useCallback(() => {
    abortRef.current?.abort();
    requestIdRef.current += 1;
    generatingRef.current = false;
    abortRef.current = null;
    setIsGenerating(false);
  }, []);

  const handlePendingConfigChange = useCallback((nextConfig: AvatarConfig) => {
    setPendingDraft((current) =>
      current ? { ...current, config: nextConfig } : current,
    );
    setPendingEvaluation({
      resolvedAdvanced: resolveAdvanced(nextConfig),
      combatAttrs: computeCombatAttrs(nextConfig),
      melo: computeMeLO(nextConfig),
      warnings: [],
    });
  }, []);

  const handleApplyDraft = useCallback(() => {
    if (!pendingDraft) return;
    cancelForgeRequest();
    setConfig(pendingDraft.config);
    setPrompt('');
    clearPendingDraft();
  }, [cancelForgeRequest, clearPendingDraft, pendingDraft, setConfig]);

  /** Persist what the user is looking at — apply pending AI draft into the store first. */
  const commitWorkingConfig = useCallback(
    (next?: AvatarConfig) => {
      const draft = next ?? pendingDraft?.config;
      if (draft) {
        setConfig(draft);
        setPrompt('');
        clearPendingDraft();
      }
    },
    [clearPendingDraft, pendingDraft, setConfig],
  );

  const handleDiscardDraft = useCallback(() => {
    cancelForgeRequest();
    clearPendingDraft();
  }, [cancelForgeRequest, clearPendingDraft]);

  const handleRandomize = useCallback(() => {
    cancelForgeRequest();
    clearPendingDraft();
    randomize();
  }, [cancelForgeRequest, clearPendingDraft, randomize]);

  const handleContinue = useCallback(() => {
    commitWorkingConfig();
    onContinue?.();
  }, [commitWorkingConfig, onContinue]);

  const name = pendingDraft?.config.quick.name ?? storedName;

  const continueClass =
    'inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-6 py-3 text-sm font-bold text-white shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]';

  const handleUpdateSlot = () => {
    if (!editingSlotId || !editingSlot) return;
    const toSave = pendingDraft?.config ?? config;
    commitWorkingConfig(toSave);
    const label = toSave.quick.name?.trim() || editingSlot.name;
    updateSlot(editingSlotId, toSave, label);
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-8">
      <div className="order-1 min-w-0 space-y-4 lg:col-start-1 lg:row-start-1 lg:order-none">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            {editingSlot ? 'Editing saved build' : 'Character creator'}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--poly-ink)] sm:text-4xl">
            {editingSlot ? `Update ${editingSlot.name}` : `Build ${name}`}
          </h1>
          {editingSlot ? (
            <Link
              href="/select"
              className="mt-2 inline-block text-sm font-bold text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
            >
              ← Back to roster
            </Link>
          ) : null}
        </div>
        <CreatorPreview config={pendingDraft?.config} />
        <MeLODial config={pendingDraft?.config} />
      </div>

      <div className="order-2 min-w-0 lg:col-span-2 lg:row-start-2 lg:order-none">
        <CharacterAIComposer
          prompt={prompt}
          draft={pendingDraft}
          evaluation={pendingEvaluation}
          provider={pendingProvider}
          isGenerating={isGenerating}
          error={forgeError}
          onPromptChange={setPrompt}
          onGenerate={handleGenerate}
          onApply={handleApplyDraft}
          onDiscard={handleDiscardDraft}
        />
      </div>

      <section className="order-3 min-w-0 space-y-5 rounded-[1.75rem] border-[4px] border-[var(--poly-ink)] bg-white/85 p-5 shadow-[6px_6px_0_var(--poly-ink)] backdrop-blur-sm sm:p-6 lg:col-start-2 lg:row-start-1 lg:order-none">
        {pendingDraft ? (
          <div className="rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-mint)]/35 px-3 py-2 text-xs font-bold text-[var(--poly-ink)]">
            AI draft loaded — these controls now show and edit the generated character.
          </div>
        ) : null}
        <QuickStatsPanel
          config={pendingDraft?.config}
          onConfigChange={handlePendingConfigChange}
        />
        <AdvancedStatsPanel
          config={pendingDraft?.config}
          onConfigChange={handlePendingConfigChange}
        />
        <SavedCharactersPanel
          editingSlotId={editingSlotId}
          workingConfig={pendingDraft?.config}
          onWorkingConfigChange={handlePendingConfigChange}
          onCommitWorkingConfig={commitWorkingConfig}
          onClearWorkingConfig={handleDiscardDraft}
        />

        <div className="flex flex-col gap-3 border-t-[3px] border-dashed border-[var(--poly-ink)]/25 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-5 py-3 text-sm font-bold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
          >
            Randomize
          </button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {editingSlot ? (
              <button
                type="button"
                onClick={handleUpdateSlot}
                className="inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-5 py-3 text-sm font-bold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
              >
                Save changes to {editingSlot.name}
              </button>
            ) : null}

            {onContinue ? (
              <button type="button" onClick={handleContinue} className={continueClass}>
                Continue →
              </button>
            ) : (
              <Link
                href={continueHref}
                className={continueClass}
                onClick={() => commitWorkingConfig()}
              >
                Continue →
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
