'use client';

import type { AdvancedStats, AvatarConfig, DominantHand } from '@/lib/avatar';
import { deriveAdvancedFromQuick } from '@/lib/avatar';
import { useAvatarStore } from '@/lib/store/avatar-store';

const HANDS: DominantHand[] = ['left', 'right', 'ambidextrous'];

const SLIDERS: {
  key: Exclude<keyof AdvancedStats, 'dominantHand'>;
  label: string;
  min: number;
  max: number;
  step?: number;
}[] = [
  { key: 'pushUps', label: 'Push-ups vibe', min: 0, max: 100 },
  { key: 'cardioFeel', label: 'Cardio feel', min: 0, max: 100 },
  { key: 'reaction', label: 'Reaction', min: 0, max: 100 },
  { key: 'combatSports', label: 'Combat sports', min: 0, max: 100 },
  { key: 'sleepHours', label: 'Sleep hours', min: 3, max: 10, step: 0.5 },
  { key: 'caffeine', label: 'Caffeine', min: 0, max: 100 },
  { key: 'fearOfAnimals', label: 'Fear of animals', min: 0, max: 100 },
  { key: 'stubbornness', label: 'Stubbornness', min: 0, max: 100 },
  { key: 'clumsiness', label: 'Clumsiness', min: 0, max: 100 },
];

export function AdvancedStatsPanel({
  config: controlledConfig,
  onConfigChange,
}: {
  config?: AvatarConfig;
  onConfigChange?: (config: AvatarConfig) => void;
} = {}) {
  const storedConfig = useAvatarStore((s) => s.config);
  const setAdvanced = useAvatarStore((s) => s.setAdvanced);
  const config = controlledConfig ?? storedConfig;

  const updateAdvanced = (partial: Partial<AdvancedStats>) => {
    if (controlledConfig && onConfigChange) {
      onConfigChange({
        ...controlledConfig,
        advanced: { ...controlledConfig.advanced, ...partial },
      });
      return;
    }
    setAdvanced(partial);
  };

  const resolved = {
    ...deriveAdvancedFromQuick(config.quick),
    ...config.advanced,
  };

  return (
    <details className="group rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-sky-soft)]/60 shadow-[4px_4px_0_var(--poly-ink)] open:bg-white/70">
      <summary className="cursor-pointer list-none px-4 py-3 font-bold text-[var(--poly-ink)] marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm uppercase tracking-wide">
            Nerd out
            <span className="ml-2 font-medium text-[var(--poly-ink-muted)] normal-case tracking-normal">
              optional advanced stats
            </span>
          </span>
          <span className="text-lg transition-transform group-open:rotate-180">
            ▾
          </span>
        </span>
      </summary>

      <div className="space-y-4 border-t-[3px] border-[var(--poly-ink)] px-4 py-4">
        {SLIDERS.map(({ key, label, min, max, step = 1 }) => (
          <div key={key}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wide text-[var(--poly-ink-muted)]">
                {label}
              </label>
              <span className="text-xs font-semibold tabular-nums text-[var(--poly-ink)]">
                {resolved[key]}
              </span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={resolved[key]}
              onChange={(e) =>
                updateAdvanced({ [key]: Number(e.target.value) })
              }
              className="poly-slider w-full"
            />
          </div>
        ))}

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--poly-ink-muted)]">
            Dominant hand
          </label>
          <select
            value={resolved.dominantHand}
            onChange={(e) =>
              updateAdvanced({ dominantHand: e.target.value as DominantHand })
            }
            className="w-full rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2.5 text-sm font-semibold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] outline-none focus:border-[var(--poly-coral)]"
          >
            {HANDS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </div>
    </details>
  );
}
