'use client'

import { SoundSettings } from '@/components/settings/SoundSettings'

type AudioControlsProps = {
  className?: string
  compact?: boolean
}

/** @deprecated Prefer SoundSettings — kept as a thin alias. */
export function AudioControls({ className, compact }: AudioControlsProps) {
  return <SoundSettings className={className} compact={compact} />
}
