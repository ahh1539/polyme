'use client'

import type { AvatarConfig } from '@/lib/avatar/types'
import type {
  SocialAttemptDto,
  SocialChallengeDto,
  SocialDashboardDto,
  SocialFriendDto,
  SocialProfileDto,
} from './types'

export class SocialApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'SocialApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })

  if (!response.ok) {
    let message = 'Social request failed.'
    let code: string | undefined
    try {
      const payload = (await response.json()) as {
        error?: unknown
        code?: unknown
      }
      if (typeof payload.error === 'string' && payload.error.trim()) {
        message = payload.error.trim()
      }
      if (typeof payload.code === 'string') code = payload.code
    } catch {
      // Keep the stable fallback when the response is not JSON.
    }
    throw new SocialApiError(message, response.status, code)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function loadSocialDashboard(): Promise<SocialDashboardDto> {
  return request('/api/social')
}

export function loadSocialChallenge(
  challengeId: string,
): Promise<{ challenge: SocialChallengeDto }> {
  return request(`/api/social/challenges/${encodeURIComponent(challengeId)}`)
}

export function updateSocialProfile(input: {
  handle: string
}): Promise<{ profile: SocialProfileDto }> {
  return request('/api/social/profile', {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function addSocialFriend(input: {
  handle: string
  friendCode: string
}): Promise<{ friends: SocialFriendDto[] }> {
  return request('/api/social/friends', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function createSocialChallenge(input: {
  recipientId: string
  payload: unknown
}): Promise<{ challenge: SocialChallengeDto }> {
  return request('/api/social/challenges', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function acceptSocialChallenge(
  challengeId: string,
  input: { characterSourceKey: string; cloneCount: number },
): Promise<{
  challenge: SocialChallengeDto
  acceptanceId: string
  playerCharacter: { sourceKey: string; name: string; config: AvatarConfig }
  playerCloneCount: number
}> {
  return request(`/api/social/challenges/${encodeURIComponent(challengeId)}/accept`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function recordSocialAttempt(
  challengeId: string,
  input: {
    acceptanceId: string
    characterSourceKey: string
    cloneCount: number
    result: unknown
  },
): Promise<{ attempt: SocialAttemptDto }> {
  return request(`/api/social/challenges/${encodeURIComponent(challengeId)}/attempts`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}
