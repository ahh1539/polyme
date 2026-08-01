import { requireUser } from '@/lib/auth/server'
import { syncCharactersForUser } from '@/lib/characters/server'
import {
  CHARACTER_SYNC_MAX_BYTES,
  characterJsonError,
  characterRouteError,
  enforceCharacterRosterRateLimit,
  readCharacterJson,
} from '@/lib/characters/http'

export const runtime = 'nodejs'

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireUser()
    const limited = enforceCharacterRosterRateLimit(request, user.id)
    if (limited) return limited
    const body = await readCharacterJson(request, CHARACTER_SYNC_MAX_BYTES)

    const characters = await syncCharactersForUser(user.id, body)
    if (!characters) {
      return characterJsonError('Invalid character roster request.', 400)
    }
    return Response.json(
      { characters },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    return characterRouteError(error, 'Could not sync your characters.')
  }
}
