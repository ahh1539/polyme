import { authErrorResponse } from '@/lib/auth/server'
import { DatabaseConfigurationError } from '@/lib/db'
import {
  SocialNotFoundError,
  SocialPermissionError,
  SocialValidationError,
} from './types'
import {
  InvalidJsonBodyError,
  JsonBodyTooLargeError,
  readBoundedJsonBody,
} from '@/lib/ai/request-body'

export const SOCIAL_REQUEST_MAX_BYTES = 160_000

export class SocialRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'SocialRequestError'
    this.status = status
  }
}

export async function readSocialJson(
  request: Request,
  maxBytes = SOCIAL_REQUEST_MAX_BYTES,
): Promise<unknown> {
  try {
    return await readBoundedJsonBody(request, maxBytes)
  } catch (error) {
    if (error instanceof JsonBodyTooLargeError) {
      throw new SocialRequestError('Social request is too large.', 413)
    }
    if (error instanceof InvalidJsonBodyError) {
      throw new SocialRequestError('Invalid social request.', 400)
    }
    throw new SocialRequestError('Invalid social request.', 400)
  }
}

export function socialJsonError(
  error: string,
  status: number,
  code?: string,
): Response {
  return Response.json(
    { error, ...(code ? { code } : {}) },
    { status, headers: { 'Cache-Control': 'no-store' } },
  )
}

export function socialRouteError(
  error: unknown,
  fallback: string,
): Response {
  const authResponse = authErrorResponse(error)
  if (authResponse) return authResponse
  if (error instanceof SocialValidationError) {
    return socialJsonError(error.message, 400, error.code)
  }
  if (error instanceof SocialNotFoundError) {
    return socialJsonError(error.message, 404, error.code)
  }
  if (error instanceof SocialPermissionError) {
    return socialJsonError(error.message, 403, error.code)
  }
  if (error instanceof SocialRequestError) {
    return socialJsonError(error.message, error.status)
  }
  if (error instanceof DatabaseConfigurationError) {
    return socialJsonError(
      'Social features need account storage to be configured.',
      503,
      'DB_UNAVAILABLE',
    )
  }
  return socialJsonError(fallback, 503)
}
