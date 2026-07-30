'use client';

import Link from 'next/link';
import { AdvancedStatsPanel } from '@/components/creator/AdvancedStatsPanel';
import { CreatorPreview } from '@/components/creator/CreatorPreview';
import { MeLODial } from '@/components/creator/MeLODial';
import { QuickStatsPanel } from '@/components/creator/QuickStatsPanel';
import { SavedCharactersPanel } from '@/components/creator/SavedCharactersPanel';
import { useAvatarStore } from '@/lib/store/avatar-store';

export type CharacterCreatorProps = {
  onContinue?: () => void;
  continueHref?: string;
};

export function CharacterCreator({
  onContinue,
  continueHref = '/setup',
}: CharacterCreatorProps) {
  const randomize = useAvatarStore((s) => s.randomize);
  const name = useAvatarStore((s) => s.config.quick.name) ?? 'PolyMe';

  const continueClass =
    'inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-6 py-3 text-sm font-bold text-white shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 lg:grid lg:grid-cols-[minmax(280px,0.95fr)_minmax(320px,1.05fr)] lg:items-start lg:gap-8">
      <aside className="space-y-4 lg:sticky lg:top-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            Character creator
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--poly-ink)] sm:text-4xl">
            Build {name}
          </h1>
        </div>
        <CreatorPreview />
        <MeLODial />
      </aside>

      <section className="space-y-5 rounded-[1.75rem] border-[4px] border-[var(--poly-ink)] bg-white/85 p-5 shadow-[6px_6px_0_var(--poly-ink)] backdrop-blur-sm sm:p-6">
        <QuickStatsPanel />
        <AdvancedStatsPanel />
        <SavedCharactersPanel />

        <div className="flex flex-col gap-3 border-t-[3px] border-dashed border-[var(--poly-ink)]/25 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => randomize()}
            className="inline-flex items-center justify-center rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] px-5 py-3 text-sm font-bold text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
          >
            Randomize
          </button>

          {onContinue ? (
            <button type="button" onClick={onContinue} className={continueClass}>
              Continue →
            </button>
          ) : (
            <Link href={continueHref} className={continueClass}>
              Continue →
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
