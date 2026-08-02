/** Parametric body silhouette for the voxel mini-fig. */
export type BodyType = 'bean' | 'brick' | 'lanky' | 'tank';

/** Thickness / mass vibe — cosmetic + mild combat flavor, never BMI. */
export type Build = 'slim' | 'average' | 'stocky' | 'tank';

/** Self-reported fitness vibe for Quick MeLO. */
export type Fitness = 'couch' | 'casual' | 'active' | 'beast';

/** Silly comedy modifiers (max 2 on QuickStats). */
export type Trait =
  | 'caffeinated'
  | 'stubborn'
  | 'afraidOfBirds'
  | 'dadJokeEnergy'
  | 'clumsy';

export type HairStyle =
  | 'bald'
  | 'short'
  | 'messy'
  | 'ponytail'
  | 'afro'
  | 'mohawk'
  | 'bun'
  | 'long';

export type DominantHand = 'left' | 'right' | 'ambidextrous';

/** Always-visible creator fields. */
export interface QuickStats {
  /** Centimeters, clamped conceptually to 140–210. */
  heightCm: number;
  build: Build;
  /** Years, clamped conceptually to 5–100. */
  age: number;
  bodyType: BodyType;
  fitness: Fitness;
  /** At most two comedy traits. */
  traits: Trait[];
  /** Hex color, e.g. `#c68642`. */
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitColor: string;
  name?: string;
}

/** Optional “Nerd out” panel — missing fields derive from Quick. */
export interface AdvancedStats {
  pushUps: number;
  cardioFeel: number;
  reaction: number;
  combatSports: number;
  sleepHours: number;
  caffeine: number;
  fearOfAnimals: number;
  stubbornness: number;
  clumsiness: number;
  dominantHand: DominantHand;
}

/** Human-readable concept data retained alongside the compact avatar config. */
export interface CharacterBrief {
  concept: string;
  visualBrief: string;
}

export interface AvatarConfig {
  quick: QuickStats;
  advanced?: Partial<AdvancedStats>;
  brief?: CharacterBrief;
}

/** Combat attributes ~0–100 after soft caps + traits. */
export interface CombatAttrs {
  power: number;
  speed: number;
  stamina: number;
  grit: number;
  chaos: number;
  crit: number;
}

/** Parametric scales for the chunky voxel mini-fig mesh. */
export interface MeshParams {
  /** Source profile retained so the renderer can shape the silhouette, not just scale it. */
  bodyType?: BodyType;
  build?: Build;
  /** Uniform world scale derived from the character's entered height. */
  heightScale?: number;
  legsY: number;
  torsoY: number;
  torsoXZ: number;
  limbThickness: number;
  headScale: number;
  postureLean: number;
  idleBobAmp: number;
}

export interface MeLOResult {
  /** Jokey ELO-ish score in 400–1600. */
  score: number;
  label: string;
  breakdown: Record<string, number>;
}
