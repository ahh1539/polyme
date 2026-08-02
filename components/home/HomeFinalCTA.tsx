import { HomeCTAs } from './HomeCTAs';
import { Reveal } from './Reveal';

export function HomeFinalCTA() {
  return (
    <section className="relative border-t-[3px] border-[var(--poly-ink)] bg-[radial-gradient(ellipse_at_50%_0%,#ffe8d6_0%,var(--poly-paper)_60%)] px-6 py-20 text-center sm:px-10 sm:py-28">
      <div className="mx-auto flex max-w-2xl flex-col items-center">
        <Reveal className="flex flex-col items-center">
          <h2 className="font-display text-4xl font-bold leading-[0.95] text-[var(--poly-ink)] sm:text-6xl">
            Your army is waiting.
          </h2>
          <p className="mt-4 max-w-md text-base font-bold text-[var(--poly-ink-muted)] sm:text-lg">
            Sculpt your fighter, pick two traits, and see how many geese it
            takes.
          </p>
          <div className="mt-8">
            <HomeCTAs />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
