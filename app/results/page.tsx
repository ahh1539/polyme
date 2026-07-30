'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ResultsScoreboard } from '@/components/results/ResultsScoreboard'
import { ShareCard } from '@/components/results/ShareCard'
import { AudioManager } from '@/lib/audio/manager'
import { useBattleStore } from '@/lib/store/battle-store'

export default function ResultsPage() {
  const router = useRouter()
  const lastResult = useBattleStore((s) => s.lastResult)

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
          <ResultsScoreboard result={lastResult} />
        </div>
        <div className="mx-auto w-full max-w-sm shrink-0 lg:mx-0">
          <ShareCard result={lastResult} />
        </div>
      </div>
    </main>
  )
}
