import { requireUser } from '@/lib/auth/server'
import { readSocialJson, socialRouteError } from '@/lib/social/http'
import { addFriendForUser, listFriendsForUser } from '@/lib/social/server'

export const runtime = 'nodejs'

export async function GET(): Promise<Response> {
  try {
    const user = await requireUser()
    return Response.json({ friends: await listFriendsForUser(user.id) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not load your friends.')
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireUser()
    const body = await readSocialJson(request)
    return Response.json({ friends: await addFriendForUser(user, body) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return socialRouteError(error, 'Could not add that friend.')
  }
}
