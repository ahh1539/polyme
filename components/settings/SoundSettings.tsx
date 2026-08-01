'use client'

import { AudioManager } from '@/lib/audio/manager'
import { useAudioStore } from '@/lib/store/audio-store'

type SoundSettingsProps = {
  className?: string
  /** Tighter padding for overlays. */
  compact?: boolean
}

/**
 * Shared mute + music/SFX sliders. Used by settings modal and battle pause overlay.
 */
export function SoundSettings({
  className = '',
  compact = false,
}: SoundSettingsProps) {
  const muted = useAudioStore((s) => s.muted)
  const musicVolume = useAudioStore((s) => s.musicVolume)
  const sfxVolume = useAudioStore((s) => s.sfxVolume)
  const setMuted = useAudioStore((s) => s.setMuted)
  const setMusicVolume = useAudioStore((s) => s.setMusicVolume)
  const setSfxVolume = useAudioStore((s) => s.setSfxVolume)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)

  const click = () => {
    AudioManager.unlock()
    AudioManager.playSfx('uiClick')
  }

  return (
    <div
      className={[
        'rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] text-[var(--poly-ink)] shadow-[4px_4px_0_var(--poly-ink)]',
        compact ? 'p-3' : 'p-4',
        className,
      ].join(' ')}
      onPointerDown={() => AudioManager.unlock()}
    >
      <div className="flex items-center gap-2">
        <h3 className="font-display text-lg font-bold tracking-tight">Sound</h3>
        <button
          type="button"
          onClick={() => {
            click()
            toggleMuted()
          }}
          className="ml-auto rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-1.5 text-sm font-black uppercase tracking-wide shadow-[2px_2px_0_var(--poly-ink)] transition active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          aria-pressed={muted}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
      </div>

      <div className={compact ? 'mt-3 space-y-2' : 'mt-4 space-y-3'}>
        <label className="flex items-center gap-3 text-xs font-black uppercase tracking-wide">
          <span className="w-12 shrink-0">Music</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={musicVolume}
            disabled={muted}
            onChange={(e) => {
              setMusicVolume(Number(e.target.value))
            }}
            onPointerUp={click}
            className="poly-slider h-3 w-full cursor-pointer disabled:opacity-40"
          />
        </label>
        <label className="flex items-center gap-3 text-xs font-black uppercase tracking-wide">
          <span className="w-12 shrink-0">SFX</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={sfxVolume}
            disabled={muted}
            onChange={(e) => {
              setSfxVolume(Number(e.target.value))
            }}
            onPointerUp={click}
            className="poly-slider h-3 w-full cursor-pointer disabled:opacity-40"
          />
        </label>
      </div>

      {muted && (
        <button
          type="button"
          className="mt-3 text-xs font-bold text-[var(--poly-coral-deep)] underline underline-offset-2"
          onClick={() => {
            click()
            setMuted(false)
          }}
        >
          Tap to unmute
        </button>
      )}
    </div>
  )
}
