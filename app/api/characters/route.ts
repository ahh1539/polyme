import { requireUser } from '@/lib/auth/server'
import {
  createCharacterForUser,
  listCharactersForUser,
} from '@/lib/characters/server'
import {
  characterJsonError,
  characterRouteError,
  enforceCharacterRosterRateLimit,
  readCharacterJson,
} from '@/lib/characters/http'

export const runtime = 'nodejs'

export async function GET(request: Request): Promise<Response> {
  try {
    const user = await requireUser()
    const limited = enforceCharacterRosterRateLimit(request, user.id)
    if (limited) return limited
    return Response.json(
      { characters: await listCharactersForUser(user.id) },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    return characterRouteError(error, 'Could not load your characters.')
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireUser()
    const limited = enforceCharacterRosterRateLimit(request, user.id)
    if (limited) return limited
    const body = await readCharacterJson(request)
    const character = await createCharacterForUser(user.id, body)
    if (!character) {
      return characterJsonError('Invalid character roster request.', 400)
    }
    return Response.json(character, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return characterRouteError(error, 'Could not save your character.')
  }
}
