'use client'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useAvatarStore } from '@/lib/store/avatar-store'
import type { AvatarConfig } from '@/lib/avatar/types'
import {
  characterDtoToSavedCharacter,
  cleanCharacterName,
  cloneConfig,
  MAX_SAVED_CHARACTERS,
  sanitizeSavedCharacters,
  type CharacterDto,
  type SavedCharacter,
} from '@/lib/characters/types'

export type { SavedCharacter } from '@/lib/characters/types'
export {
  MAX_SAVED_CHARACTERS,
  sanitizeSavedCharacters,
} from '@/lib/characters/types'

export type RosterSyncStatus = 'idle' | 'syncing' | 'synced' | 'error'

type SavedCharactersState = {
  savedCharacters: SavedCharacter[]
  syncedUserId: string | null
  syncStatus: RosterSyncStatus
  syncError: string | null
  /** Bumped by requestSync() so CharacterRosterSync can retry after errors. */
  syncGeneration: number
  saveCurrentAsNew: (name?: string, config?: AvatarConfig) => string
  updateSlot: (id: string, config: AvatarConfig, name?: string) => void
  loadSlot: (id: string) => void
  renameSlot: (id: string, name: string) => void
  deleteSlot: (id: string) => void
  setCloudRoster: (userId: string, characters: CharacterDto[]) => void
  clearCloudRoster: () => void
  replaceSlot: (id: string, character: CharacterDto) => void
  setSyncState: (state: {
    status: RosterSyncStatus
    error?: string | null
  }) => void
  requestSync: () => void
}

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function ssrSafeStorage() {
  return createJSONStorage(() => {
    if (typeof window === 'undefined') {
      return {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      }
    }
    return localStorage
  })
}

function keepNewest(characters: SavedCharacter[]): SavedCharacter[] {
  return [...characters]
    .sort((left, right) => right.savedAt - left.savedAt)
    .slice(0, MAX_SAVED_CHARACTERS)
}

export const useSavedCharactersStore = create<SavedCharactersState>()(
  persist(
    (set, get) => ({
      savedCharacters: [],
      syncedUserId: null,
      syncStatus: 'idle',
      syncError: null,
      syncGeneration: 0,

      saveCurrentAsNew: (name, config) => {
        const source = config ?? useAvatarStore.getState().config
        const cloned = cloneConfig(source)
        const id = createId()
        const resolvedName =
          name?.trim() || cloned.quick.name?.trim() || 'Unnamed build'
        const cleanName =
          cleanCharacterName(resolvedName) ?? 'Unnamed build'
        const entry: SavedCharacter = {
          id,
          sourceKey: id,
          name: cleanName,
          savedAt: Date.now(),
          config: {
            ...cloned,
            quick: { ...cloned.quick, name: cleanName },
          },
        }
        set({
          savedCharacters: keepNewest([entry, ...get().savedCharacters]),
        })
        return id
      },

      updateSlot: (id, config, name) => {
        const cloned = cloneConfig(config)
        set({
          savedCharacters: get().savedCharacters.map((slot) => {
            if (slot.id !== id) return slot
            const cleanName = cleanCharacterName(name)
            const resolvedName = cleanName ?? slot.name
            return {
              ...slot,
              name: resolvedName,
              config: {
                ...cloned,
                quick: { ...cloned.quick, name: resolvedName },
              },
              savedAt: Date.now(),
            }
          }),
        })
      },

      loadSlot: (id) => {
        const slot = get().savedCharacters.find((character) => character.id === id)
        if (!slot) return
        useAvatarStore.getState().setConfig(cloneConfig(slot.config))
      },

      renameSlot: (id, name) => {
        const trimmed = cleanCharacterName(name)
        if (!trimmed) return
        set({
          savedCharacters: get().savedCharacters.map((slot) =>
            slot.id === id
              ? {
                  ...slot,
                  name: trimmed,
                  config: {
                    ...cloneConfig(slot.config),
                    quick: { ...slot.config.quick, name: trimmed },
                  },
                  savedAt: Date.now(),
                }
              : slot,
          ),
        })
      },

      deleteSlot: (id) => {
        set({
          savedCharacters: get().savedCharacters.filter(
            (slot) => slot.id !== id,
          ),
        })
      },

      setCloudRoster: (userId, characters) => {
        const savedCharacters = sanitizeSavedCharacters(
          characters.map(characterDtoToSavedCharacter),
        )
        set({
          savedCharacters,
          syncedUserId: userId,
          syncStatus: 'synced',
          syncError: null,
        })
      },

      clearCloudRoster: () => {
        if (!get().syncedUserId) return
        set({
          savedCharacters: [],
          syncedUserId: null,
          syncStatus: 'idle',
          syncError: null,
        })
      },

      replaceSlot: (id, character) => {
        const replacement = characterDtoToSavedCharacter(character)
        set({
          savedCharacters: get().savedCharacters.map((slot) =>
            slot.id === id ? replacement : slot,
          ),
        })
      },

      setSyncState: ({ status, error = null }) => {
        set({ syncStatus: status, syncError: error })
      },

      requestSync: () => {
        set((state) => ({
          syncStatus: 'idle',
          syncError: null,
          syncGeneration: state.syncGeneration + 1,
        }))
      },
    }),
    {
      name: 'polyme-saved-characters',
      storage: ssrSafeStorage(),
      partialize: (state) => ({
        savedCharacters: state.savedCharacters,
        syncedUserId: state.syncedUserId,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<{
          savedCharacters: unknown
          syncedUserId: unknown
        }>
        return {
          ...current,
          savedCharacters: sanitizeSavedCharacters(p.savedCharacters),
          syncedUserId:
            typeof p.syncedUserId === 'string' && p.syncedUserId.trim()
              ? p.syncedUserId
              : null,
        }
      },
    },
  ),
)
