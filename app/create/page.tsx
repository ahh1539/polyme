import { CharacterCreator } from '@/components/creator/CharacterCreator';

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function CreatePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const slotParam = first(params.slot) ?? null;

  return (
    <main className="relative min-h-full flex-1 overflow-hidden px-4 py-8 sm:px-6 sm:py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_10%,#ffe8a3_0%,transparent_45%),radial-gradient(ellipse_at_90%_20%,#9ad7ff_0%,transparent_40%),radial-gradient(ellipse_at_50%_100%,#ffb4a2_0%,transparent_50%),linear-gradient(180deg,#fff8ef_0%,#eaf6ff_100%)]"
      />
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 -z-10 opacity-40"
      />
      <CharacterCreator
        key={slotParam ?? 'new'}
        editingSlotId={slotParam}
        continueHref="/setup"
      />
    </main>
  );
}
