'use client';

import { useRef } from 'react';
import type { CharacterDraft, CharacterDraftResponse } from '@/lib/ai/types';

const EXAMPLES = [
  {
    label: 'Neon goblin boxer',
    prompt:
      'A neon goblin boxer who wins fights with surprisingly polite footwork',
  },
  {
    label: 'Lunch wizard',
    prompt:
      'A sleep-deprived wizard who keeps casting spells on their own lunch',
  },
  {
    label: 'Pigeon-shy gardener',
    prompt:
      'A retired grandmother with elite gardening reflexes and a fear of pigeons',
  },
] as const;

type CharacterForgeEvaluation = CharacterDraftResponse['evaluation'];
type CharacterForgeProvider = CharacterDraftResponse['provider'];

export type CharacterAIComposerProps = {
  prompt: string;
  draft: CharacterDraft | null;
  evaluation: CharacterForgeEvaluation | null;
  provider: CharacterForgeProvider | null;
  isGenerating: boolean;
  error: string | null;
  onPromptChange: (prompt: string) => void;
  onGenerate: (mode?: 'create' | 'refine') => void;
  onApply: () => void;
  onDiscard: () => void;
};

function providerLabel(provider: CharacterForgeProvider): string {
  const name = provider.provider.toUpperCase();
  return provider.fallbackUsed ? `FALLBACK · ${name}` : `VIA ${name}`;
}

function LoadingMark() {
  return (
    <span aria-hidden className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
    </span>
  );
}

