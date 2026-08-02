'use client'

import { useState } from 'react'
import { profileFallbackTone, profileInitials } from '@/lib/profile/avatar'

const sizeClasses = {
  sm: 'size-9 rounded-lg border-2 text-sm',
  md: 'size-11 rounded-xl border-[3px] text-xl',
  lg: 'size-12 rounded-xl border-[3px] text-2xl',
} as const

export function ProfileAvatar({
  image,
  name,
  size = 'md',
  className = '',
}: {
  image?: string | null
  name: string
  size?: keyof typeof sizeClasses
  className?: string
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const usableImage = image?.trim() || null

  const classes = `${sizeClasses[size]} shrink-0 border-[var(--poly-ink)] object-cover ${className}`
  const accessibleName = `${name.trim() || 'PolyMe player'} avatar`

  if (usableImage && failedImage !== usableImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={usableImage}
        alt=""
        aria-hidden
        className={classes}
        onError={() => setFailedImage(usableImage)}
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={accessibleName}
      className={`grid place-items-center border-[var(--poly-ink)] font-display font-bold ${profileFallbackTone(name)} ${classes.replace('object-cover', '')}`}
    >
      {profileInitials(name)}
    </span>
  )
}
