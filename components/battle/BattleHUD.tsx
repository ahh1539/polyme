'use client'

type MoraleBanner = {
  speedPenalty: number
  damageTakenMult: number
}

type BattleHUDProps = {
  title: string
  playbackSpeed: number
  onSpeedChange: (speed: number) => void
  onSkip: () => void
  onPause?: () => void
  livingPlayer: number
  livingEnemy: number
  odds?: number
  morale?: MoraleBanner | null
  shareVersionBehind?: boolean
  showTakeWheel?: boolean
  onTakeWheel?: () => void
  controlling?: boolean
  firstPerson?: boolean
  onToggleFirstPerson?: () => void
  modeLabel?: string
}

export function BattleHUD({
  title,
  playbackSpeed,
  onSpeedChange,
  onSkip,
  onPause,
  livingPlayer,
  livingEnemy,
  odds,
  morale,
  shareVersionBehind = false,
  showTakeWheel = false,
  onTakeWheel,
  controlling = false,
  firstPerson = false,
  onToggleFirstPerson,
  modeLabel,
}: BattleHUDProps) {
  const oddsPct =
    odds != null ? `${Math.round(odds * 100)}%` : null
  const speedPct =
    morale != null ? Math.round(morale.speedPenalty * 100) : null
  const takenPct =
    morale != null
      ? Math.round((morale.damageTakenMult - 1) * 100)
      : null

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-black/55 px-4 py-3 text-white shadow-lg backdrop-blur-sm">
          <p className="text-xs uppercase tracking-widest text-white/60">
            {modeLabel ?? 'Battle'}
          </p>
          <h1 className="text-lg font-semibold sm:text-xl">{title}</h1>
          {oddsPct ? (
            <p className="mt-1 text-sm text-emerald-300/90">
              Pre-fight odds: <span className="font-medium">{oddsPct}</span> you
            </p>
          ) : null}
          {speedPct != null && takenPct != null ? (
            <p className="mt-1 text-sm text-amber-200/95">
              The goose has your clones rattled: −{speedPct}% speed, +{takenPct}%
              damage taken
            </p>
          ) : null}
          {shareVersionBehind ? (
            <p className="mt-1 text-sm text-amber-200/90">
              This challenge was made on an older version — your replay may
              differ.
            </p>
          ) : null}
        </div>

        <div className="pointer-events-auto mr-14 flex flex-wrap items-center gap-2 sm:mr-16">
          <div className="flex overflow-hidden rounded-lg bg-black/55 text-sm text-white backdrop-blur-sm">
            {[0.5, 1, 2, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSpeedChange(s)}
                aria-pressed={playbackSpeed === s}
                aria-label={`Playback speed ${s}x`}
                className={`px-3 py-2 transition ${
                  playbackSpeed === s
                    ? 'bg-white text-black'
                    : 'hover:bg-white/10'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          {onPause ? (
            <button
              type="button"
              onClick={onPause}
              className="rounded-lg bg-black/55 px-3 py-2 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-black/70"
            >
              Pause
            </button>
          ) : null}
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg bg-black/55 px-3 py-2 text-sm text-white backdrop-blur-sm transition hover:bg-black/70"
          >
            Skip
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-black/55 px-4 py-3 text-white shadow-lg backdrop-blur-sm">
          <div className="flex gap-6 text-sm">
            <div>
              <p className="text-white/55">Clones</p>
              <p className="text-2xl font-semibold text-sky-300">{livingPlayer}</p>
            </div>
            <div>
              <p className="text-white/55">Enemies</p>
              <p className="text-2xl font-semibold text-rose-300">{livingEnemy}</p>
            </div>
          </div>
        </div>

        {showTakeWheel ? (
          controlling ? (
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-black shadow-lg ring-2 ring-amber-200">
                <p>You&apos;re in control</p>
                <p className="mt-0.5 text-xs font-medium text-black/70">
                  WASD move · Space attack
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleFirstPerson}
                aria-pressed={firstPerson}
                className={`rounded-xl px-4 py-3 text-sm font-semibold shadow-lg backdrop-blur-sm transition ${
                  firstPerson
                    ? 'bg-sky-400 text-black ring-2 ring-sky-200'
                    : 'bg-black/55 text-white hover:bg-black/70'
                }`}
              >
                {firstPerson ? 'First-Person: On' : 'First-Person'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onTakeWheel}
              className="pointer-events-auto rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black shadow-lg transition hover:bg-amber-100"
            >
              Take the Wheel
            </button>
          )
        ) : null}
      </div>
    </div>
  )
}
