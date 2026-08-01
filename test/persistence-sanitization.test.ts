import { describe, expect, it } from 'vitest';
import { defaultAvatarConfig } from '@/lib/avatar/defaults';
import { sanitizeAvatarConfig } from '@/lib/avatar/validation';
import { sanitizePersistedBattlePrefs } from '@/lib/store/battle-store';
import { sanitizeSavedCharacters } from '@/lib/store/saved-characters-store';

describe('persisted state sanitization', () => {
  it('accepts valid avatars, trims names, and rejects unsafe quick stats', () => {
    const valid = defaultAvatarConfig();
    valid.quick.name = '  Riley  ';
    expect(sanitizeAvatarConfig(valid)?.quick.name).toBe('Riley');

    expect(
      sanitizeAvatarConfig({
        ...valid,
        quick: { ...valid.quick, outfitColor: 'url(javascript:alert(1))' },
      }),
    ).toBeNull();
    expect(
      sanitizeAvatarConfig({
        ...valid,
        quick: { ...valid.quick, heightCm: 9_999 },
      }),
    ).toBeNull();

    const salvageable = sanitizeAvatarConfig({
      ...valid,
      advanced: { reaction: Number.POSITIVE_INFINITY },
    });
    expect(salvageable?.quick.name).toBe('Riley');
    expect(salvageable?.advanced).toBeUndefined();
  });

  it('clamps persisted battle counts and filters unknown or duplicate enemies', () => {
    const current = {
      scenarioId: 'gorillas',
      arenaId: 'plains' as const,
      cloneCount: 20,
      battleMode: 'auto' as const,
      customEnemies: [{ kind: 'gorilla' as const, count: 5 }],
      opponentConfig: null,
      opponentCloneCount: 10,
    };
    const clean = sanitizePersistedBattlePrefs(
      {
        scenarioId: 'nba',
        arenaId: 'city',
        cloneCount: 999,
        battleMode: 'hybrid',
        customEnemies: [
          { kind: 'bear', count: 999 },
          { kind: 'bear', count: 2 },
          { kind: 'not-real', count: 999_999 },
          { kind: 'goose', count: 2.9 },
        ],
      },
      current,
    );

    expect(clean).toEqual({
      scenarioId: 'nba',
      arenaId: 'city',
      cloneCount: 25,
      battleMode: 'hybrid',
      customEnemies: [
        { kind: 'bear', count: 6 },
        { kind: 'goose', count: 2 },
      ],
      opponentConfig: null,
      opponentCloneCount: 10,
    });

    expect(
      sanitizePersistedBattlePrefs(
        { scenarioId: 'unknown', arenaId: 'moon', cloneCount: Number.NaN },
        current,
      ),
    ).toMatchObject(current);
  });

  it('keeps only bounded, unique, fully valid saved character slots', () => {
    const config = defaultAvatarConfig();
    const candidates = Array.from({ length: 140 }, (_, index) => ({
      id: `slot-${index}`,
      name: ` Fighter ${index} `,
      savedAt: 1_700_000_000_000 + index,
      config,
    }));
    candidates.splice(1, 0, {
      id: 'slot-0',
      name: 'Duplicate',
      savedAt: 1_700_000_000_001,
      config,
    });
    candidates.splice(2, 0, {
      id: 'unsafe',
      name: 'Unsafe',
      savedAt: 1_700_000_000_002,
      config: {
        ...config,
        quick: { ...config.quick, skinTone: 'transparent; color: red' },
      },
    });

    const clean = sanitizeSavedCharacters(candidates);
    expect(clean).toHaveLength(128);
    expect(clean[0]?.name).toBe('Fighter 0');
    expect(clean[0]?.sourceKey).toBe('slot-0');
    expect(new Set(clean.map((slot) => slot.id)).size).toBe(clean.length);
    expect(clean.some((slot) => slot.id === 'unsafe')).toBe(false);
  });
});
