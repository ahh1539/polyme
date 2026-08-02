import { describe, expect, it } from 'vitest'
import { socialChallengeLinkView } from '@/lib/social/routing'

describe('social challenge link routing', () => {
  const challengeParties = {
    sender: { userId: 'sender-user' },
    recipient: { userId: 'recipient-user' },
  }

  it('opens the play sheet only for the recipient', () => {
    expect(socialChallengeLinkView(challengeParties, 'recipient-user')).toBe('play')
    expect(socialChallengeLinkView(challengeParties, 'sender-user')).toBe('hub')
  })

  it('returns to the hub when no challenge was resolved', () => {
    expect(socialChallengeLinkView(undefined, 'recipient-user')).toBe('hub')
  })
})
