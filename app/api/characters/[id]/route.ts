import { requireUser } from '@/lib/auth/server';
import {
  deleteCharacterForUser,
  updateCharacterForUser,
} from '@/lib/characters/server';
import {
  characterJsonError,
  characterRouteError,
  readCharacterJson,
} from '@/lib/characters/http';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const character = await updateCharacterForUser(user.id, id, await readCharacterJson(request));
    if (!character) return characterJsonError('Character was not found or is invalid.', 404);
    return Response.json(character, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return characterRouteError(error, 'Could not update your character.');
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const deleted = await deleteCharacterForUser(user.id, id);
    if (!deleted) return characterJsonError('Character was not found.', 404);
    return new Response(null, {
      status: 204,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return characterRouteError(error, 'Could not delete your character.');
  }
}
