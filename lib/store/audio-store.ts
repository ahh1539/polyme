'use client'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { AudioManager } from '@/lib/audio/manager'

type AudioPrefs = {
  muted: boolean
  musicVolume: number
  sfxVolume: number
}

type AudioStore = AudioPrefs & {
  setMuted: (muted: boolean) => void
  setMusicVolume: (musicVolume: number) => void
  setSfxVolume: (sfxVolume: number) => void
  toggleMuted: () => void
  /** Push current prefs into the singleton AudioManager. */
  syncToManager: () => void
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

function applyToManager(prefs: AudioPrefs): void {
  AudioManager.setMuted(prefs.muted)
  AudioManager.setMusicVolume(prefs.musicVolume)
  AudioManager.setSfxVolume(prefs.sfxVolume)
}

export const useAudioStore = create<AudioStore>()(
  persist(
    (set, get) => ({
      muted: false,
      musicVolume: 0.55,
      sfxVolume: 0.75,

      setMuted: (muted) => {
        set({ muted })
        AudioManager.setMuted(muted)
      },
      setMusicVolume: (musicVolume) => {
        const v = clamp01(musicVolume)
        set({ musicVolume: v })
        AudioManager.setMusicVolume(v)
      },
      setSfxVolume: (sfxVolume) => {
        const v = clamp01(sfxVolume)
        set({ sfxVolume: v })
        AudioManager.setSfxVolume(v)
      },
      toggleMuted: () => {
        const muted = !get().muted
        set({ muted })
        AudioManager.setMuted(muted)
      },
      syncToManager: () => {
        const { muted, musicVolume, sfxVolume } = get()
        applyToManager({ muted, musicVolume, sfxVolume })
      },
    }),
    {
      name: 'polyme-audio',
      storage: ssrSafeStorage(),
      partialize: (state): AudioPrefs => ({
        muted: state.muted,
        musicVolume: state.musicVolume,
        sfxVolume: state.sfxVolume,
      }),
      onRehydrateStorage: () => (state) => {
        state?.syncToManager()
      },
    },
  ),
)

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n))
}
