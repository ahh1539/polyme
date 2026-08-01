import { describe, expect, it } from 'vitest';
import {
  createUniqueRandomizedName,
  RANDOMIZED_PERSON_NAMES,
} from '@/lib/avatar/names';

describe('randomized character names', () => {
  it('keeps an unused real name when the randomizer suggests it', () => {
    expect(createUniqueRandomizedName('Alex')).toBe('Alex');
  });

  it('skips names already used by the roster without adding a suffix', () => {
    const name = createUniqueRandomizedName('Alex', ['alex']);

    expect(RANDOMIZED_PERSON_NAMES).toContain(name);
    expect(name).not.toMatch(/\d/);
    expect(name.toLocaleLowerCase()).not.toBe('alex');
  });

  it('normalizes whitespace and falls back to a real name', () => {
    const name = createUniqueRandomizedName('  PolyMe  ');

    expect(RANDOMIZED_PERSON_NAMES).toContain(name);
    expect(name).not.toMatch(/\d/);
  });
});
