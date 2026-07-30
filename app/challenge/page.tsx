import { ChallengeHydrator } from '@/components/challenge/ChallengeHydrator'

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function first(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

/**
 * Challenge entry: `?seed=&scenario=&arena=&avatar=`
 * Hydrates stores client-side, then redirects to /battle or /setup.
 */
export default async function ChallengePage({ searchParams }: PageProps) {
  const sp = await searchParams

  return (
    <ChallengeHydrator
      seed={first(sp.seed)}
      scenario={first(sp.scenario)}
      arena={first(sp.arena)}
      avatar={first(sp.avatar)}
      p={first(sp.p)}
    />
  )
}
