'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useAvatarStore } from '@/lib/store/avatar-store';
import type { AvatarConfig } from '@/lib/avatar/types';

export type SavedCharacter = {
  id: string;
  name: string;
  savedAt: number;
  config: AvatarConfig;
};

type SavedCharactersState = {
  savedCharacters: SavedCharacter[];
  saveCurrentAsNew: (name?: string) => string;
  updateSlot: (id: string, config: AvatarConfig, name?: string) => void;
  loadSlot: (id: string) => void;
  renameSlot: (id: string, name: string) => void;
  deleteSlot: (id: string) => void;
};

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneConfig(config: AvatarConfig): AvatarConfig {
  return {
    quick: { ...config.quick, traits: [...config.quick.traits] },
    ...(config.advanced ? { advanced: { ...config.advanced } } : {}),
  };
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

      saveCurrentAsNew: (name) => {
        const config = cloneConfig(useAvatarStore.getState().config);
        const id = createId();
        const resolvedName = name?.trim() || config.quick.name?.trim() || 'Unnamed build';
        const entry: SavedCharacter = {
          id,
          name: resolvedName,
          savedAt: Date.now(),
          config,
        };
        set({ savedCharacters: [entry, ...get().savedCharacters] });
        return id;
      },

      updateSlot: (id, config, name) => {
        const cloned = cloneConfig(config);
        set({
          savedCharacters: get().savedCharacters.map((s) =>
            s.id === id
              ? { ...s, config: cloned, savedAt: Date.now(), ...(name?.trim() ? { name: name.trim() } : {}) }
              : s,
          ),
        });
      },

      loadSlot: (id) => {
        const slot = get().savedCharacters.find((s) => s.id === id);
        if (!slot) return;
        useAvatarStore.getState().setConfig(cloneConfig(slot.config));
      },

      renameSlot: (id, name) => {
        const trimmed = name.trim();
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
        const list = Array.isArray(p.savedCharacters) ? p.savedCharacters : [];
        const clean = list.filter(
          (s): s is SavedCharacter =>
            !!s &&
            typeof (s as SavedCharacter).id === 'string' &&
            typeof (s as SavedCharacter).name === 'string' &&
            !!(s as SavedCharacter).config?.quick,
        );
        return { ...current, savedCharacters: clean };
      },
    },
  ),
);
