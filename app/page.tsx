import { HomeCTAs } from '@/components/home/HomeCTAs';
import { HomeChaosTraits } from '@/components/home/HomeChaosTraits';
import { HomeFinalCTA } from '@/components/home/HomeFinalCTA';
import { HomeHeroCanvas } from '@/components/home/HomeHeroCanvas';
import { HomeMatchups } from '@/components/home/HomeMatchups';
import { HomeRoguesGallery } from '@/components/home/HomeRoguesGallery';
import { PolyMark } from '@/components/brand/PolyMark';

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col">
      <section className="relative flex min-h-[100svh] flex-col overflow-hidden">
        {/* Atmosphere */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_8%,#ffd84d_0%,transparent_40%),radial-gradient(ellipse_at_88%_18%,#3db8ff_0%,transparent_36%),radial-gradient(ellipse_at_70%_95%,#ff6b5b_0%,transparent_46%),linear-gradient(165deg,#fff8ef_0%,#eaf6ff_50%,#ffe8df_100%)]"
        />
        <div
          aria-hidden
          className="poly-grid-dots pointer-events-none absolute inset-0 opacity-25"
        />

        {/* Full-bleed 3D battle diorama */}
        <div className="pointer-events-none absolute inset-0 z-[1]">
          <HomeHeroCanvas />
        </div>

        {/* Floating brand blocks — kinetic punctuation, not the main idea */}
        <div
          aria-hidden
          className="poly-float pointer-events-none absolute left-[-1.5rem] top-[18%] z-[2] hidden h-16 w-16 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] shadow-[5px_5px_0_var(--poly-ink)] sm:block lg:left-6 lg:h-20 lg:w-20"
        />
        <div
          aria-hidden
          className="poly-wiggle pointer-events-none absolute bottom-[22%] left-[8%] z-[2] hidden h-10 w-14 rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-mint)] shadow-[4px_4px_0_var(--poly-ink)] md:block"
          style={{ animationDelay: '0.8s' }}
        />
        <div
          aria-hidden
          className="poly-float pointer-events-none absolute right-[14%] top-[28%] z-[2] h-11 w-11 rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)] shadow-[4px_4px_0_var(--poly-ink)] sm:h-14 sm:w-14"
          style={{ animationDelay: '0.45s' }}
        />

        {/* Hero copy — brand first, one job */}
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-6 pb-14 pt-24 sm:justify-center sm:px-10 sm:pb-16 sm:pt-16 lg:justify-center">
          <div
            aria-hidden
            className="poly-float pointer-events-none absolute inset-x-0 bottom-2 z-10 hidden -translate-y-1 flex-col items-center gap-1 text-[var(--poly-ink-muted)] sm:flex"
            style={{ animationDelay: '1.1s' }}
          >
            <span className="text-[10px] font-black uppercase tracking-[0.25em]">
              More chaos below
            </span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className="opacity-70"
            >
              <path
                d="M2 5l6 6 6-6"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="max-w-xl lg:max-w-[28rem]">
            <div className="poly-fade-up mb-5 flex items-center gap-3">
              <PolyMark
                size={48}
                alt="PolyMe"
                className="rounded-2xl border-[3px] border-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)]"
              />
              <span className="text-xs font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">
                Block identity forge
              </span>
            </div>
            <h1 className="poly-fade-up font-display text-[clamp(4rem,15vw,7.5rem)] font-bold leading-[0.86] tracking-tight text-[var(--poly-ink)] drop-shadow-[5px_5px_0_rgba(255,216,77,0.9)]">
              PolyMe
            </h1>
            <p
              className="poly-fade-up mt-5 max-w-md text-lg font-bold leading-snug text-[var(--poly-ink-muted)] sm:text-xl"
              style={{ animationDelay: '0.12s' }}
            >
              Build your blocky self, clone an army, and fight geese, bears,
              gorillas, and Black Friday doors.
            </p>
            <div
              className="poly-fade-up mt-8"
              style={{ animationDelay: '0.22s' }}
            >
              <HomeCTAs />
            </div>
          </div>
        </div>

        {/* Bottom strip — one-purpose product beat + scroll cue */}
        <div className="relative z-10 border-t-[3px] border-[var(--poly-ink)]/15 bg-[color-mix(in_srgb,var(--poly-paper)_78%,transparent)] backdrop-blur-[6px]">
          <div className="mx-auto grid max-w-6xl gap-4 px-6 py-5 sm:grid-cols-3 sm:gap-6 sm:px-10">
            {[
              {
                step: '01',
                label: 'Sculpt you',
                detail: 'Height, hair, chaos traits',
              },
              {
                step: '02',
                label: 'Clone yourself',
                detail: '1 to 80 of your army',
              },
              { step: '03', label: 'Pick a fight', detail: 'Geese. Bears. Doors.' },
            ].map((item, i) => (
              <div
                key={item.step}
                className="poly-fade-up flex items-baseline gap-3"
                style={{ animationDelay: `${0.35 + i * 0.08}s` }}
              >
                <span className="font-display text-2xl font-bold text-[var(--poly-coral)]">
                  {item.step}
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[var(--poly-ink)]">
                    {item.label}
                  </p>
                  <p className="text-xs font-semibold text-[var(--poly-ink-muted)]">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HomeMatchups />
      <HomeRoguesGallery />
      <HomeChaosTraits />
      <HomeFinalCTA />
    </main>
  );
}
