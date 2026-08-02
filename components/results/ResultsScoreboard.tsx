'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { computeMeLO } from '@/lib/avatar/melo'
import { canReplayBattle, launchBattle } from '@/lib/battle/launch'
import { getScenario } from '@/lib/scenarios'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'
import type { BattleResult } from '@/lib/sim/types'
import { AudioManager } from '@/lib/audio/manager'

type ResultsScoreboardProps = {
  result?: BattleResult | null
  className?: string
}

function winnerLabel(winner: BattleResult['winner']): string {
  if (winner === 'player') return 'YOU WIN'
  if (winner === 'enemy') return 'YOU LOSE'
  return 'DRAW'
}

function winnerBannerClass(winner: BattleResult['winner']): string {
  if (winner === 'player') return 'bg-[#06d6a0] text-zinc-900'
  if (winner === 'enemy') return 'bg-[#ef476f] text-white'
  return 'bg-[#ffd166] text-zinc-900'
}

export function ResultsScoreboard({
  result: resultProp,
  className = '',
}: ResultsScoreboardProps) {
  const router = useRouter()
  const storeResult = useBattleStore((s) => s.lastResult)
  const cloneCount = useBattleStore((s) => s.cloneCount)
  const scenarioId = useBattleStore((s) => s.scenarioId)
  const battleMode = useBattleStore((s) => s.battleMode)
  const socialBattle = useBattleStore((s) => s.socialBattle)
  const clearSocialBattle = useBattleStore((s) => s.clearSocialBattle)
  const config = useAvatarStore((s) => s.config)

  const result = resultProp ?? storeResult
  if (!result) return null

  const melo = computeMeLO(config)
  const scenario = getScenario(scenarioId)
  const totalSocialClones = socialBattle?.mode === 'squad'
    ? cloneCount + socialBattle.senderCloneCount
    : cloneCount
  const cloneSummary = socialBattle?.mode === 'squad'
    ? `You ${cloneCount} · ${socialBattle.senderName} ${socialBattle.senderCloneCount}`
    : socialBattle?.title ?? scenario?.title ?? scenarioId
  const mvp = result.mvpUnitId
    ? result.units.find((u) => u.id === result.mvpUnitId)
    : undefined
  const oddsPct =
    result.odds != null ? Math.round(result.odds * 100) : null
  const won = result.winner === 'player'
  const outcomeLine =
    socialBattle?.mode === 'squad'
      ? result.winner === 'player'
        ? 'Two squads, one beautiful mess. You survived together.'
        : result.winner === 'enemy'
          ? 'The scenario held. Your friend is going to hear about this.'
          : 'Nobody won. The team-up remains emotionally complicated.'
      : result.winner === 'draw'
      ? 'It was a draw — chaotic energy.'
      : won
        ? 'Clones carried. Barely. Or gloriously.'
        : 'The opposition ate well today.'

  const launchFromResults = (reuseSeed: boolean) => {
    AudioManager.unlock()
    AudioManager.playSfx('uiClick')
    const launched = reuseSeed
      ? launchBattle({ reuseSeed: true, socialBattle })
      : launchBattle({
          // Social cards lock their seed so the server can verify the result.
          reuseSeed: Boolean(socialBattle),
          socialBattle,
        })
    if (launched.ok) router.push('/battle')
    else router.push('/setup')
  }

  return (
    <section
      className={[
        'rounded-3xl border-4 border-zinc-900 bg-white p-5 text-zinc-900 shadow-[6px_6px_0_#18181b]',
        className,
      ].join(' ')}
    >
      <div
        className={[
          'rounded-2xl border-4 border-zinc-900 px-4 py-5 text-center',
          winnerBannerClass(result.winner),
        ].join(' ')}
      >
        <p className="text-xs font-black uppercase tracking-[0.2em] opacity-80">
          {socialBattle ? `${socialBattle.mode === 'duel' ? 'Rivalry' : 'Squad Run'} · final whistle` : 'Final whistle'}
        </p>
        <h1 className="mt-1 text-4xl font-black tracking-tight sm:text-5xl">
          {winnerLabel(result.winner)}
        </h1>
        <p className="mt-2 text-sm font-semibold opacity-90">{outcomeLine}</p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatChip
          label="MeLO"
          value={`${melo.score}`}
          sub={melo.label}
        />
        <StatChip
          label="Odds vs outcome"
          value={
            oddsPct != null
              ? `${oddsPct}% → ${result.winner === 'player' ? 'W' : result.winner === 'enemy' ? 'L' : 'D'}`
              : '—'
          }
          sub={
            oddsPct != null
              ? won && oddsPct < 40
                ? 'Upset alert'
                : !won && oddsPct > 60
                  ? 'Choked the chalk'
                  : 'As expected-ish'
              : 'No pre-fight odds'
          }
        />
        <StatChip
          label="Clones fielded"
          value={`${totalSocialClones}`}
          sub={cloneSummary}
        />
      </div>

      {result.callouts.length > 0 && (
        <div className="mt-5">
          <h2 className="text-xs font-black uppercase tracking-wider text-zinc-500">
            Callouts
          </h2>
          <ul className="mt-2 space-y-1.5">
            {result.callouts.map((line, i) => (
              <li
                key={`${i}-${line.slice(0, 24)}`}
                className="rounded-xl border-2 border-zinc-900 bg-[#f8fafc] px-3 py-2 text-sm font-semibold"
              >
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {mvp && (
          <div className="min-w-[10rem] flex-1 rounded-2xl border-[3px] border-zinc-900 bg-[#cdb4db] px-3 py-3">
            <p className="text-[10px] font-black uppercase tracking-wider">
              MVP
            </p>
            <p className="text-lg font-black">{mvp.name}</p>
            <p className="text-xs font-semibold text-zinc-700">
              {mvp.kOs} KO{mvp.kOs === 1 ? '' : 's'} · {mvp.kind}
            </p>
          </div>
        )}
        {result.playerKos != null && result.playerKos > 0 && (
          <div className="min-w-[10rem] flex-1 rounded-2xl border-[3px] border-zinc-900 bg-[#a2d2ff] px-3 py-3">
            <p className="text-[10px] font-black uppercase tracking-wider">
              Your KOs
            </p>
            <p className="text-lg font-black">{result.playerKos}</p>
            <p className="text-xs font-semibold text-zinc-700">
              Hands-on carnage
            </p>
          </div>
        )}
        <div className="min-w-[10rem] flex-1 rounded-2xl border-[3px] border-zinc-900 bg-[#ffc8dd] px-3 py-3">
          <p className="text-[10px] font-black uppercase tracking-wider">
            Duration
          </p>
          <p className="text-lg font-black">{result.durationTicks} ticks</p>
          <p className="text-xs font-semibold text-zinc-700">
            Seed {String(result.seed)}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => launchFromResults(false)}
          className="rounded-xl border-[3px] border-zinc-900 bg-[#06d6a0] px-4 py-2.5 text-sm font-black uppercase shadow-[3px_3px_0_#18181b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          Rematch
        </button>
        {canReplayBattle(battleMode) && (
          <button
            type="button"
            onClick={() => launchFromResults(true)}
            title="Replay this exact simulation"
            className="rounded-xl border-[3px] border-zinc-900 bg-[#e8f6ff] px-4 py-2.5 text-sm font-black uppercase shadow-[3px_3px_0_#18181b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Replay
          </button>
        )}
        <Link
          href="/setup"
          onClick={() => {
            AudioManager.unlock()
            AudioManager.playSfx('uiClick')
            clearSocialBattle()
          }}
          className="rounded-xl border-[3px] border-zinc-900 bg-[#ffd166] px-4 py-2.5 text-sm font-black uppercase shadow-[3px_3px_0_#18181b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          New scenario
        </Link>
        <Link
          href="/create"
          onClick={() => {
            AudioManager.unlock()
            AudioManager.playSfx('uiClick')
            clearSocialBattle()
          }}
          className="rounded-xl border-[3px] border-zinc-900 bg-white px-4 py-2.5 text-sm font-black uppercase shadow-[3px_3px_0_#18181b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          Edit avatar
        </Link>
      </div>
    </section>
  )
}

function StatChip({
  label,
  value,
  sub,
}: {
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="rounded-2xl border-[3px] border-zinc-900 bg-[#f1f5f9] px-3 py-3">
      <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-0.5 text-xl font-black leading-tight">{value}</p>
      <p className="mt-1 text-xs font-semibold text-zinc-600">{sub}</p>
    </div>
  )
}
