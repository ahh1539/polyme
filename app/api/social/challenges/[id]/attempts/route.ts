import { requireUser } from '@/lib/auth/server'
import { readSocialJson, socialRouteError } from '@/lib/social/http'
import { recordChallengeAttempt } from '@/lib/social/server'

export const runtime = 'nodejs'

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const user = await requireUser()
    const { id } = await context.params
    const body = await readSocialJson(request)
    const attempt = await recordChallengeAttempt(user, id, body)
    return Response.json({ attempt }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return socialRouteError(error, 'Could not save that challenge result.')
  }
}
