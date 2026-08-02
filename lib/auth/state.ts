import type { AuthStatus } from './types'

export function resolveAuthStatus({
  hydrated,
  isPending,
  hasError,
  hasUser,
}: {
  hydrated: boolean
  isPending: boolean
  hasError: boolean
  hasUser: boolean
}): AuthStatus {
  if (!hydrated || isPending) return 'loading'
  if (hasError) return 'unavailable'
  return hasUser ? 'signed-in' : 'signed-out'
}
