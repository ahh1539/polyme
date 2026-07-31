import { getAuth } from '@/lib/auth/server';

export const runtime = 'nodejs';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function unavailableResponse(): Response {
  return Response.json(
    {
      error: 'Account services are not configured yet.',
      code: 'AUTH_UNAVAILABLE',
    },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}

async function forward(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const auth = getAuth();
  if (!auth) return unavailableResponse();
  return auth.handler()[method](request, context);
}

export function GET(request: Request, context: RouteContext) {
  return forward('GET', request, context);
}

export function POST(request: Request, context: RouteContext) {
  return forward('POST', request, context);
}

export function PUT(request: Request, context: RouteContext) {
  return forward('PUT', request, context);
}

export function PATCH(request: Request, context: RouteContext) {
  return forward('PATCH', request, context);
}

export function DELETE(request: Request, context: RouteContext) {
  return forward('DELETE', request, context);
}
