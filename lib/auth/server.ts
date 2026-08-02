import {
  createNeonAuth,
  type NeonAuth,
} from '@neondatabase/auth/next/server';
import type { AuthUser } from './types';

export class AuthConfigurationError extends Error {
  constructor() {
    super('Neon Auth is not configured.');
    this.name = 'AuthConfigurationError';
  }
}

export class AuthRequiredError extends Error {
  constructor() {
    super('A signed-in user is required.');
    this.name = 'AuthRequiredError';
  }
}

export class AuthServiceError extends Error {
  constructor() {
    super('Neon Auth is temporarily unavailable.');
    this.name = 'AuthServiceError';
  }
}

let authInstance: NeonAuth | null = null;

/**
 * Auth is intentionally lazy so guest mode still works in local development
 * before Neon Auth environment variables have been added.
 */
export function getAuth(): NeonAuth | null {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  if (!baseUrl || !secret || secret.length < 32) return null;

  authInstance ??= createNeonAuth({
    baseUrl,
    cookies: {
      secret,
      sessionDataTtl: 300,
      // OAuth returns from Google as a top-level cross-site navigation. The
      // challenge cookie must survive that hop so Neon can exchange the
      // verifier for the local session cookie.
      sameSite: 'lax',
    },
    logLevel: 'silent',
  });
  return authInstance;
}

function mapUser(user: {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
  };
}

export async function getOptionalUser(): Promise<AuthUser | null> {
  const auth = getAuth();
  if (!auth) return null;

  try {
    const result = await auth.getSession();
    if (result.error) throw new AuthServiceError();
    return result.data?.user ? mapUser(result.data.user) : null;
  } catch (error) {
    if (error instanceof AuthServiceError) throw error;
    throw new AuthServiceError();
  }
}

export async function requireUser(): Promise<AuthUser> {
  if (!getAuth()) throw new AuthConfigurationError();
  const user = await getOptionalUser();
  if (!user) throw new AuthRequiredError();
  return user;
}

export function authErrorResponse(error: unknown): Response | null {
  if (error instanceof AuthRequiredError) {
    return Response.json(
      { error: 'Sign in is required for this action.', code: 'AUTH_REQUIRED' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  if (
    error instanceof AuthConfigurationError ||
    error instanceof AuthServiceError
  ) {
    return Response.json(
      {
        error: 'Account services are not available right now.',
        code: 'AUTH_UNAVAILABLE',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  return null;
}
