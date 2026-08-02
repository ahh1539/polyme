const FALLBACK_TONES = [
  'bg-[var(--poly-banana)] text-[var(--poly-ink)]',
  'bg-[var(--poly-mint)] text-[var(--poly-ink)]',
  'bg-[var(--poly-sky)] text-[var(--poly-ink)]',
  'bg-[var(--poly-coral)] text-white',
] as const

export function profileInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const initials = words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
  return initials || 'P'
}

export function profileFallbackTone(name: string): string {
  const firstCodePoint = name.trim().codePointAt(0) ?? 0
  return FALLBACK_TONES[firstCodePoint % FALLBACK_TONES.length]
}