function ProviderBadge({
  provider,
  draft = false,
}: {
  provider: CharacterForgeProvider | null;
  draft?: boolean;
}) {
  if (provider) {
    return (
      <span
        className={`shrink-0 rounded-full border-2 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] ${
          provider.fallbackUsed
            ? 'border-[var(--poly-ink)] bg-[var(--poly-coral)] text-white'
            : 'border-[var(--poly-ink)] bg-[var(--poly-mint)] text-[var(--poly-ink)]'
        }`}
      >
        {providerLabel(provider)}
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[var(--poly-ink)] bg-[var(--poly-sky-soft)] px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[var(--poly-ink)]">
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full bg-[var(--poly-coral)]"
      />
      {draft ? 'Draft' : 'AI assist'}
    </span>
  );
}

export function CharacterAIComposer({
  prompt,
  draft,
  evaluation,
  provider,
  isGenerating,
  error,
  onPromptChange,
  onGenerate,
  onApply,
  onDiscard,
}: CharacterAIComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hasDraft = draft !== null;

  const chooseExample = (example: (typeof EXAMPLES)[number]) => {
    onPromptChange(example.prompt);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  return (
    <section
      aria-labelledby="character-forge-title"
      className="relative overflow-hidden rounded-[1.35rem] border-[3px] border-[var(--poly-ink)] bg-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)]"
    >
      <div className="relative overflow-hidden rounded-[1.1rem] bg-[var(--poly-paper)] p-3.5 sm:p-4">
        <div
          aria-hidden
          className="pointer-events-none absolute right-0 top-0 h-1.5 w-24 bg-[var(--poly-coral)]"
        />

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--poly-ink)] bg-[var(--poly-banana)] font-mono text-[10px] font-black tracking-tight text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
              01
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
                Character forge
              </p>
              <h2
                id="character-forge-title"
                className="font-display text-[1.35rem] font-bold leading-none tracking-tight text-[var(--poly-ink)]"
              >
                Make it yours
              </h2>
            </div>
          </div>
          <ProviderBadge provider={provider} />
        </div>

        <form
          className="relative mt-3"
          aria-busy={isGenerating}
          onSubmit={(event) => {
            event.preventDefault();
            onGenerate('create');
          }}
        >
          <div>
            <label
              htmlFor="character-forge-prompt"
              className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--poly-ink)]"
            >
              {hasDraft
                ? 'Describe a new character or an adjustment'
                : 'Describe a character'}
            </label>
            <div className="relative">
              <textarea
                ref={textareaRef}
                id="character-forge-prompt"
                value={prompt}
                onChange={(event) => onPromptChange(event.target.value)}
                placeholder="A tiny astronaut with a huge ego and one deeply inconvenient fear…"
                maxLength={1200}
                rows={3}
                aria-describedby="character-forge-help"
                disabled={isGenerating}
                className="min-h-[5.75rem] w-full resize-y rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2.5 pb-7 text-sm font-semibold leading-relaxed text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] outline-none placeholder:text-[var(--poly-ink-muted)] focus:border-[var(--poly-coral-deep)] focus:ring-4 focus:ring-[var(--poly-coral)]/25 disabled:cursor-wait disabled:opacity-70"
              />
              <span className="pointer-events-none absolute bottom-2.5 right-3 text-[10px] font-bold tabular-nums text-[var(--poly-ink-muted)]">
                {prompt.length}/1200
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <p
                id="character-forge-help"
                className="text-[10px] font-semibold leading-snug text-[var(--poly-ink-muted)]"
              >
                Vibe in. Playable build out.
              </p>
              {hasDraft ? (
                <span className="shrink-0 text-[10px] font-bold text-[var(--poly-coral-deep)]">
                  Preview only
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div
              className="min-w-0 flex-1 overflow-hidden"
              aria-label="Character ideas"
              role="group"
            >
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {EXAMPLES.map((example) => (
                  <button
                    key={example.label}
                    type="button"
                    onClick={() => chooseExample(example)}
                    disabled={isGenerating}
                    className="shrink-0 rounded-full border-2 border-[var(--poly-ink)] bg-white px-2.5 py-1.5 text-left text-[10px] font-extrabold leading-none text-[var(--poly-ink)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--poly-sky-soft)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--poly-sky)] disabled:cursor-wait disabled:opacity-60"
                  >
                    {example.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              {hasDraft ? (
                <button
                  type="button"
                  onClick={() => onGenerate('refine')}
                  disabled={isGenerating || !prompt.trim()}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--poly-sky-soft)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--poly-sky)] active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Refine current
                </button>
              ) : null}
              <button
                type="submit"
                disabled={isGenerating || !prompt.trim()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-4 py-2 text-xs font-extrabold text-white shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--poly-coral-deep)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--poly-sky)] active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:min-w-[9.25rem]"
              >
                {isGenerating ? (
                  <>
                    <LoadingMark />
                    Forging…
                  </>
                ) : (
                  <>{hasDraft ? 'Forge new →' : 'Forge character →'}</>
                )}
              </button>
            </div>
          </div>
        </form>

        <div
          className="relative mt-2 text-[10px] font-bold"
          aria-live="polite"
          role={error ? 'alert' : undefined}
        >
          {error ? (
            <p className="rounded-lg border-2 border-[var(--poly-ink)] bg-[var(--poly-coral)]/12 px-2.5 py-2 text-[var(--poly-coral-deep)]">
              {error}
            </p>
          ) : isGenerating ? (
            <p className="text-[var(--poly-ink-muted)]">
              Checking the concept against the playable stat rails…
            </p>
          ) : null}
        </div>

        {draft ? (
          <article
            aria-label="Character Forge draft review"
            className="relative mt-3 overflow-hidden rounded-xl border-[3px] border-[var(--poly-ink)] bg-white shadow-[3px_3px_0_var(--poly-ink)]"
          >
            <div className="flex items-start justify-between gap-3 bg-[var(--poly-ink)] px-3 py-2.5 text-white">
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--poly-sky-soft)]">
                  Draft ready · preview only
                </p>
                <h3 className="mt-0.5 truncate font-display text-lg font-bold leading-tight">
                  {draft.concept}
                </h3>
              </div>
              <ProviderBadge provider={provider} draft />
            </div>

            <div className="space-y-2.5 p-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1 rounded-lg border-2 border-[var(--poly-ink)] bg-[var(--poly-paper)] px-2.5 py-2">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[var(--poly-coral-deep)]">
                    Model brief
                  </p>
                  <p className="mt-0.5 text-xs font-semibold leading-snug text-[var(--poly-ink)]">
                    {draft.visualBrief}
                  </p>
                </div>

                {evaluation?.melo ? (
                  <div className="flex shrink-0 items-center justify-between gap-4 rounded-lg border-2 border-[var(--poly-ink)] bg-[var(--poly-banana)] px-2.5 py-2 sm:w-[7.25rem] sm:flex-col sm:items-start sm:justify-center sm:gap-0">
                    <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[var(--poly-ink-muted)]">
                      Validated MeLO
                    </span>
                    <span className="font-display text-2xl font-bold leading-none tabular-nums text-[var(--poly-ink)]">
                      {evaluation.melo.score}
                    </span>
                  </div>
                ) : null}
              </div>

              {evaluation?.warnings?.length ? (
                <div className="rounded-lg border-2 border-[var(--poly-ink)] bg-[var(--poly-coral)]/10 px-2.5 py-2">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[var(--poly-coral-deep)]">
                    Playability notes
                  </p>
                  <ul className="mt-1 space-y-0.5 text-[11px] font-semibold leading-snug text-[var(--poly-ink)]">
                    {evaluation.warnings.map((warning) => (
                      <li key={warning} className="flex gap-1.5">
                        <span aria-hidden>↳</span>
                        <span>{warning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <details className="group rounded-lg border-2 border-dashed border-[var(--poly-ink)]/30 px-2.5 py-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--poly-ink)] marker:hidden focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--poly-sky)]">
                  <span>Validation details</span>
                  <span
                    aria-hidden
                    className="font-mono text-sm leading-none transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <div className="mt-2 grid gap-2 border-t-2 border-dashed border-[var(--poly-ink)]/20 pt-2 sm:grid-cols-2">
                  <NoteList title="How it maps" notes={draft.mappingNotes} />
                  <NoteList title="Stat logic" notes={draft.statNotes} />
                </div>
              </details>

              <p className="text-[10px] font-semibold leading-snug text-[var(--poly-ink-muted)]">
                Your current character stays untouched until you apply this draft.
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={onApply}
                  className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg border-[3px] border-[var(--poly-ink)] bg-[var(--poly-mint)] px-3 py-2 text-xs font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--poly-sky)] active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)]"
                >
                  Apply draft
                </button>
                <button
                  type="button"
                  onClick={onDiscard}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border-[3px] border-[var(--poly-ink)] bg-white px-4 py-2 text-xs font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--poly-coral)]/10 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--poly-sky)] active:translate-y-0 active:shadow-[1px_1px_0_var(--poly-ink)]"
                >
                  Discard
                </button>
              </div>
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}

function NoteList({ title, notes }: { title: string; notes: string[] }) {
  return (
    <div>
      <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[var(--poly-ink-muted)]">
        {title}
      </p>
      <ul className="mt-1 space-y-0.5 text-[11px] font-semibold leading-snug text-[var(--poly-ink)]">
        {(notes.length ? notes : ['No extra notes — the build is ready.']).map(
          (note) => (
            <li key={note} className="flex gap-1.5">
              <span aria-hidden className="font-extrabold text-[var(--poly-coral-deep)]">
                •
              </span>
              <span>{note}</span>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
