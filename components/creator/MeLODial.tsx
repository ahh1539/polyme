'use client';

import { computeMeLO } from '@/lib/avatar';
import type { AvatarConfig } from '@/lib/avatar';
import { useAvatarStore } from '@/lib/store/avatar-store';

const MIN = 400;
const MAX = 1600;

/** Semicircle path length for r=80 (π × 80). */
const ARC_LEN = Math.PI * 80;

/**
 * Needle defaults to pointing +X (right). Map score → rotation so it
 * sweeps the upper semicircle: left (−180°) → top (−90°) → right (0°).
 */
function needleAngle(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return -180 + clamped * 180;
}

export type MeLODialProps = {
  /** Optional draft config. When absent, the live Zustand config is rendered. */
  config?: AvatarConfig;
};

/**
 * Compact MeLO HUD meant to overlay the bottom of the creator preview stage.
 */
export function MeLODial({ config: previewConfig }: MeLODialProps = {}) {
  const storeConfig = useAvatarStore((s) => s.config);
  const config = previewConfig ?? storeConfig;
  const { score, label } = computeMeLO(config);
  const t = (score - MIN) / (MAX - MIN);
  const angle = needleAngle(t);

  return (
    <div
      className="melo-dial pointer-events-none absolute inset-x-0 bottom-0 z-10"
      aria-live="polite"
      aria-label={`MeLO ${score}, ${label}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-white/95 via-white/70 to-transparent"
      />

      <div className="relative flex items-end justify-between gap-3 px-3.5 pb-3 pt-8 sm:px-4 sm:pb-3.5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
            MeLO
          </p>
          <p
            key={score}
            className="font-display text-3xl font-bold leading-none tabular-nums text-[var(--poly-ink)] melo-score-pop sm:text-[2.15rem]"
          >
            {score}
          </p>
          <p className="mt-1.5 inline-block max-w-[11rem] truncate rounded-full bg-[var(--poly-banana)]/90 px-2.5 py-1 text-[11px] font-bold leading-snug text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
            {label}
          </p>
        </div>

        <div className="relative h-[4.5rem] w-[7.5rem] shrink-0 sm:h-[5rem] sm:w-[8.5rem]">
          <svg
            viewBox="0 0 200 120"
            className="h-full w-full overflow-visible"
            aria-hidden
          >
            <defs>
              <linearGradient id="meloGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--poly-sky)" />
                <stop offset="55%" stopColor="var(--poly-banana)" />
                <stop offset="100%" stopColor="var(--poly-coral)" />
              </linearGradient>
            </defs>

            <path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke="var(--poly-ink)"
              strokeWidth="14"
              strokeLinecap="round"
              opacity="0.12"
            />
            <path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke="url(#meloGrad)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${t * ARC_LEN} ${ARC_LEN}`}
              style={{ transition: 'stroke-dasharray 0.45s ease-out' }}
            />

            <g
              style={{
                transform: `translate(100px, 100px) rotate(${angle}deg)`,
                transition: 'transform 0.45s ease-out',
              }}
            >
              <polygon points="0,-6 58,0 0,6" fill="var(--poly-ink)" />
              <circle
                r="9"
                fill="var(--poly-coral)"
                stroke="var(--poly-ink)"
                strokeWidth="3"
              />
            </g>
          </svg>

          <div className="absolute inset-x-1 bottom-0 flex justify-between text-[9px] font-bold uppercase tracking-wide text-[var(--poly-ink-muted)]">
            <span>400</span>
            <span>1600</span>
          </div>
        </div>
      </div>
    </div>
  );
}
