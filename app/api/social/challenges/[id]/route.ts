import { requireUser } from '@/lib/auth/server'
import { socialRouteError } from '@/lib/social/http'
import { getChallengeForUser } from '@/lib/social/server'

export const runtime = 'nodejs'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const user = await requireUser()
    const { id } = await context.params
    return Response.json({ challenge: await getChallengeForUser(user.id, id) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not load that challenge.')
  }
}
