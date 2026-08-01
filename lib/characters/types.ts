import type { AvatarConfig } from '@/lib/avatar/types';
import {
  QUICK_NAME_MAX_LENGTH,
  sanitizeAvatarConfig,
} from '@/lib/avatar/validation';

export const MAX_SAVED_CHARACTERS = 128;
export const CHARACTER_SOURCE_KEY_MAX_LENGTH = 128;

export class CharacterConflictError extends Error {
  constructor() {
    super('A character with this identity already exists.');
    this.name = 'CharacterConflictError';
  }
}

export type CharacterDto = {
  id: string;
  sourceKey: string;
  name: string;
  savedAt: number;
  config: AvatarConfig;
};

/** The client keeps a stable local identity and the server UUID separately. */
export type SavedCharacter = CharacterDto & {
  cloudId?: string;
};

export type CharacterWrite = {
  sourceKey?: unknown;
  name?: unknown;
  config?: unknown;
};

export function cloneConfig(config: AvatarConfig): AvatarConfig {
  return {
    quick: { ...config.quick, traits: [...config.quick.traits] },
    ...(config.advanced ? { advanced: { ...config.advanced } } : {}),
    ...(config.brief ? { brief: { ...config.brief } } : {}),
  };
}

export function cleanCharacterName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= QUICK_NAME_MAX_LENGTH ? name : null;
}

export function cleanSourceKey(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const sourceKey = value.trim();
  return sourceKey.length >= 1 && sourceKey.length <= CHARACTER_SOURCE_KEY_MAX_LENGTH
    ? sourceKey
    : null;
}

function configWithName(config: AvatarConfig, name: string): AvatarConfig {
  const cloned = cloneConfig(config);
  return {
    ...cloned,
    quick: { ...cloned.quick, name },
  };
}

export function sanitizeCharacterWrite(
  value: unknown,
  fallbackSourceKey?: string,
): { sourceKey: string; name: string; config: AvatarConfig } | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as CharacterWrite;
  const config = sanitizeAvatarConfig(record.config);
  if (!config) return null;

  const name = cleanCharacterName(record.name) ?? cleanCharacterName(config.quick.name);
  const sourceKey = cleanSourceKey(record.sourceKey) ?? cleanSourceKey(fallbackSourceKey);
  if (!name || !sourceKey) return null;

  return { sourceKey, name, config: configWithName(config, name) };
}

export function sanitizeSavedCharacter(value: unknown): SavedCharacter | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id.trim() : '';
  const sourceKey = cleanSourceKey(record.sourceKey) ?? cleanSourceKey(id);
  const name = cleanCharacterName(record.name);
  const savedAt = record.savedAt;
  const config = sanitizeAvatarConfig(record.config);
  const cloudId = typeof record.cloudId === 'string' && record.cloudId.trim()
    ? record.cloudId.trim()
    : undefined;

  if (
    !id ||
    id.length > CHARACTER_SOURCE_KEY_MAX_LENGTH ||
    !sourceKey ||
    !name ||
    typeof savedAt !== 'number' ||
    !Number.isSafeInteger(savedAt) ||
    savedAt < 0 ||
    !config ||
    (cloudId !== undefined && cloudId.length > 128)
  ) {
    return null;
  }

  return {
    id,
    sourceKey,
    cloudId,
    name,
    savedAt,
    config: configWithName(config, name),
  };
}

export function sanitizeSavedCharacters(value: unknown): SavedCharacter[] {
  if (!Array.isArray(value)) return [];

  const clean: SavedCharacter[] = [];
  const seenIds = new Set<string>();
  const seenSourceKeys = new Set<string>();

  for (const candidate of value.slice(0, MAX_SAVED_CHARACTERS * 2)) {
    const character = sanitizeSavedCharacter(candidate);
    if (
      !character ||
      seenIds.has(character.id) ||
      seenSourceKeys.has(character.sourceKey)
    ) {
      continue;
    }
    seenIds.add(character.id);
    seenSourceKeys.add(character.sourceKey);
    clean.push(character);
    if (clean.length >= MAX_SAVED_CHARACTERS) break;
  }
  return clean;
}

export function characterDtoToSavedCharacter(dto: CharacterDto): SavedCharacter {
  return {
    ...dto,
    id: dto.sourceKey,
    cloudId: dto.id,
    config: cloneConfig(dto.config),
  };
}
