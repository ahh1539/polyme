import Link from 'next/link';

export default function Home() {
  return (
    <main className="relative flex min-h-full flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,#ffd84d_0%,transparent_42%),radial-gradient(ellipse_at_85%_15%,#3db8ff_0%,transparent_38%),radial-gradient(ellipse_at_50%_110%,#ff6b5b_0%,transparent_48%),linear-gradient(165deg,#fff8ef_0%,#eaf6ff_55%,#ffe8df_100%)]"
      />
      <div
        aria-hidden
        className="poly-grid-dots pointer-events-none absolute inset-0 opacity-35"
      />

      {/* Atmospheric block shapes */}
      <div
        aria-hidden
        className="poly-float pointer-events-none absolute -left-8 top-24 h-28 w-28 rounded-3xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)]/80 shadow-[8px_8px_0_var(--poly-ink)] sm:left-10 sm:h-36 sm:w-36"
      />
      <div
        aria-hidden
        className="poly-wiggle pointer-events-none absolute right-4 top-16 h-20 w-20 rounded-2xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-banana)] shadow-[6px_6px_0_var(--poly-ink)] sm:right-16 sm:top-28 sm:h-28 sm:w-28"
        style={{ animationDelay: '0.4s' }}
      />
      <div
        aria-hidden
        className="poly-float pointer-events-none absolute bottom-24 right-[12%] hidden h-16 w-24 rounded-2xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-sky)] shadow-[5px_5px_0_var(--poly-ink)] sm:block"
        style={{ animationDelay: '1.1s' }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16 sm:px-10">
        <div className="poly-fade-up max-w-3xl">
          <h1 className="font-display text-[clamp(4.25rem,16vw,9rem)] font-bold leading-[0.88] tracking-tight text-[var(--poly-ink)] drop-shadow-[4px_4px_0_rgba(255,216,77,0.85)]">
            PolyMe
          </h1>
          <p
            className="poly-fade-up mt-5 max-w-md text-lg font-semibold leading-snug text-[var(--poly-ink-muted)] sm:text-xl"
            style={{ animationDelay: '0.12s' }}
          >
            Build your blocky self. Break reality.
          </p>
          <div
            className="poly-fade-up mt-9 flex flex-wrap gap-3"
            style={{ animationDelay: '0.22s' }}
          >
            <Link
              href="/create"
              className="inline-flex items-center justify-center rounded-2xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-7 py-3.5 text-base font-extrabold text-white shadow-[5px_5px_0_var(--poly-ink)] transition-transform hover:-translate-y-1 active:translate-y-0 active:shadow-[2px_2px_0_var(--poly-ink)]"
            >
              Create your PolyMe
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
