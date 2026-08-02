import { getArena } from '@/lib/arenas';
import { getEnemyCatalogEntry } from '@/lib/enemies';
import { FEATURED_SCENARIO_IDS, getScenario } from '@/lib/scenarios';
import { Reveal } from './Reveal';

const CARD_ACCENTS = [
  'var(--poly-coral)',
  'var(--poly-sky)',
  'var(--poly-banana)',
  'var(--poly-mint)',
];

/** Featured presets pulled straight from the scenario pack — real titles, real blurbs. */
export function HomeMatchups() {
  const cards = FEATURED_SCENARIO_IDS.map((id) => getScenario(id)).filter(
    (s): s is NonNullable<typeof s> => Boolean(s),
  );

  return (
    <section className="relative border-t-[3px] border-[var(--poly-ink)] bg-[var(--poly-cloud)] px-6 py-16 sm:px-10 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
            What&rsquo;s waiting for you
          </p>
          <h2 className="mt-2 font-display text-4xl font-bold text-[var(--poly-ink)] sm:text-5xl">
            Legendary matchups
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {cards.map((scenario, i) => {
            const arena = getArena(scenario.defaultArena);
            const accent = CARD_ACCENTS[i % CARD_ACCENTS.length];
            return (
              <Reveal key={scenario.id} delay={i * 0.08}>
                <article className="group flex h-full flex-col justify-between rounded-3xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-paper)] p-6 shadow-[6px_6px_0_var(--poly-ink)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[9px_9px_0_var(--poly-ink)]">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="rounded-full border-[3px] border-[var(--poly-ink)] px-3 py-1 text-[11px] font-black uppercase tracking-wide text-[var(--poly-ink)]"
                        style={{ background: accent }}
                      >
                        {scenario.bestArenaBadge ?? arena.name}
                      </span>
                      <span className="text-2xl" aria-hidden>
                        {arena.thumbnailEmoji}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-2xl font-bold leading-tight text-[var(--poly-ink)]">
                      {scenario.title}
                    </h3>
                    <p className="mt-2 text-sm font-semibold leading-snug text-[var(--poly-ink-muted)]">
                      {scenario.blurb}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-1.5">
                    {scenario.enemies.map((e) => {
                      const entry = getEnemyCatalogEntry(e.kind);
                      return entry ? (
                        <span
                          key={e.kind}
                          className="text-xl"
                          role="img"
                          aria-label={`${entry.label} times ${e.count}`}
                          title={`${entry.label} × ${e.count}`}
                        >
                          {entry.emoji}
                        </span>
                      ) : null;
                    })}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
