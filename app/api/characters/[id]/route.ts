import { requireUser } from '@/lib/auth/server'
import {
  deleteCharacterForUser,
  updateCharacterForUser,
} from '@/lib/characters/server'
import {
  characterJsonError,
  characterRouteError,
  enforceCharacterRosterRateLimit,
  readCharacterJson,
} from '@/lib/characters/http'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const user = await requireUser()
    const limited = enforceCharacterRosterRateLimit(request, user.id)
    if (limited) return limited
    const { id } = await context.params
    const result = await updateCharacterForUser(
      user.id,
      id,
      await readCharacterJson(request),
    )
    if (!result.ok) {
      return characterJsonError(
        result.reason === 'invalid'
          ? 'Invalid character roster request.'
          : 'Character was not found.',
        result.reason === 'invalid' ? 400 : 404,
      )
    }
    return Response.json(result.character, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return characterRouteError(error, 'Could not update your character.')
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const user = await requireUser()
    const limited = enforceCharacterRosterRateLimit(request, user.id)
    if (limited) return limited
    const { id } = await context.params
    const deleted = await deleteCharacterForUser(user.id, id)
    if (!deleted) return characterJsonError('Character was not found.', 404)
    return new Response(null, {
      status: 204,
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return characterRouteError(error, 'Could not delete your character.')
  }
}
