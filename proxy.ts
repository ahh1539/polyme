import { NextResponse, type NextRequest } from 'next/server';
import { getAuth } from '@/lib/auth/server';

export async function proxy(request: NextRequest) {
  const auth = getAuth();
  if (!auth) return NextResponse.next();

  const response = await auth.middleware()(request);
  const location = response.headers.get('location');
  if (location) {
    const redirect = new URL(location, request.url);
    if (redirect.pathname === '/auth/sign-in') {
      const fallback = request.nextUrl.clone();
      fallback.searchParams.delete('neon_auth_session_verifier');
      return NextResponse.redirect(fallback);
    }
  }
  return response;
}

export const config = {
  matcher: [
    {
      source:
        '/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest).*)',
      has: [{ type: 'query', key: 'neon_auth_session_verifier' }],
    },
  ],
};
