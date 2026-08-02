import { ENEMY_CATALOG } from '@/lib/enemies';
import { Reveal } from './Reveal';

/** Flavor copy only — HP, counts, and roster come straight from the enemy registry. */
const TAGLINES: Record<string, string> = {
  gorilla: 'Hits like a truck. Shrugs off your best shot.',
  bear: 'One bear. No backup. No mercy.',
  goose: 'Territorial, fast, and holds a grudge.',
  door: 'The door does not open. The door fights back.',
  athlete: 'Quick, evasive, deeply unimpressed with your vertical.',
  escalator: 'Eternal stairs. Pure attrition.',
  bouncer: 'No list. No entry. Maybe no teeth.',
  toddler: 'Low HP, sugar-fueled, deployed by the swarm.',
  suitcase: 'Small, cheap, and everywhere at once.',
};

export function HomeRoguesGallery() {
  return (
    <section className="relative border-t-[3px] border-[var(--poly-ink)] bg-[var(--poly-paper)] px-6 py-16 sm:px-10 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            Meet the roster
          </p>
          <h2 className="mt-2 font-display text-4xl font-bold text-[var(--poly-ink)] sm:text-5xl">
            The rogues&rsquo; gallery
          </h2>
          <p className="mt-2 max-w-xl text-sm font-semibold text-[var(--poly-ink-muted)]">
            Every enemy is fully statted. Some are wild animals. One is a
            door.
          </p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {ENEMY_CATALOG.map((enemy, i) => (
            <Reveal key={enemy.kind} delay={i * 0.05}>
              <div className="flex h-full items-start gap-3 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-cloud)] p-4 shadow-[4px_4px_0_var(--poly-ink)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--poly-ink)]">
                <span className="text-3xl" aria-hidden>
                  {enemy.emoji}
                </span>
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="font-display text-base font-bold text-[var(--poly-ink)]">
                      {enemy.label}
                    </p>
                    <span className="text-[11px] font-black text-[var(--poly-coral-deep)]">
                      {enemy.hp} HP
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold leading-snug text-[var(--poly-ink-muted)]">
                    {TAGLINES[enemy.kind] ?? 'A new threat enters the arena.'}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-[var(--poly-ink-muted)] opacity-70">
                    Up to {enemy.countMax}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
