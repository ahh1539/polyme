import { describe, expect, it } from 'vitest'
import { resolveAuthStatus } from '@/lib/auth/state'

describe('auth status hydration', () => {
  it('keeps the first server and client render in the loading state', () => {
    expect(
      resolveAuthStatus({
        hydrated: false,
        isPending: false,
        hasError: false,
        hasUser: true,
      }),
    ).toBe('loading')
  })

  it('resolves the live session only after hydration', () => {
    expect(
      resolveAuthStatus({
        hydrated: true,
        isPending: false,
        hasError: false,
        hasUser: true,
      }),
    ).toBe('signed-in')
    expect(
      resolveAuthStatus({
        hydrated: true,
        isPending: false,
        hasError: false,
        hasUser: false,
      }),
    ).toBe('signed-out')
  })
})
