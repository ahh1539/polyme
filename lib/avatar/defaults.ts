import type {
  Accessory,
  AdvancedStats,
  AvatarConfig,
  BodyType,
  Build,
  Fitness,
  HairStyle,
  QuickStats,
  Trait,
} from './types';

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
  '#9b5de5',
] as const;

const BODY_TYPES: BodyType[] = ['bean', 'brick', 'lanky', 'tank'];
const BUILDS: Build[] = ['slim', 'average', 'stocky', 'tank'];
const FITNESS: Fitness[] = ['couch', 'casual', 'active', 'beast'];
const TRAITS: Trait[] = [
  'caffeinated',
  'stubborn',
  'afraidOfBirds',
  'dadJokeEnergy',
  'clumsy',
];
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

export const ACCESSORIES: Accessory[] = [
  'none',
  'cap',
  'beanie',
  'glasses',
  'sunglasses',
  'headphones',
  'crown',
];

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clampTraits(traits: Trait[]): Trait[] {
  const unique = [...new Set(traits)];
  return unique.slice(0, 2);
}

export function defaultQuickStats(): QuickStats {
  return {
    heightCm: 175,
    build: 'average',
    age: 28,
    bodyType: 'brick',
    fitness: 'casual',
    traits: ['dadJokeEnergy'],
    skinTone: '#c68642',
    hairStyle: 'short',
    hairColor: '#3b2f2f',
    outfitColor: '#118ab2',
    name: 'PolyMe',
  };
}

/** Sensible filled Advanced defaults when the panel is opened blank. */
export function defaultAdvancedStats(): AdvancedStats {
  return {
    pushUps: 40,
    cardioFeel: 45,
    reaction: 50,
    combatSports: 25,
    sleepHours: 7,
    caffeine: 40,
    fearOfAnimals: 35,
    stubbornness: 40,
    clumsiness: 30,
    dominantHand: 'right',
  };
}

export function defaultAvatarConfig(): AvatarConfig {
  return {
    quick: defaultQuickStats(),
  };
}

export function randomizeAvatarConfig(): AvatarConfig {
  const traitCount = Math.random() < 0.35 ? 1 : 2;
  const shuffled = [...TRAITS].sort(() => Math.random() - 0.5);
  const traits = clampTraits(shuffled.slice(0, traitCount));

  const quick: QuickStats = {
    heightCm: randInt(140, 210),
    build: pick(BUILDS),
    age: randInt(12, 72),
    bodyType: pick(BODY_TYPES),
    fitness: pick(FITNESS),
    traits,
    skinTone: pick(SKIN_TONES),
    hairStyle: pick(HAIR_STYLES),
    hairColor: pick(HAIR_COLORS),
    outfitColor: pick(OUTFIT_COLORS),
    name: pick(['Alex', 'Sam', 'Riley', 'Jordan', 'Casey', 'PolyMe', 'You']),
  };

  // Occasionally sprinkle Advanced so randomize feels spicy.
  if (Math.random() < 0.4) {
    return {
      quick,
      advanced: {
        pushUps: randInt(0, 100),
        cardioFeel: randInt(0, 100),
        reaction: randInt(0, 100),
        combatSports: randInt(0, 100),
        sleepHours: randInt(3, 10),
        caffeine: randInt(0, 100),
        fearOfAnimals: randInt(0, 100),
        stubbornness: randInt(0, 100),
        clumsiness: randInt(0, 100),
        dominantHand: pick(['left', 'right', 'ambidextrous'] as const),
      },
    };
  }

  return { quick };
}
