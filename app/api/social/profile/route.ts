import { requireUser } from '@/lib/auth/server'
import { readSocialJson, socialRouteError } from '@/lib/social/http'
import {
  getOrCreateProfile,
  updateProfileForUser,
} from '@/lib/social/server'

export const runtime = 'nodejs'

export async function GET(): Promise<Response> {
  try {
    const user = await requireUser()
    return Response.json({ profile: await getOrCreateProfile(user) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not load your social profile.')
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    const user = await requireUser()
    const body = await readSocialJson(request)
    return Response.json({ profile: await updateProfileForUser(user, body) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not update your social profile.')
  }
}
