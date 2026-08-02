import { SocialHub } from '@/components/social/SocialHub'

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function first(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

export default async function FriendsPage({ searchParams }: PageProps) {
  const params = await searchParams
  return <SocialHub requestedChallengeId={first(params.challenge)} />
}
