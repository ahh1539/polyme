import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAuth } from '@/lib/auth/server';

vi.mock('@/lib/auth/server', () => ({ getAuth: vi.fn() }));

const mockedGetAuth = vi.mocked(getAuth);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('Neon Auth proxy matcher', () => {
  it('runs only for OAuth verifier returns on app pages', async () => {
    const { config } = await import('@/proxy');

    expect(
      unstable_doesMiddlewareMatch({
        config,
        nextConfig: {},
        url: '/friends?neon_auth_session_verifier=verifier',
      }),
    ).toBe(true);

    expect(
      unstable_doesMiddlewareMatch({
        config,
        nextConfig: {},
        url: '/friends',
      }),
    ).toBe(false);

    expect(
      unstable_doesMiddlewareMatch({
        config,
        nextConfig: {},
        url: '/api/auth/get-session?neon_auth_session_verifier=verifier',
      }),
    ).toBe(false);
  });

  it('keeps a failed callback on the current app page', async () => {
    const authMiddleware = vi.fn(() =>
      NextResponse.redirect('http://localhost:3000/auth/sign-in'),
    );
    mockedGetAuth.mockReturnValue({
      middleware: () => authMiddleware,
    } as never);

    const { proxy } = await import('@/proxy');
    const response = await proxy(
      new NextRequest(
        'http://localhost:3000/friends?neon_auth_session_verifier=stale',
      ),
    );

    expect(authMiddleware).toHaveBeenCalledTimes(1);
    expect(response.headers.get('location')).toBe('http://localhost:3000/friends');
  });
});
