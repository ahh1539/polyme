import {
  authErrorResponse,
} from '@/lib/auth/server';
import {
  InvalidJsonBodyError,
  JsonBodyTooLargeError,
  readBoundedJsonBody,
} from '@/lib/ai/request-body';
import { DatabaseConfigurationError } from '@/lib/db';

export const CHARACTER_REQUEST_MAX_BYTES = 64_000;
export const CHARACTER_SYNC_MAX_BYTES = 2_000_000;

export class CharacterRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'CharacterRequestError';
    this.status = status;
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
  );
}

export async function readCharacterJson(
  request: Request,
  maxBytes = CHARACTER_REQUEST_MAX_BYTES,
): Promise<unknown> {
  try {
    return await readBoundedJsonBody(request, maxBytes);
  } catch (error) {
    if (error instanceof JsonBodyTooLargeError) {
      throw new CharacterRequestError(
        'Character roster request is too large.',
        413,
      );
    }
    if (error instanceof InvalidJsonBodyError) {
      throw new CharacterRequestError(
        'Invalid character roster request.',
        400,
      );
    }
    throw new CharacterRequestError('Invalid character roster request.', 400);
  }
}

export function characterRouteError(
  error: unknown,
  fallback: string,
): Response {
  const authResponse = authErrorResponse(error);
  if (authResponse) return authResponse;
  if (error instanceof CharacterRequestError) {
    return characterJsonError(error.message, error.status);
  }
  if (error instanceof DatabaseConfigurationError) {
    return characterJsonError(
      'Character storage is not configured yet.',
      503,
      'DB_UNAVAILABLE',
    );
  }
  return characterJsonError(fallback, 503);
}
