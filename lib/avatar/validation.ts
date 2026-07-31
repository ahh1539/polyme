import type {
  AdvancedStats,
  AvatarConfig,
  CharacterBrief,
  QuickStats,
} from './types';

export const QUICK_HEIGHT_MIN = 140;
export const QUICK_HEIGHT_MAX = 210;
export const QUICK_AGE_MIN = 5;
export const QUICK_AGE_MAX = 100;
export const QUICK_NAME_MAX_LENGTH = 48;
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

const BUILDS = ['slim', 'average', 'stocky', 'tank'] as const;
const BODY_TYPES = ['bean', 'brick', 'lanky', 'tank'] as const;
const FITNESS = ['couch', 'casual', 'active', 'beast'] as const;
const TRAITS = [
  'caffeinated',
  'stubborn',
  'afraidOfBirds',
  'dadJokeEnergy',
  'clumsy',
] as const;
const HAIR_STYLES = [
  'bald',
  'short',
  'messy',
  'ponytail',
  'afro',
  'mohawk',
  'bun',
  'long',
] as const;
const DOMINANT_HANDS = ['left', 'right', 'ambidextrous'] as const;

const QUICK_KEYS = new Set([
  'heightCm',
  'build',
  'age',
  'bodyType',
  'fitness',
  'traits',
  'skinTone',
  'hairStyle',
  'hairColor',
  'outfitColor',
  'name',
]);

const ADVANCED_NUMBER_KEYS = [
  'pushUps',
  'cardioFeel',
  'reaction',
  'combatSports',
  'caffeine',
  'fearOfAnimals',
  'stubbornness',
  'clumsiness',
] as const satisfies readonly (keyof AdvancedStats)[];

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isEnumValue<T extends string>(
  value: unknown,
  values: readonly T[],
): value is T {
  return typeof value === 'string' && values.includes(value as T);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  );
}

function sanitizedName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= QUICK_NAME_MAX_LENGTH ? name : null;
}

function sanitizedColor(value: unknown): string | null {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value)
    ? value
    : null;
}

export function sanitizeQuickStatsPatch(
  value: unknown,
  options: { allowUnknownKeys?: boolean } = {},
): Partial<QuickStats> | null {
  if (!isRecord(value)) return null;
  if (
    !options.allowUnknownKeys &&
    Object.keys(value).some((key) => !QUICK_KEYS.has(key))
  ) {
    return null;
  }

  const quick: Partial<QuickStats> = {};

  if ('name' in value) {
    const name = sanitizedName(value.name);
    if (!name) return null;
    quick.name = name;
  }
  if ('heightCm' in value) {
    if (!isIntegerInRange(value.heightCm, QUICK_HEIGHT_MIN, QUICK_HEIGHT_MAX)) {
      return null;
    }
    quick.heightCm = value.heightCm;
  }
  if ('build' in value) {
    if (!isEnumValue(value.build, BUILDS)) return null;
    quick.build = value.build;
  }
  if ('age' in value) {
    if (!isIntegerInRange(value.age, QUICK_AGE_MIN, QUICK_AGE_MAX)) return null;
    quick.age = value.age;
  }
  if ('bodyType' in value) {
    if (!isEnumValue(value.bodyType, BODY_TYPES)) return null;
    quick.bodyType = value.bodyType;
  }
  if ('fitness' in value) {
    if (!isEnumValue(value.fitness, FITNESS)) return null;
    quick.fitness = value.fitness;
  }
  if ('traits' in value) {
    if (
      !Array.isArray(value.traits) ||
      value.traits.length > 2 ||
      !value.traits.every((trait) => isEnumValue(trait, TRAITS)) ||
      new Set(value.traits).size !== value.traits.length
    ) {
      return null;
    }
    quick.traits = [...value.traits];
  }
  if ('skinTone' in value) {
    const color = sanitizedColor(value.skinTone);
    if (!color) return null;
    quick.skinTone = color;
  }
  if ('hairStyle' in value) {
    if (!isEnumValue(value.hairStyle, HAIR_STYLES)) return null;
    quick.hairStyle = value.hairStyle;
  }
  if ('hairColor' in value) {
    const color = sanitizedColor(value.hairColor);
    if (!color) return null;
    quick.hairColor = color;
  }
  if ('outfitColor' in value) {
    const color = sanitizedColor(value.outfitColor);
    if (!color) return null;
    quick.outfitColor = color;
  }

  return quick;
}

function sanitizeCompleteQuickStats(value: unknown): QuickStats | null {
  const quick = sanitizeQuickStatsPatch(value, { allowUnknownKeys: true });
  if (!quick) return null;

  const required: (keyof QuickStats)[] = [
    'heightCm',
    'build',
    'age',
    'bodyType',
    'fitness',
    'traits',
    'skinTone',
    'hairStyle',
    'hairColor',
    'outfitColor',
  ];
  if (required.some((key) => quick[key] === undefined)) return null;
  return quick as QuickStats;
}

function sanitizeAdvancedStats(value: unknown): Partial<AdvancedStats> | null {
  if (!isRecord(value)) return null;
  const advanced: Partial<AdvancedStats> = {};

  for (const key of ADVANCED_NUMBER_KEYS) {
    if (!(key in value)) continue;
    const next = value[key];
    if (!isNumberInRange(next, 0, 100)) return null;
    advanced[key] = next;
  }

  if ('sleepHours' in value) {
    if (
      !isNumberInRange(value.sleepHours, 3, 10) ||
      !Number.isInteger(value.sleepHours * 2)
    ) {
      return null;
    }
    advanced.sleepHours = value.sleepHours;
  }
  if ('dominantHand' in value) {
    if (!isEnumValue(value.dominantHand, DOMINANT_HANDS)) return null;
    advanced.dominantHand = value.dominantHand;
  }

  return advanced;
}

function sanitizeBrief(value: unknown): CharacterBrief | null {
  if (!isRecord(value)) return null;
  if (typeof value.concept !== 'string' || typeof value.visualBrief !== 'string') {
    return null;
  }
  const concept = value.concept.trim();
  const visualBrief = value.visualBrief.trim();
  if (!concept || concept.length > 140 || !visualBrief || visualBrief.length > 360) {
    return null;
  }
  return { concept, visualBrief };
}

/** Salvages a valid quick config while dropping corrupt optional metadata. */
export function sanitizeAvatarConfig(value: unknown): AvatarConfig | null {
  if (!isRecord(value)) return null;
  const quick = sanitizeCompleteQuickStats(value.quick);
  if (!quick) return null;

  const config: AvatarConfig = { quick };
  if ('advanced' in value) {
    const advanced = sanitizeAdvancedStats(value.advanced);
    if (advanced) config.advanced = advanced;
  }
  if ('brief' in value) {
    const brief = sanitizeBrief(value.brief);
    if (brief) config.brief = brief;
  }
  return config;
}
