'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import {
  listCharacters,
  syncCharacters,
} from '@/lib/characters/client';
import { useSavedCharactersStore } from '@/lib/store/saved-characters-store';

export function CharacterRosterSync() {
  const { status, user } = useAuth();
  const syncingRef = useRef(false);
  const attemptedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (status === 'signed-out') {
      attemptedUserRef.current = null;
      useSavedCharactersStore.getState().clearCloudRoster();
      return;
    }

    if (status !== 'signed-in' || !user || syncingRef.current) return;

    const store = useSavedCharactersStore.getState();
    if (
      store.syncedUserId === user.id &&
      (store.syncStatus === 'synced' || store.syncStatus === 'error')
    ) {
      return;
    }
    if (attemptedUserRef.current === user.id) return;

    attemptedUserRef.current = user.id;
    syncingRef.current = true;
    store.setSyncState({ status: 'syncing' });

    void (async () => {
      try {
        const current = useSavedCharactersStore.getState();
        if (current.syncedUserId && current.syncedUserId !== user.id) {
          current.clearCloudRoster();
        }

        const guestCharacters = useSavedCharactersStore
          .getState()
          .savedCharacters.filter((character) => !character.cloudId)
          .map(({ sourceKey, name, config }) => ({ sourceKey, name, config }));

        const response = guestCharacters.length
          ? await syncCharacters(guestCharacters)
          : await listCharacters();
        useSavedCharactersStore
          .getState()
          .setCloudRoster(user.id, response.characters);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Could not sync your character roster.';
        useSavedCharactersStore
          .getState()
          .setSyncState({ status: 'error', error: message });
      } finally {
        syncingRef.current = false;
      }
    })();
  }, [status, user]);

  return null;
}
