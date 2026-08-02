import { requireUser } from '@/lib/auth/server'
import { readSocialJson, socialRouteError } from '@/lib/social/http'
import {
  createChallengeForUser,
  listChallengesForUser,
} from '@/lib/social/server'
import { SocialValidationError } from '@/lib/social/types'

export const runtime = 'nodejs'

export async function GET(): Promise<Response> {
  try {
    const user = await requireUser()
    return Response.json({ challenges: await listChallengesForUser(user.id) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not load your challenge cards.')
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireUser()
    const body = await readSocialJson(request)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new SocialValidationError('Invalid challenge request.')
    }
    const input = body as { recipientId?: unknown; payload?: unknown }
    if (typeof input.recipientId !== 'string') {
      throw new SocialValidationError('Challenge recipient is invalid.')
    }
    const challenge = await createChallengeForUser(
      user,
      input.recipientId,
      input.payload,
    )
    return Response.json({ challenge }, {
      status: 201,
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not send that challenge.')
  }
}
