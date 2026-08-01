'use client'

import { useCallback } from 'react'
import type { AvatarConfig } from '@/lib/avatar/types'
import {
  createCharacter,
  deleteCharacter,
  updateCharacter,
} from '@/lib/characters/client'
import { cleanCharacterName } from '@/lib/characters/types'
import { useAuth } from '@/components/auth/AuthProvider'
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store'

function cloudIsReady(userId: string | undefined): boolean {
  const state = useSavedCharactersStore.getState()
  return Boolean(
    userId &&
      state.syncedUserId === userId &&
      state.syncStatus === 'synced',
  )
}

function requireCloudReady(userId: string | undefined): void {
  if (!cloudIsReady(userId)) {
    throw new Error('Your cloud roster is still syncing. Try again in a moment.')
  }
}

function requireGuestLocalMutation(
  status: string,
  hasCloudId: boolean,
): void {
  if (hasCloudId || status === 'loading' || status === 'unavailable') {
    throw new Error(
      status === 'loading'
        ? 'Account is still loading. Try again in a moment.'
        : 'Cloud roster is unavailable right now.',
    )
  }
}

export function useCharacterActions() {
  const { status, user } = useAuth()
  const savedCharacters = useSavedCharactersStore((state) => state.savedCharacters)
  const syncStatus = useSavedCharactersStore((state) => state.syncStatus)
  const syncError = useSavedCharactersStore((state) => state.syncError)
  const requestSync = useSavedCharactersStore((state) => state.requestSync)

  const saveAsNew = useCallback(
    async (name?: string, config?: AvatarConfig): Promise<string> => {
      if (status === 'signed-in') {
        requireCloudReady(user?.id)
      } else if (status !== 'signed-out') {
        throw new Error('Account is still loading. Try again in a moment.')
      }

      const store = useSavedCharactersStore.getState()
      const localId = store.saveCurrentAsNew(name, config)
      if (status !== 'signed-in' || !user) return localId

      const created = useSavedCharactersStore
        .getState()
        .savedCharacters.find((character) => character.id === localId)
      if (!created) throw new Error('Could not prepare the character to save.')

      try {
        const cloudCharacter = await createCharacter({
          sourceKey: created.sourceKey,
          name: created.name,
          config: created.config,
        })
        useSavedCharactersStore.getState().replaceSlot(localId, cloudCharacter)
        return localId
      } catch (error) {
        useSavedCharactersStore.getState().deleteSlot(localId)
        throw error
      }
    },
    [status, user],
  )

  const update = useCallback(
    async (id: string, config: AvatarConfig, name?: string): Promise<void> => {
      const current = useSavedCharactersStore
        .getState()
        .savedCharacters.find((character) => character.id === id)
      if (!current) return
      const resolvedName = cleanCharacterName(name) ?? current.name

      if (status === 'signed-in') {
        requireCloudReady(user?.id)
        if (!current.cloudId) {
          throw new Error('This character is still being linked to your account.')
        }
        const cloudCharacter = await updateCharacter(current.cloudId, {
          name: resolvedName,
          config,
        })
        useSavedCharactersStore.getState().replaceSlot(id, cloudCharacter)
        return
      }

      requireGuestLocalMutation(status, Boolean(current.cloudId))
      useSavedCharactersStore.getState().updateSlot(id, config, resolvedName)
    },
    [status, user],
  )

  const rename = useCallback(
    async (id: string, name: string): Promise<void> => {
      const current = useSavedCharactersStore
        .getState()
        .savedCharacters.find((character) => character.id === id)
      if (!current) return
      const resolvedName = cleanCharacterName(name)
      if (!resolvedName) return

      if (status === 'signed-in') {
        requireCloudReady(user?.id)
        if (!current.cloudId) {
          throw new Error('This character is still being linked to your account.')
        }
        const cloudCharacter = await updateCharacter(current.cloudId, {
          name: resolvedName,
          config: current.config,
        })
        useSavedCharactersStore.getState().replaceSlot(id, cloudCharacter)
        return
      }

      requireGuestLocalMutation(status, Boolean(current.cloudId))
      useSavedCharactersStore.getState().renameSlot(id, resolvedName)
    },
    [status, user],
  )

  const remove = useCallback(
    async (id: string): Promise<void> => {
      const current = useSavedCharactersStore
        .getState()
        .savedCharacters.find((character) => character.id === id)
      if (!current) return

      if (status === 'signed-in') {
        requireCloudReady(user?.id)
        if (!current.cloudId) {
          throw new Error('This character is still being linked to your account.')
        }
        await deleteCharacter(current.cloudId)
        useSavedCharactersStore.getState().deleteSlot(id)
        return
      }

      requireGuestLocalMutation(status, Boolean(current.cloudId))
      useSavedCharactersStore.getState().deleteSlot(id)
    },
    [status, user],
  )

  return {
    savedCharacters,
    syncStatus,
    syncError,
    isSignedIn: status === 'signed-in',
    requestSync,
    saveAsNew,
    update,
    rename,
    remove,
  }
}
