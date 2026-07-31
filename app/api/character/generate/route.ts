import { ZodError } from 'zod';
import { authErrorResponse, requireUser } from '@/lib/auth/server';
import {
  CharacterForgeConfigurationError,
  generateCharacterDraft,
} from '@/lib/ai/service';
import {
  characterRateLimiter,
  characterRateLimitKey,
} from '@/lib/ai/rate-limit';
import {
  InvalidJsonBodyError,
  JsonBodyTooLargeError,
  readBoundedJsonBody,
} from '@/lib/ai/request-body';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_REQUEST_BYTES = 16_000;

function jsonError(
  error: string,
  status: number,
  headers?: Record<string, string>,
): Response {
  return Response.json(
    { error },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...headers,
      },
    },
  );
}

function isJsonContentType(request: Request): boolean {
  const mediaType = request.headers
    .get('content-type')
    ?.split(';', 1)[0]
    ?.trim()
    .toLowerCase();
  return mediaType === 'application/json';
}

function declaredBodyIsTooLarge(request: Request): boolean {
  const raw = request.headers.get('content-length');
  if (!raw || !/^\d+$/.test(raw)) return false;
  return Number(raw) > MAX_REQUEST_BYTES;
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof Error && error.name === 'AbortError') ||
    (typeof DOMException !== 'undefined' &&
      error instanceof DOMException &&
      error.name === 'AbortError')
  );
}

export async function POST(request: Request): Promise<Response> {
  let user: Awaited<ReturnType<typeof requireUser>>;
  try {
    user = await requireUser();
  } catch (error) {
    return (
      authErrorResponse(error) ??
      jsonError('Account services are not available right now.', 503)
    );
  }

  if (!isJsonContentType(request)) {
    return jsonError('Content-Type must be application/json.', 415);
  }

  if (declaredBodyIsTooLarge(request)) {
    return jsonError('Character request is too large.', 413);
  }

  const rateLimit = characterRateLimiter.check(
    characterRateLimitKey(request, user.id),
  );
  if (!rateLimit.allowed) {
    return jsonError('Too many character requests. Please try again shortly.', 429, {
      'Retry-After': String(rateLimit.retryAfterSeconds),
    });
  }

  let body: unknown;
  try {
    body = await readBoundedJsonBody(request, MAX_REQUEST_BYTES);
  } catch (error) {
    if (error instanceof JsonBodyTooLargeError) {
      return jsonError('Character request is too large.', 413);
    }
    if (error instanceof InvalidJsonBodyError) {
      // Keep stream/network read failures distinct from malformed JSON.
      if (error.message === 'Could not read the request body.') {
        return jsonError(error.message, 400);
      }
      return jsonError('Invalid character request.', 400);
    }
    return jsonError('Invalid character request.', 400);
  }

  try {
    return Response.json(
      await generateCharacterDraft(body, { abortSignal: request.signal }),
    );
  } catch (error) {
    if (request.signal.aborted || isAbortError(error)) {
      return new Response(null, { status: 204 });
    }
    if (error instanceof ZodError) {
      return jsonError('Invalid character request.', 400);
    }
    if (error instanceof CharacterForgeConfigurationError) {
      return jsonError('Character Forge is not configured yet.', 503);
    }
    return jsonError(
      'Character Forge could not create a draft. Please try again.',
      502,
    );
  }
}
