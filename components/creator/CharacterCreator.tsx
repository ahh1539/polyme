'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { CharacterDraft, CharacterDraftResponse } from '@/lib/ai/types';
import { AuthGate } from '@/components/auth/AuthGate';
import { SignInPrompt } from '@/components/auth/SignInPrompt';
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
import { createUniqueRandomizedName } from '@/lib/avatar/names';
import { useAvatarStore } from '@/lib/store/avatar-store';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';
import { useCharacterActions } from '@/components/characters/useCharacterActions';

export type CharacterCreatorProps = {
  onContinue?: () => void;
  continueHref?: string;
  /** Initial roster slot from `/create?slot=` — Load also activates a slot. */
  editingSlotId?: string | null;
};

type ForgeHttpError = Error & {
  status: number;
  retryAfterSeconds?: number;
};

async function forgeHttpError(response: Response): Promise<ForgeHttpError> {
  let message = 'Character Forge request failed';
  try {
    const data = (await response.json()) as { error?: unknown };
    if (typeof data.error === 'string' && data.error.trim()) {
      message = data.error.trim();
    }
  } catch {
    // Keep the generic fallback when the body isn't JSON.
  }

  const error = new Error(message) as ForgeHttpError;
  error.status = response.status;
  const retryAfter = response.headers.get('Retry-After');
  if (retryAfter && /^\d+$/.test(retryAfter)) {
    error.retryAfterSeconds = Number(retryAfter);
  }
  return error;
}

function forgeErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as ForgeHttpError).status;
    const message =
      error instanceof Error ? error.message : 'Character Forge request failed';
    if (status === 429) {
      const retryAfterSeconds = (error as ForgeHttpError).retryAfterSeconds;
      return retryAfterSeconds
        ? `Character Forge limit reached. Try again in ${formatRetryAfter(retryAfterSeconds)}.`
        : 'Character Forge limit reached. Please try again later.';
    }
    if (
      status === 503 ||
      status === 502 ||
      status === 413 ||
      status === 415 ||
      (status >= 400 && message !== 'Character Forge request failed')
    ) {
      return message;
    }
  }

  if (
    error instanceof Error &&
    error.message.includes('incomplete draft')
  ) {
    return 'The Forge hit a snag. Try a shorter character brief and give it another swing.';
  }

  return 'The Forge hit a snag. Try a shorter character brief and give it another swing.';
}

