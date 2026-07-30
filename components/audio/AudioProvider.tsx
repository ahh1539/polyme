'use client'

import { useEffect } from 'react'
import { AudioManager } from '@/lib/audio/manager'
import type { SfxName } from '@/lib/audio/procedural'
import { useAudioStore } from '@/lib/store/audio-store'

const CUE_TO_SFX: Record<string, SfxName> = {
  hit: 'hit',
  ko: 'ko',
  attack: 'attack',
  chaos: 'chaos',
  victory: 'victory',
}

/**
 * Unlocks AudioContext on first pointerdown and keeps AudioManager
 * in sync with persisted polyme-audio prefs. Also listens for battle cues.
 */
export function AudioProvider({ children }: { children: React.ReactNode }) {
  const muted = useAudioStore((s) => s.muted)
  const musicVolume = useAudioStore((s) => s.musicVolume)
  const sfxVolume = useAudioStore((s) => s.sfxVolume)
  const syncToManager = useAudioStore((s) => s.syncToManager)

  useEffect(() => {
    AudioManager.bindUnlockOnGesture()
    syncToManager()
  }, [syncToManager])

  useEffect(() => {
    AudioManager.setMuted(muted)
    AudioManager.setMusicVolume(musicVolume)
    AudioManager.setSfxVolume(sfxVolume)
  }, [muted, musicVolume, sfxVolume])

  useEffect(() => {
    const onCue = (e: Event) => {
      const type = (e as CustomEvent<{ type?: string }>).detail?.type
      if (!type) return
      const sfx = CUE_TO_SFX[type]
      if (sfx) AudioManager.playSfx(sfx)
    }
    window.addEventListener('polyme:battle-cue', onCue)
    return () => window.removeEventListener('polyme:battle-cue', onCue)
  }, [])

  return <>{children}</>
}
