'use client'

import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/components/auth/AuthProvider'
import {
  listCharacters,
  syncCharacters,
} from '@/lib/characters/client'
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store'

/**
 * Imports the guest roster once on sign-in and keeps a generation token so
 * late responses cannot write after sign-out or an account switch.
 */
export function CharacterRosterSync() {
  const { status, user } = useAuth()
  const syncGeneration = useSavedCharactersStore((state) => state.syncGeneration)
  const syncStatus = useSavedCharactersStore((state) => state.syncStatus)
  const syncedUserId = useSavedCharactersStore((state) => state.syncedUserId)
  const generationRef = useRef(0)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const finish = () => setHydrated(true)
    if (useSavedCharactersStore.persist.hasHydrated()) {
      finish()
      return
    }
    return useSavedCharactersStore.persist.onFinishHydration(finish)
  }, [])

  useEffect(() => {
    if (!hydrated) return

    if (status === 'signed-out' || status === 'unavailable') {
      generationRef.current += 1
      useSavedCharactersStore.getState().clearCloudRoster()
      return
    }

    if (status !== 'signed-in' || !user) return

    // Terminal until requestSync() bumps syncGeneration back to idle.
    if (syncedUserId === user.id && syncStatus === 'synced') return
    if (syncStatus === 'syncing' || syncStatus === 'error') return

    const generation = ++generationRef.current
    useSavedCharactersStore.getState().setSyncState({ status: 'syncing' })

    void (async () => {
      try {
        const current = useSavedCharactersStore.getState()
        if (current.syncedUserId && current.syncedUserId !== user.id) {
          current.clearCloudRoster()
        }

        const guestCharacters = useSavedCharactersStore
          .getState()
          .savedCharacters.filter((character) => !character.cloudId)
          .map(({ sourceKey, name, config }) => ({ sourceKey, name, config }))

        const response = guestCharacters.length
          ? await syncCharacters(guestCharacters)
          : await listCharacters()

        if (generation !== generationRef.current) return

        useSavedCharactersStore
          .getState()
          .setCloudRoster(user.id, response.characters)
      } catch (error) {
        if (generation !== generationRef.current) return
        const message =
          error instanceof Error
            ? error.message
            : 'Could not sync your character roster.'
        useSavedCharactersStore
          .getState()
          .setSyncState({ status: 'error', error: message })
      }
    })()
  }, [hydrated, status, user, syncGeneration, syncStatus, syncedUserId])

  return null
}
