import type { SocialChallengeDto } from './types'

export type SocialChallengeLinkView = 'play' | 'hub'
type SocialChallengeLinkParties = {
  sender: Pick<SocialChallengeDto['sender'], 'userId'>
  recipient: Pick<SocialChallengeDto['recipient'], 'userId'>
}

/** Only the challenge recipient can open the response/play sheet. */
export function socialChallengeLinkView(
  challenge: SocialChallengeLinkParties | undefined,
  userId: string,
): SocialChallengeLinkView {
  return challenge?.recipient.userId === userId ? 'play' : 'hub'
}
