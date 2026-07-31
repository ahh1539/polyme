import { CharacterSelectScreen } from '@/components/select/CharacterSelectScreen';

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/**
 * Character selection — pick / rename / edit / delete saved builds, then continue to `/setup`.
 * Optional `?mode=quick` enables a denser brief layout.
 */
export default async function SelectPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const brief = first(sp.mode) === 'quick';

  return <CharacterSelectScreen brief={brief} />;
}
