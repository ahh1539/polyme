'use client';

import { computeMeLO } from '@/lib/avatar';
import { useAvatarStore } from '@/lib/store/avatar-store';

const MIN = 400;
const MAX = 1600;

export function MeLODial() {
  const config = useAvatarStore((s) => s.config);
  const { score, label } = computeMeLO(config);
  const t = (score - MIN) / (MAX - MIN);
  const angle = -120 + t * 240;

  return (
    <div className="melo-dial relative overflow-hidden rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white px-4 py-4 shadow-[4px_4px_0_var(--poly-ink)]">
      <div className="mb-2 flex items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
            MeLO
          </p>
          <p className="font-display text-4xl font-bold leading-none tabular-nums text-[var(--poly-ink)]">
            {score}
          </p>
        </div>
        <p className="max-w-[9.5rem] rounded-full bg-[var(--poly-banana)]/80 px-2.5 py-1 text-right text-[11px] font-bold leading-snug text-[var(--poly-ink)]">
          {label}
        </p>
      </div>

      <div className="relative mx-auto h-24 w-44">
        <svg viewBox="0 0 200 110" className="h-full w-full" aria-hidden>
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
            strokeDasharray={`${t * 251} 251`}
          />
          <defs>
            <linearGradient id="meloGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--poly-sky)" />
              <stop offset="55%" stopColor="var(--poly-banana)" />
              <stop offset="100%" stopColor="var(--poly-coral)" />
            </linearGradient>
          </defs>
          <g transform={`translate(100 100) rotate(${angle})`}>
            <polygon
              points="0,-8 62,0 0,8"
              fill="var(--poly-ink)"
              className="transition-transform duration-300"
            />
            <circle r="10" fill="var(--poly-coral)" stroke="var(--poly-ink)" strokeWidth="3" />
          </g>
        </svg>
      </div>

      <div className="mt-1 flex justify-between text-[10px] font-bold uppercase tracking-wide text-[var(--poly-ink-muted)]">
        <span>400</span>
        <span>mid menace</span>
        <span>1600</span>
      </div>
    </div>
  );
}
