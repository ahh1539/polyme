'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  defaultAvatarConfig,
  randomizeAvatarConfig,
} from '@/lib/avatar/defaults';
import type {
  AdvancedStats,
  AvatarConfig,
  QuickStats,
} from '@/lib/avatar/types';
import { sanitizeAvatarConfig } from '@/lib/avatar/validation';

type AvatarState = {
  config: AvatarConfig;
  setQuick: (partial: Partial<QuickStats>) => void;
  setAdvanced: (partial: Partial<AdvancedStats>) => void;
  setConfig: (config: AvatarConfig) => void;
  randomize: () => void;
  reset: () => void;
};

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

export const useAvatarStore = create<AvatarState>()(
  persist(
    (set) => ({
      config: defaultAvatarConfig(),

      setQuick: (partial) =>
        set((state) => {
          const traits =
            partial.traits !== undefined
              ? [...new Set(partial.traits)].slice(0, 2)
              : state.config.quick.traits;

          return {
            config: {
              ...state.config,
              quick: {
                ...state.config.quick,
                ...partial,
                traits,
              },
            },
          };
        }),

      setAdvanced: (partial) =>
        set((state) => ({
          config: {
            ...state.config,
            advanced: {
              ...state.config.advanced,
              ...partial,
            },
          },
        })),

      setConfig: (config) => set({ config }),

      randomize: () => set({ config: randomizeAvatarConfig() }),

      reset: () => set({ config: defaultAvatarConfig() }),
    }),
    {
      name: 'polyme-avatar',
      storage: ssrSafeStorage(),
      partialize: (state) => ({ config: state.config }),
      merge: (persisted, current) => {
        const value =
          typeof persisted === 'object' && persisted !== null
            ? (persisted as { config?: unknown }).config
            : undefined;
        return {
          ...current,
          config: sanitizeAvatarConfig(value) ?? current.config,
        };
      },
    },
  ),
);
