import type { Trait } from '@/lib/avatar';
import { Reveal } from './Reveal';

/** Mirrors the five traits in lib/avatar/defaults.ts; notes summarize their real melo.ts mods. */
const TRAITS: { id: Trait; label: string; note: string }[] = [
  {
    id: 'caffeinated',
    label: 'Caffeinated',
    note: 'Faster, twitchier, less precise.',
  },
  {
    id: 'stubborn',
    label: 'Stubborn',
    note: 'Won’t back down. Won’t hurry either.',
  },
  {
    id: 'afraidOfBirds',
    label: 'Afraid of Birds',
    note: 'Panics hard when the goose shows up.',
  },
  {
    id: 'dadJokeEnergy',
    label: 'Dad Joke Energy',
    note: 'Groan-powered crits.',
  },
  {
    id: 'clumsy',
    label: 'Clumsy',
    note: 'Maximum chaos, minimum precision.',
  },
];

export function HomeChaosTraits() {
  return (
    <section className="relative overflow-hidden border-t-[3px] border-[var(--poly-ink)] bg-[var(--poly-ink)] px-6 py-16 text-[var(--poly-paper)] sm:px-10 sm:py-24">
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 opacity-10"
      />
      <div className="relative mx-auto max-w-6xl">
        <Reveal>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--poly-banana)]">
            Pick two. Only two.
          </p>
          <h2 className="mt-2 font-display text-4xl font-bold sm:text-5xl">
            Every clone inherits your chaos
          </h2>
          <p className="mt-3 max-w-xl text-sm font-semibold text-[var(--poly-paper)] opacity-80">
            Height, build, and hair are cosmetic. Traits change the fight
            &mdash; pick up to two and every clone in your army carries them
            into battle.
          </p>
        </Reveal>
        <div className="mt-10 flex flex-wrap gap-3">
          {TRAITS.map((trait, i) => (
            <Reveal key={trait.id} delay={i * 0.06}>
              <div className="rounded-2xl border-[3px] border-[var(--poly-paper)] px-4 py-3 transition-colors duration-200 hover:bg-[var(--poly-paper)] hover:text-[var(--poly-ink)]">
                <p className="font-display text-sm font-bold">
                  {trait.label}
                </p>
                <p className="mt-0.5 text-xs font-semibold opacity-70">
                  {trait.note}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
