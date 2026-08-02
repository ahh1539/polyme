import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ProfileAvatar } from '@/components/profile/ProfileAvatar'
import { profileFallbackTone, profileInitials } from '@/lib/profile/avatar'

describe('profile avatar fallback', () => {
  it('derives stable initials without requiring a remote image', () => {
    expect(profileInitials('Alex Hurley')).toBe('AH')
    expect(profileInitials('  polyme player  ')).toBe('PP')
    expect(profileInitials('')).toBe('P')
  })

  it('renders the local initials fallback when no image was captured', () => {
    const markup = renderToStaticMarkup(
      createElement(ProfileAvatar, { image: null, name: 'Alex Hurley' }),
    )

    expect(markup).toContain('AH')
    expect(markup).not.toContain('<img')
  })

  it('chooses a deterministic branded fallback tone', () => {
    expect(profileFallbackTone('Alex Hurley')).toBe(profileFallbackTone('Alex Hurley'))
    expect(profileFallbackTone('Alex Hurley')).toMatch(/var\(--poly-/)
  })
})
