import type {
  AdvancedStats,
  AvatarConfig,
  BodyType,
  Build,
  CombatAttrs,
  Fitness,
  MeLOResult,
  QuickStats,
  Trait,
} from './types';

const FITNESS_BASE: Record<
  Fitness,
  Pick<CombatAttrs, 'power' | 'speed' | 'stamina' | 'grit' | 'chaos' | 'crit'>
> = {
  couch: { power: 28, speed: 30, stamina: 25, grit: 35, chaos: 45, crit: 28 },
  casual: { power: 42, speed: 44, stamina: 45, grit: 42, chaos: 40, crit: 40 },
  active: { power: 58, speed: 60, stamina: 62, grit: 55, chaos: 35, crit: 52 },
  beast: { power: 72, speed: 70, stamina: 75, grit: 68, chaos: 30, crit: 62 },
};

const BUILD_MOD: Record<Build, Partial<CombatAttrs>> = {
  slim: { power: -6, speed: 8, stamina: 2, grit: -2 },
  average: {},
  stocky: { power: 8, speed: -4, stamina: 2, grit: 6 },
  tank: { power: 14, speed: -10, stamina: -2, grit: 12, chaos: -4 },
};

const BODY_MOD: Record<BodyType, Partial<CombatAttrs>> = {
  bean: { chaos: 10, grit: -4, speed: 4 },
  brick: { grit: 6, power: 4, chaos: -4 },
  lanky: { speed: 10, crit: 4, power: -4 },
  tank: { power: 10, grit: 8, speed: -8, stamina: 4 },
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function softCap(n: number, soft = 85, hard = 100): number {
  if (n <= soft) return n;
  const over = n - soft;
  return Math.min(hard, soft + over * 0.45);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Map Quick vibe → synthetic Advanced so skipping the panel never punishes. */
export function deriveAdvancedFromQuick(quick: QuickStats): AdvancedStats {
  const fitnessIdx = { couch: 0, casual: 1, active: 2, beast: 3 }[quick.fitness];
  const buildPower = { slim: 0.35, average: 0.5, stocky: 0.7, tank: 0.85 }[
    quick.build
  ];

  const base = 22 + fitnessIdx * 18;
  const traits = new Set(quick.traits);

  return {
    pushUps: clamp(Math.round(base * 0.9 + buildPower * 40), 0, 100),
    cardioFeel: clamp(Math.round(base + (quick.bodyType === 'lanky' ? 8 : 0)), 0, 100),
    reaction: clamp(
      Math.round(48 + fitnessIdx * 10 - Math.abs(quick.age - 25) * 0.25),
      0,
      100,
    ),
    combatSports: clamp(Math.round(12 + fitnessIdx * 14), 0, 100),
    sleepHours: 7,
    caffeine: traits.has('caffeinated') ? 78 : 40,
    fearOfAnimals: traits.has('afraidOfBirds') ? 82 : 35,
    stubbornness: traits.has('stubborn') ? 80 : 40,
    clumsiness: traits.has('clumsy') ? 75 : 28,
    dominantHand: 'right',
  };
}

/** Quick-derived advanced merged with any user overrides (Advanced panel). */
export function resolveAdvanced(config: AvatarConfig): AdvancedStats {
  const derived = deriveAdvancedFromQuick(config.quick);
  return { ...derived, ...config.advanced };
}

function ageDeclineFactor(age: number): number {
  // Stay near peak through the mid-30s, then make the decline increasingly
  // noticeable without introducing another set of hard age buckets.
  const normalized = clamp((age - 35) / 65, 0, 1);
  return normalized ** 1.5;
}

function ageFlavor(age: number): Partial<CombatAttrs> {
  // Jokey capability shifts — never shaming. Soft and small.
  if (age < 14) return { speed: 6, chaos: 12, grit: -6, power: -8 };
  if (age < 22) return { speed: 6, chaos: 6, crit: 4 };

  const decline = ageDeclineFactor(age);
  return {
    power: -8 * decline,
    speed: -14 * decline,
    stamina: 2 - 12 * decline,
    grit: 2 - 3 * decline,
    crit: -12 * decline,
  };
}

function applyTraitMods(attrs: CombatAttrs, traits: Trait[]): CombatAttrs {
  const next = { ...attrs };
  for (const trait of traits.slice(0, 2)) {
    switch (trait) {
      case 'caffeinated':
        next.speed += 10;
        next.chaos += 12;
        next.crit -= 4;
        break;
      case 'stubborn':
        next.grit += 14;
        next.stamina += 4;
        next.speed -= 2;
        break;
      case 'afraidOfBirds':
        // Wildlife morale hook later; still nudges chaos / grit slightly.
        next.chaos += 6;
        next.grit -= 4;
        break;
      case 'dadJokeEnergy':
        next.grit += 6;
        next.chaos += 8;
        next.crit += 2;
        break;
      case 'clumsy':
        next.chaos += 16;
        next.crit -= 8;
        next.speed -= 4;
        break;
    }
  }
  return next;
}

function applyAdvanced(attrs: CombatAttrs, adv: AdvancedStats): CombatAttrs {
  const sleepFactor = clamp(adv.sleepHours / 8, 0.55, 1.15);
  // Low sleep = glass-cannon chaos
  const sleepChaos = adv.sleepHours <= 4 ? 14 : adv.sleepHours <= 5.5 ? 6 : 0;
  const sleepStaminaPenalty = adv.sleepHours <= 4 ? -12 : adv.sleepHours <= 5.5 ? -5 : 0;

  const handBias =
    adv.dominantHand === 'ambidextrous' ? 3 : adv.dominantHand === 'left' ? 1 : 0;

  return {
    power:
      attrs.power +
      (adv.pushUps - 50) * 0.28 +
      (adv.combatSports - 40) * 0.22 +
      handBias,
    speed:
      attrs.speed +
      (adv.cardioFeel - 50) * 0.18 +
      (adv.reaction - 50) * 0.22 +
      (adv.caffeine - 40) * 0.12,
    stamina:
      attrs.stamina +
      (adv.cardioFeel - 50) * 0.3 +
      sleepStaminaPenalty +
      (sleepFactor - 1) * 10,
    grit:
      attrs.grit +
      (adv.stubbornness - 40) * 0.28 +
      (adv.combatSports - 40) * 0.18,
    chaos:
      attrs.chaos +
      (adv.clumsiness - 30) * 0.3 +
      (adv.caffeine - 40) * 0.16 +
      sleepChaos +
      (adv.fearOfAnimals - 35) * 0.08,
    crit:
      attrs.crit +
      (adv.reaction - 50) * 0.28 +
      (adv.caffeine > 70 ? -6 : 0) +
      handBias * 0.5,
  };
}

function finalizeAttrs(raw: CombatAttrs): CombatAttrs {
  return {
    power: round1(softCap(clamp(raw.power, 5, 110))),
    speed: round1(softCap(clamp(raw.speed, 5, 110))),
    stamina: round1(softCap(clamp(raw.stamina, 5, 110))),
    grit: round1(softCap(clamp(raw.grit, 5, 110))),
    chaos: round1(softCap(clamp(raw.chaos, 5, 110))),
    crit: round1(softCap(clamp(raw.crit, 5, 110))),
  };
}

export function computeCombatAttrs(config: AvatarConfig): CombatAttrs {
  const { quick } = config;
  const base = { ...FITNESS_BASE[quick.fitness] };

  const withBuild = mergeMods(base, BUILD_MOD[quick.build]);
  const withBody = mergeMods(withBuild, BODY_MOD[quick.bodyType]);
  const withAge = mergeMods(withBody, ageFlavor(quick.age));

  // Absolute (non-weight-class) combat: taller ≈ more mass, reach, and stride.
  // Keep the swing small — fitness and age dominate; height is a mild nudge.
  const heightNorm = (clamp(quick.heightCm, 140, 210) - 175) / 35;
  withAge.power += heightNorm * 0.7;
  withAge.speed += heightNorm * 0.4;
  withAge.crit += heightNorm * 0.25;

  const adv = resolveAdvanced(config);
  const withAdv = applyAdvanced(withAge, adv);
  const withTraits = applyTraitMods(withAdv, quick.traits);
  return finalizeAttrs(withTraits);
}

function mergeMods(
  base: CombatAttrs,
  mods: Partial<CombatAttrs>,
): CombatAttrs {
  return {
    power: base.power + (mods.power ?? 0),
    speed: base.speed + (mods.speed ?? 0),
    stamina: base.stamina + (mods.stamina ?? 0),
    grit: base.grit + (mods.grit ?? 0),
    chaos: base.chaos + (mods.chaos ?? 0),
    crit: base.crit + (mods.crit ?? 0),
  };
}

function pickLabel(attrs: CombatAttrs, quick: QuickStats): string {
  const entries: [keyof CombatAttrs, number][] = [
    ['power', attrs.power],
    ['speed', attrs.speed],
    ['stamina', attrs.stamina],
    ['grit', attrs.grit],
    ['chaos', attrs.chaos],
    ['crit', attrs.crit],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  const [top, topVal] = entries[0]!;
  const second = entries[1]![0];

  if (quick.fitness === 'couch' && attrs.grit >= 50) {
    return 'couch potato legend';
  }
  if (top === 'crit' && topVal >= 60) {
    return 'gamer reflexes menace';
  }
  if (top === 'chaos' && second === 'speed') {
    return 'mid-chaos menace';
  }
  if (top === 'chaos') {
    return attrs.chaos >= 70 ? 'banana-peel warlord' : 'mid-chaos menace';
  }
  if (top === 'grit') {
    return 'refuse-to-die legend';
  }
  if (top === 'power') {
    return quick.fitness === 'beast' ? 'gym-lore titan' : 'pocket powerhouse';
  }
  if (top === 'speed') {
    return 'caffeine comet';
  }
  if (top === 'stamina') {
    return 'cardio cryptid';
  }
  if (quick.traits.includes('afraidOfBirds')) {
    return 'goose-mode survivor';
  }
  if (quick.traits.includes('dadJokeEnergy')) {
    return 'punishment specialist';
  }
  return 'solidly mid menace';
}

/**
 * MeLO: jokey ELO-ish rating from combat attrs.
 * Quick alone is enough; Advanced only refines derived defaults.
 */
function weightedCombatAverage(attrs: CombatAttrs): number {
  // Weighted blend — chaos counts less toward “skill”, grit/stamina more durable.
  const weighted =
    attrs.power * 1.1 +
    attrs.speed * 1.05 +
    attrs.stamina * 1.15 +
    attrs.grit * 1.2 +
    attrs.crit * 0.95 +
    attrs.chaos * 0.55;

  const weightSum = 1.1 + 1.05 + 1.15 + 1.2 + 0.95 + 0.55;
  return weighted / weightSum;
}

/**
 * The same unit-rating math used by player MeLO, for non-human enemies whose
 * combat attrs already exist. HP stays in the battle simulation; this number
 * is an apples-to-apples skill profile, not a prediction of a matchup.
 */
export function estimateMeLOFromCombatAttrs(attrs: CombatAttrs): number {
  const avg = weightedCombatAverage(attrs);
  const rawScore = 400 + (avg / 100) * 1200;
  return Math.round(clamp(rawScore, 400, 1600));
}

export function computeMeLO(config: AvatarConfig): MeLOResult {
  const attrs = computeCombatAttrs(config);
  const adv = resolveAdvanced(config);
  const avg = weightedCombatAverage(attrs);
  const score = estimateMeLOFromCombatAttrs(attrs);

  const breakdown: Record<string, number> = {
    power: attrs.power,
    speed: attrs.speed,
    stamina: attrs.stamina,
    grit: attrs.grit,
    chaos: attrs.chaos,
    crit: attrs.crit,
    fitnessBase: FITNESS_BASE[config.quick.fitness].power,
    pushUps: adv.pushUps,
    cardioFeel: adv.cardioFeel,
    reaction: adv.reaction,
    combatSports: adv.combatSports,
    sleepHours: adv.sleepHours,
    caffeine: adv.caffeine,
    fearOfAnimals: adv.fearOfAnimals,
    stubbornness: adv.stubbornness,
    clumsiness: adv.clumsiness,
    weightedAvg: round1(avg),
    score,
  };

  return {
    score,
    label: pickLabel(attrs, config.quick),
    breakdown,
  };
}
