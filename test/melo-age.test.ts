import { describe, expect, it } from 'vitest';
import { computeCombatAttrs, computeMeLO } from '@/lib/avatar';
import { defaultAvatarConfig } from '@/lib/avatar/defaults';
import type { AvatarConfig } from '@/lib/avatar/types';

function configAt(age: number, heightCm = 175, advanced?: AvatarConfig['advanced']): AvatarConfig {
  const base = defaultAvatarConfig();
  return {
    ...base,
    advanced,
    quick: { ...base.quick, age, heightCm },
  };
}

function scoreAt(age: number, heightCm = 175, advanced?: AvatarConfig['advanced']): number {
  return computeMeLO(configAt(age, heightCm, advanced)).score;
}

describe('MeLO age and height weighting', () => {
  it('makes advanced age a substantial but smooth adult penalty', () => {
    const ages = [30, 40, 50, 60, 70, 80, 90, 100];
    const scores = ages.map((age) => scoreAt(age));

    for (let index = 1; index < scores.length; index += 1) {
      expect(scores[index]).toBeLessThanOrEqual(scores[index - 1]!);
    }

    expect(scores[0]! - scores.at(-1)!).toBeGreaterThanOrEqual(100);
    expect(scores[0]! - scores.at(-1)!).toBeLessThanOrEqual(150);
  });

  it('avoids adult single-year score cliffs', () => {
    for (let age = 36; age < 100; age += 1) {
      expect(Math.abs(scoreAt(age + 1) - scoreAt(age))).toBeLessThanOrEqual(4);
    }
  });

  it('routes the age decline into combat attributes', () => {
    const prime = computeCombatAttrs(configAt(30));
    const older = computeCombatAttrs(configAt(100));

    expect(older.power).toBeLessThan(prime.power);
    expect(older.speed).toBeLessThan(prime.speed);
    expect(older.stamina).toBeLessThan(prime.stamina);
    expect(older.crit).toBeLessThan(prime.crit);
  });

  it('lets advanced stats recover part of the age penalty', () => {
    const trainedAdvanced: NonNullable<AvatarConfig['advanced']> = {
      pushUps: 80,
      cardioFeel: 80,
      reaction: 80,
      combatSports: 80,
      sleepHours: 8,
      caffeine: 40,
      fearOfAnimals: 35,
      stubbornness: 70,
      clumsiness: 28,
      dominantHand: 'right',
    };

    const defaultOlder = scoreAt(100);
    const trainedOlder = scoreAt(100, 175, trainedAdvanced);
    const trainedPrime = scoreAt(30, 175, trainedAdvanced);

    expect(trainedOlder).toBeGreaterThan(defaultOlder);
    expect(trainedPrime).toBeGreaterThan(trainedOlder);
    expect(trainedPrime - trainedOlder).toBeGreaterThan(80);
  });

  it('treats taller as a mild absolute combat advantage without rivaling age', () => {
    const shortCfg = configAt(30, 140);
    const tallCfg = configAt(30, 210);
    const shortAttrs = computeCombatAttrs(shortCfg);
    const tallAttrs = computeCombatAttrs(tallCfg);
    const short = computeMeLO(shortCfg).score;
    const tall = computeMeLO(tallCfg).score;
    const ageGap = scoreAt(30) - scoreAt(100);

    expect(tallAttrs.power).toBeGreaterThan(shortAttrs.power);
    expect(tallAttrs.speed).toBeGreaterThan(shortAttrs.speed);
    expect(tallAttrs.crit).toBeGreaterThan(shortAttrs.crit);

    expect(tall).toBeGreaterThan(short);
    // Full 140–210 cm swing should stay a few MeLO points, far below age.
    expect(tall - short).toBeLessThanOrEqual(8);
    expect(ageGap).toBeGreaterThan(tall - short);
  });
});
