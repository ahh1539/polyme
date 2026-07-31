'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useAvatarStore } from '@/lib/store/avatar-store';
import type { AvatarConfig } from '@/lib/avatar/types';
import {
  QUICK_NAME_MAX_LENGTH,
  sanitizeAvatarConfig,
} from '@/lib/avatar/validation';

export type SavedCharacter = {
  id: string;
  name: string;
  savedAt: number;
  config: AvatarConfig;
};

type SavedCharactersState = {
  savedCharacters: SavedCharacter[];
  saveCurrentAsNew: (name?: string, config?: AvatarConfig) => string;
  updateSlot: (id: string, config: AvatarConfig, name?: string) => void;
  loadSlot: (id: string) => void;
  renameSlot: (id: string, name: string) => void;
  deleteSlot: (id: string) => void;
};

const MAX_SAVED_CHARACTERS = 128;

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneConfig(config: AvatarConfig): AvatarConfig {
  return {
    quick: { ...config.quick, traits: [...config.quick.traits] },
    ...(config.advanced ? { advanced: { ...config.advanced } } : {}),
    ...(config.brief ? { brief: { ...config.brief } } : {}),
  };
}

function cleanSavedName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= QUICK_NAME_MAX_LENGTH ? name : null;
}

export function sanitizeSavedCharacters(value: unknown): SavedCharacter[] {
  if (!Array.isArray(value)) return [];

  const clean: SavedCharacter[] = [];
  const seenIds = new Set<string>();
  for (const candidate of value.slice(0, MAX_SAVED_CHARACTERS * 2)) {
    if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
      continue;
    }
    const record = candidate as Record<string, unknown>;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    const name = cleanSavedName(record.name);
    const savedAt = record.savedAt;
    const config = sanitizeAvatarConfig(record.config);
    if (
      !id ||
      id.length > 128 ||
      seenIds.has(id) ||
      !name ||
      typeof savedAt !== 'number' ||
      !Number.isSafeInteger(savedAt) ||
      savedAt < 0 ||
      !config
    ) {
      continue;
    }

    seenIds.add(id);
    clean.push({ id, name, savedAt, config });
    if (clean.length >= MAX_SAVED_CHARACTERS) break;
  }
  return clean;
}

function ssrSafeStorage() {
  return createJSONStorage(() => {
    if (typeof window === 'undefined') {
      return {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      };
    }
    return localStorage;
  });
}

export const useSavedCharactersStore = create<SavedCharactersState>()(
  persist(
    (set, get) => ({
      savedCharacters: [],

      saveCurrentAsNew: (name, config) => {
        const source = config ?? useAvatarStore.getState().config;
        const cloned = cloneConfig(source);
        const id = createId();
        const resolvedName =
          name?.trim() || cloned.quick.name?.trim() || 'Unnamed build';
        const entry: SavedCharacter = {
          id,
          name: resolvedName.slice(0, QUICK_NAME_MAX_LENGTH),
          savedAt: Date.now(),
          config: cloned,
        };
        set({
          savedCharacters: [entry, ...get().savedCharacters].slice(
            0,
            MAX_SAVED_CHARACTERS,
          ),
        });
        return id;
      },

      updateSlot: (id, config, name) => {
        const cloned = cloneConfig(config);
        set({
          savedCharacters: get().savedCharacters.map((s) => {
            if (s.id !== id) return s;
            const cleanName = cleanSavedName(name);
            return {
              ...s,
              config: cloned,
              savedAt: Date.now(),
              ...(cleanName ? { name: cleanName } : {}),
            };
          }),
        });
      },

      loadSlot: (id) => {
        const slot = get().savedCharacters.find((s) => s.id === id);
        if (!slot) return;
        useAvatarStore.getState().setConfig(cloneConfig(slot.config));
      },

      renameSlot: (id, name) => {
        const trimmed = cleanSavedName(name);
        if (!trimmed) return;
        set({
          savedCharacters: get().savedCharacters.map((s) =>
            s.id === id ? { ...s, name: trimmed } : s,
          ),
        });
      },

      deleteSlot: (id) => {
        set({ savedCharacters: get().savedCharacters.filter((s) => s.id !== id) });
      },
    }),
    {
      name: 'polyme-saved-characters',
      storage: ssrSafeStorage(),
      partialize: (state) => ({ savedCharacters: state.savedCharacters }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<{ savedCharacters: unknown }>;
        return {
          ...current,
          savedCharacters: sanitizeSavedCharacters(p.savedCharacters),
        };
      },
    },
  ),
);