function formatRetryAfter(seconds: number): string {
  const safeSeconds = Math.max(1, Math.ceil(seconds));
  if (safeSeconds < 60) return `${safeSeconds}s`;

  const minutes = Math.ceil(safeSeconds / 60);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

export function CharacterCreator({
  onContinue,
  continueHref = '/setup',
  editingSlotId = null,
}: CharacterCreatorProps) {
  const randomize = useAvatarStore((s) => s.randomize);
  const setQuick = useAvatarStore((s) => s.setQuick);
  const setConfig = useAvatarStore((s) => s.setConfig);
  const storedName = useAvatarStore((s) => s.config.quick.name) ?? 'PolyMe';
  const config = useAvatarStore((s) => s.config);
  const loadSlot = useSavedCharactersStore((s) => s.loadSlot);
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters);
  const syncStatus = useSavedCharactersStore((s) => s.syncStatus);
  const syncError = useSavedCharactersStore((s) => s.syncError);
  const { saveAsNew, update, rename, remove, requestSync } = useCharacterActions();

  /** Single source of truth for “which roster build am I editing?” */
  const [activeSlotId, setActiveSlotId] = useState<string | null>(editingSlotId);
  const loadedEditingSlot = useRef<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const justSavedTimer = useRef<number | null>(null);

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
  const [saveError, setSaveError] = useState<string | null>(null);
  const randomizedNames = useRef(new Set<string>());
  const abortRef = useRef<AbortController | null>(null);
  const generatingRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!editingSlotId || loadedEditingSlot.current === editingSlotId) return;
    if (!savedCharacters.some((character) => character.id === editingSlotId)) {
      return;
    }
    loadSlot(editingSlotId);
    loadedEditingSlot.current = editingSlotId;
  }, [editingSlotId, loadSlot, savedCharacters]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      requestIdRef.current += 1;
      generatingRef.current = false;
      if (justSavedTimer.current) window.clearTimeout(justSavedTimer.current);
    };
  }, []);

  const activeSlot = activeSlotId
    ? savedCharacters.find((c) => c.id === activeSlotId)
    : undefined;
  // Keep deleted slots from appearing active without synchronously setting state in an effect.
  const activeSlotKey = activeSlot?.id ?? null;

  const workingConfig = pendingDraft?.config ?? null;
  const displayConfig = workingConfig ?? config;
  const name = displayConfig.quick.name ?? storedName;

  const clearPendingDraft = useCallback(() => {
    setPendingDraft(null);
    setPendingEvaluation(null);
    setPendingProvider(null);
    setForgeError(null);
  }, []);

  const flashSaved = useCallback(() => {
    setJustSaved(true);
    if (justSavedTimer.current) window.clearTimeout(justSavedTimer.current);
    justSavedTimer.current = window.setTimeout(() => setJustSaved(false), 1600);
  }, []);

  /** Apply pending AI draft into the store (if any) and return the config to persist. */
  const resolveConfigToPersist = useCallback((): AvatarConfig => {
    const toSave = pendingDraft?.config ?? config;
    if (pendingDraft) {
      setConfig(toSave);
      setPrompt('');
      clearPendingDraft();
    }
    return toSave;
  }, [clearPendingDraft, config, pendingDraft, setConfig]);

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

      if (!response.ok) {
        throw await forgeHttpError(response);
      }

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
      setForgeError(forgeErrorMessage(error));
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

  const handleLoadSlot = useCallback(
    (slotId: string) => {
      cancelForgeRequest();
      clearPendingDraft();
      loadSlot(slotId);
      setActiveSlotId(slotId);
      setJustSaved(false);
    },
    [cancelForgeRequest, clearPendingDraft, loadSlot],
  );

  const handleSaveActive = useCallback(async () => {
    if (!activeSlotKey || !activeSlot) return;
    const toSave = resolveConfigToPersist();
    const label = toSave.quick.name?.trim() || activeSlot.name;
    setSaveError(null);
    try {
      await update(activeSlotKey, toSave, label);
      flashSaved();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Could not save this character.',
      );
    }
  }, [activeSlot, activeSlotKey, flashSaved, resolveConfigToPersist, update]);

  const handleSaveAsNew = useCallback(async () => {
    const toSave = resolveConfigToPersist();
    setSaveError(null);
    try {
      const id = await saveAsNew(toSave.quick.name, toSave);
      setActiveSlotId(id);
      flashSaved();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Could not save this character.',
      );
    }
  }, [flashSaved, resolveConfigToPersist, saveAsNew]);

  const handleRandomize = useCallback(() => {
    cancelForgeRequest();
    clearPendingDraft();
    setActiveSlotId(null);
    setJustSaved(false);
    const previousName = useAvatarStore.getState().config.quick.name;
    randomize();
    const randomizedConfig = useAvatarStore.getState().config;
    const usedNames = new Set([
      ...randomizedNames.current,
      previousName ?? '',
      ...savedCharacters.map((character) => character.name),
    ]);
    const uniqueName = createUniqueRandomizedName(
      randomizedConfig.quick.name,
      usedNames,
    );
    randomizedNames.current.add(uniqueName);
    setQuick({ name: uniqueName });
  }, [cancelForgeRequest, clearPendingDraft, randomize, savedCharacters, setQuick]);

  const handleContinue = useCallback(() => {
    commitWorkingConfig();
    onContinue?.();
  }, [commitWorkingConfig, onContinue]);

  const continueClass =
    'inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-6 py-3 text-sm font-bold text-white shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]';

  const saveActiveClass =
    'inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-5 py-3 text-sm font-bold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="poly-fade-up">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
          {activeSlot ? 'Editing roster build' : 'Character creator'}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--poly-ink)] sm:text-4xl">
          {activeSlot ? `Update ${activeSlot.name}` : `Build ${name}`}
        </h1>
        {editingSlotId && activeSlot ? (
          <Link
            href="/select"
            className="mt-2 inline-block text-sm font-bold text-[var(--poly-coral-deep)] underline-offset-2 hover:underline"
          >
            ← Back to roster
          </Link>
        ) : null}
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-6">
        <aside className="order-1 min-w-0 space-y-4 lg:sticky lg:top-6 lg:order-none">
          <div className="poly-fade-up" style={{ animationDelay: '80ms' }}>
            <CreatorPreview config={workingConfig ?? undefined}>
              <MeLODial config={workingConfig ?? undefined} />
            </CreatorPreview>
          </div>

          <div className="poly-fade-up" style={{ animationDelay: '160ms' }}>
            <AuthGate
              loading={
                <div className="rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-5 text-sm font-bold text-[var(--poly-ink-muted)] shadow-[4px_4px_0_var(--poly-ink)]">
                  Checking your account before opening Character Forge…
                </div>
              }
              fallback={
                <SignInPrompt
                  heading="Unlock Character Forge"
                  body="Sign in with Google to generate and refine characters with AI. Character Forge allows 3 requests in a rolling 24-hour window; manual creation stays open to everyone."
                  callbackUrl="/create"
                />
              }
            >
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
            </AuthGate>
          </div>
        </aside>

        <section
          className="poly-fade-up order-2 min-w-0 space-y-5 rounded-[1.75rem] border-[4px] border-[var(--poly-ink)] bg-white/85 p-5 shadow-[6px_6px_0_var(--poly-ink)] backdrop-blur-sm sm:p-6 lg:order-none"
          style={{ animationDelay: '220ms' }}
        >
          {pendingDraft ? (
            <div className="rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-mint)]/35 px-3 py-2 text-xs font-bold text-[var(--poly-ink)]">
              AI draft loaded — these controls now show and edit the generated character.
            </div>
          ) : null}

          {activeSlot && !pendingDraft ? (
            <div className="flex flex-col gap-2 rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)]/30 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-bold text-[var(--poly-ink)]">
                Editing{' '}
                <span className="font-display text-sm">{activeSlot.name}</span>
                {' '}from your roster — save to keep your tweaks.
              </p>
              <button
                type="button"
                onClick={handleSaveActive}
                className="inline-flex shrink-0 items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky)] px-4 py-2 text-xs font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)]"
              >
                {justSaved ? 'Saved!' : `Save ${activeSlot.name}`}
              </button>
            </div>
          ) : null}

          <QuickStatsPanel
            config={workingConfig ?? undefined}
            onConfigChange={handlePendingConfigChange}
          />
          <AdvancedStatsPanel
            config={workingConfig ?? undefined}
            onConfigChange={handlePendingConfigChange}
          />
          <SavedCharactersPanel
            activeSlotId={activeSlotKey}
            workingConfig={workingConfig}
            onWorkingConfigChange={handlePendingConfigChange}
            onLoadSlot={handleLoadSlot}
            onSaveActive={handleSaveActive}
            onSaveAsNew={handleSaveAsNew}
            onRename={async (id, nextName) => {
              try {
                setSaveError(null);
                await rename(id, nextName);
              } catch (error) {
                setSaveError(
                  error instanceof Error ? error.message : 'Could not rename this character.',
                );
              }
            }}
            onDelete={async (id) => {
              try {
                setSaveError(null);
                await remove(id);
                if (id === activeSlotKey) setActiveSlotId(null);
              } catch (error) {
                setSaveError(
                  error instanceof Error ? error.message : 'Could not delete this character.',
                );
              }
            }}
            justSaved={justSaved}
            syncStatus={syncStatus}
            syncError={syncError}
            onRetrySync={requestSync}
          />

          {saveError ? (
            <p role="alert" className="rounded-xl border-[2px] border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-3 py-2 text-xs font-bold text-[var(--poly-coral-deep)]">
              {saveError}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t-[3px] border-dashed border-[var(--poly-ink)]/25 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-5 py-3 text-sm font-bold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
            >
              Randomize
            </button>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {activeSlot ? (
                <button
                  type="button"
                  onClick={handleSaveActive}
                  className={saveActiveClass}
                >
                  {justSaved ? 'Saved!' : `Save changes to ${activeSlot.name}`}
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
    </div>
  );
}
