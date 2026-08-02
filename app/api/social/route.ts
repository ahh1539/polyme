import { requireUser } from '@/lib/auth/server'
import { getDashboardForUser } from '@/lib/social/server'
import { socialRouteError } from '@/lib/social/http'

export const runtime = 'nodejs'

export async function GET(): Promise<Response> {
  try {
    const user = await requireUser()
    return Response.json(await getDashboardForUser(user), {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not load your social dashboard.')
  }
}
