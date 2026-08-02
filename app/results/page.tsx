'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ResultsScoreboard } from '@/components/results/ResultsScoreboard'
import { ShareCard } from '@/components/results/ShareCard'
import { AudioManager } from '@/lib/audio/manager'
import { useBattleStore } from '@/lib/store/battle-store'
import { recordSocialAttempt } from '@/lib/social/client'

export default function ResultsPage() {
  const router = useRouter()
  const lastResult = useBattleStore((s) => s.lastResult)
  const socialBattle = useBattleStore((s) => s.socialBattle)
  const recordedAttempt = useRef<string | null>(null)
  const [socialSaveMessage, setSocialSaveMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!lastResult) {
      router.replace('/setup')
      return
    }
    AudioManager.stopMusic()
    AudioManager.playStinger(
      lastResult.winner === 'player' ? 'victory' : 'defeat',
    )
  }, [lastResult, router])

  useEffect(() => {
    if (!lastResult || !socialBattle) return
    const attemptKey = socialBattle.acceptanceId
    if (recordedAttempt.current === attemptKey) return
    recordedAttempt.current = attemptKey
    void recordSocialAttempt(socialBattle.challengeId, {
      acceptanceId: socialBattle.acceptanceId,
      characterSourceKey: socialBattle.playerSourceKey,
      cloneCount: socialBattle.playerCloneCount,
      result: {
        winner: lastResult.winner,
        seed: lastResult.seed,
        durationTicks: lastResult.durationTicks,
        playerKos: lastResult.playerKos,
        mvpUnitId: lastResult.mvpUnitId,
        odds: lastResult.odds,
      },
    })
      .then(() => setSocialSaveMessage('Challenge result saved to your deck.'))
      .catch(() => setSocialSaveMessage('Battle finished; the social result could not be saved.'))
  }, [lastResult, socialBattle])

  if (!lastResult) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[var(--poly-sky-soft,#e8f6ff)] px-4">
        <p className="text-[var(--poly-ink,#1a1a2e)]/60">Loading results…</p>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#fff7d6_0%,_#e8f6ff_45%,_#ffe8ef_100%)] px-4 py-10 sm:py-14">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          {socialSaveMessage ? (
            <p className="mb-3 rounded-xl border-[3px] border-zinc-900 bg-[#ffd166] px-3 py-2 text-xs font-black text-zinc-900 shadow-[3px_3px_0_#18181b]">
              {socialSaveMessage}
            </p>
          ) : null}
          <ResultsScoreboard result={lastResult} />
        </div>
        <div className="mx-auto w-full max-w-sm shrink-0 lg:mx-0">
          <ShareCard result={lastResult} />
        </div>
      </div>
    </main>
  )
}
