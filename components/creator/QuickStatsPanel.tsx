'use client';

import type {
  AvatarConfig,
  BodyType,
  Build,
  Fitness,
  HairStyle,
  QuickStats,
  Trait,
} from '@/lib/avatar';
import { useAvatarStore } from '@/lib/store/avatar-store';

const SKIN_TONES = [
  '#f6e0c8',
  '#e8c4a2',
  '#c68642',
  '#8d5524',
  '#5c3a21',
  '#3b2314',
] as const;

const HAIR_COLORS = [
  '#1a1a1a',
  '#3b2f2f',
  '#6b4423',
  '#c4a35a',
  '#d4d4d4',
  '#e85d04',
  '#2a9d8f',
] as const;

const OUTFIT_COLORS = [
  '#ef476f',
  '#ffd166',
  '#06d6a0',
  '#118ab2',
  '#073b4c',
  '#f78c6b',
] as const;

const BUILDS: Build[] = ['slim', 'average', 'stocky', 'tank'];
const BODY_TYPES: BodyType[] = ['bean', 'brick', 'lanky', 'tank'];
const FITNESS: Fitness[] = ['couch', 'casual', 'active', 'beast'];
const HAIR_STYLES: HairStyle[] = [
  'bald',
  'short',
  'messy',
  'ponytail',
  'afro',
  'mohawk',
  'bun',
  'long',
];
const TRAITS: { id: Trait; label: string }[] = [
  { id: 'caffeinated', label: 'Caffeinated' },
  { id: 'stubborn', label: 'Stubborn' },
  { id: 'afraidOfBirds', label: 'Afraid of birds' },
  { id: 'dadJokeEnergy', label: 'Dad joke energy' },
  { id: 'clumsy', label: 'Clumsy' },
];

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--poly-ink-muted)]">
      {children}
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[] | T[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2.5 text-sm font-semibold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] outline-none focus:border-[var(--poly-coral)]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

function SwatchRow({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: readonly string[];
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const active = value.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              aria-label={`${label} ${c}`}
              onClick={() => onChange(c)}
              className={`h-9 w-9 rounded-xl border-[3px] transition-transform hover:-translate-y-0.5 ${
                active
                  ? 'scale-110 border-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]'
                  : 'border-transparent opacity-85 hover:opacity-100'
              }`}
              style={{ backgroundColor: c }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function QuickStatsPanel({
  config,
  onConfigChange,
}: {
  config?: AvatarConfig;
  onConfigChange?: (config: AvatarConfig) => void;
} = {}) {
  const storedQuick = useAvatarStore((s) => s.config.quick);
  const setQuick = useAvatarStore((s) => s.setQuick);
  const quick = config?.quick ?? storedQuick;

  const updateQuick = (partial: Partial<QuickStats>) => {
    if (config && onConfigChange) {
      const traits =
        partial.traits !== undefined
          ? [...new Set(partial.traits)].slice(0, 2)
          : quick.traits;
      onConfigChange({
        ...config,
        quick: { ...quick, ...partial, traits },
      });
      return;
    }
    setQuick(partial);
  };

  const toggleTrait = (trait: Trait) => {
    const has = quick.traits.includes(trait);
    if (has) {
      updateQuick({ traits: quick.traits.filter((t) => t !== trait) });
      return;
    }
    if (quick.traits.length >= 2) {
      updateQuick({ traits: [quick.traits[1]!, trait] });
      return;
    }
    updateQuick({ traits: [...quick.traits, trait] });
  };

  return (
    <div className="space-y-5">
      <div>
        <FieldLabel>Name</FieldLabel>
        <input
          type="text"
          value={quick.name ?? ''}
          maxLength={24}
          placeholder="PolyMe"
          onChange={(e) => updateQuick({ name: e.target.value || undefined })}
          className="w-full rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2.5 text-sm font-semibold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] outline-none focus:border-[var(--poly-coral)]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel>Height · {quick.heightCm} cm</FieldLabel>
          <input
            type="range"
            min={140}
            max={210}
            value={quick.heightCm}
            onChange={(e) => updateQuick({ heightCm: Number(e.target.value) })}
            className="poly-slider w-full"
          />
        </div>
        <div>
          <FieldLabel>Age · {quick.age}</FieldLabel>
          <input
            type="range"
            min={5}
            max={100}
            value={quick.age}
            onChange={(e) => updateQuick({ age: Number(e.target.value) })}
            className="poly-slider w-full"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Build"
          value={quick.build}
          options={BUILDS}
          onChange={(build) => updateQuick({ build })}
        />
        <SelectField
          label="Body type"
          value={quick.bodyType}
          options={BODY_TYPES}
          onChange={(bodyType) => updateQuick({ bodyType })}
        />
        <SelectField
          label="Fitness"
          value={quick.fitness}
          options={FITNESS}
          onChange={(fitness) => updateQuick({ fitness })}
        />
        <SelectField
          label="Hair"
          value={quick.hairStyle}
          options={HAIR_STYLES}
          onChange={(hairStyle) => updateQuick({ hairStyle })}
        />
      </div>

      <SwatchRow
        label="Skin"
        colors={SKIN_TONES}
        value={quick.skinTone}
        onChange={(skinTone) => updateQuick({ skinTone })}
      />
      <SwatchRow
        label="Hair color"
        colors={HAIR_COLORS}
        value={quick.hairColor}
        onChange={(hairColor) => updateQuick({ hairColor })}
      />
      <SwatchRow
        label="Outfit"
        colors={OUTFIT_COLORS}
        value={quick.outfitColor}
        onChange={(outfitColor) => updateQuick({ outfitColor })}
      />

      <div>
        <FieldLabel>Traits · pick up to 2</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {TRAITS.map(({ id, label }) => {
            const on = quick.traits.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleTrait(id)}
                className={`rounded-full border-[3px] border-[var(--poly-ink)] px-3 py-1.5 text-xs font-bold transition-transform hover:-translate-y-0.5 ${
                  on
                    ? 'bg-[var(--poly-banana)] shadow-[2px_2px_0_var(--poly-ink)]'
                    : 'bg-white/80'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
