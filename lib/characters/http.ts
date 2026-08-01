import {
  authErrorResponse,
} from '@/lib/auth/server'
import {
  InvalidJsonBodyError,
  JsonBodyTooLargeError,
  readBoundedJsonBody,
} from '@/lib/ai/request-body'
import {
  CharacterRateLimiter,
  characterRateLimitKey,
} from '@/lib/ai/rate-limit'
import { DatabaseConfigurationError } from '@/lib/db'
import { CharacterConflictError } from './types'

export const CHARACTER_REQUEST_MAX_BYTES = 64_000
export const CHARACTER_SYNC_MAX_BYTES = 2_000_000

export const characterRosterRateLimiter = new CharacterRateLimiter({
  windowMs: 60_000,
  perClientMax: 60,
  globalMax: 600,
  maxTrackedClients: 2_048,
})

export class CharacterRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'CharacterRequestError'
    this.status = status
  }
}

export function characterJsonError(
  error: string,
  status: number,
  code?: string,
): Response {
  return Response.json(
    { error, ...(code ? { code } : {}) },
    { status, headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function readCharacterJson(
  request: Request,
  maxBytes = CHARACTER_REQUEST_MAX_BYTES,
): Promise<unknown> {
  try {
    return await readBoundedJsonBody(request, maxBytes)
  } catch (error) {
    if (error instanceof JsonBodyTooLargeError) {
      throw new CharacterRequestError(
        'Character roster request is too large.',
        413,
      )
    }
    if (error instanceof InvalidJsonBodyError) {
      throw new CharacterRequestError(
        'Invalid character roster request.',
        400,
      )
    }
    throw new CharacterRequestError('Invalid character roster request.', 400)
  }
}

export function enforceCharacterRosterRateLimit(
  request: Request,
  userId: string,
): Response | null {
  const decision = characterRosterRateLimiter.check(
    characterRateLimitKey(request, userId),
  )
  if (decision.allowed) return null
  return characterJsonError(
    'Too many character roster requests. Please try again shortly.',
    429,
    'RATE_LIMITED',
  )
}

export function characterRouteError(
  error: unknown,
  fallback: string,
): Response {
  const authResponse = authErrorResponse(error)
  if (authResponse) return authResponse
  if (error instanceof CharacterRequestError) {
    return characterJsonError(error.message, error.status)
  }
  if (error instanceof CharacterConflictError) {
    return characterJsonError(error.message, 409, 'CHARACTER_CONFLICT')
  }
  if (error instanceof DatabaseConfigurationError) {
    return characterJsonError(
      'Character storage is not configured yet.',
      503,
      'DB_UNAVAILABLE',
    )
  }
  return characterJsonError(fallback, 503)
}
