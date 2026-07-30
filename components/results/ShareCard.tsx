'use client'

import { useMemo, useState } from 'react'
import { getScenario } from '@/lib/scenarios'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'
import {
  buildChallengeUrl,
} from '@/lib/share/codec'
import type { BattleResult } from '@/lib/sim/types'
import { AudioManager } from '@/lib/audio/manager'

type ShareCardProps = {
  result?: BattleResult | null
  className?: string
}

export function ShareCard({ result: resultProp, className = '' }: ShareCardProps) {
  const storeResult = useBattleStore((s) => s.lastResult)
  const seed = useBattleStore((s) => s.seed)
  const scenarioId = useBattleStore((s) => s.scenarioId)
  const arenaId = useBattleStore((s) => s.arenaId)
  const cloneCount = useBattleStore((s) => s.cloneCount)
  const battleMode = useBattleStore((s) => s.battleMode)
  const config = useAvatarStore((s) => s.config)
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)

  const result = resultProp ?? storeResult
  const scenario = getScenario(scenarioId)
  const name = config.quick.name?.trim() || 'PolyMe'
  const ratio = cloneCount
  const effectiveSeed = String(result?.seed ?? seed ?? '')

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return ''
    return buildChallengeUrl(window.location.origin, {
      seed: effectiveSeed || '0',
      scenarioId,
      arenaId,
      avatarQuick: config.quick,
      cloneCount,
      battleMode,
    })
  }, [
    effectiveSeed,
    scenarioId,
    arenaId,
    config.quick,
    cloneCount,
    battleMode,
  ])

  const headline =
    result?.winner === 'player'
      ? `It took ${ratio} of me`
      : result?.winner === 'enemy'
        ? `${ratio} of me still wasn't enough`
        : `${ratio} of me tied it`

  async function copyLink() {
    AudioManager.unlock()
    AudioManager.playSfx('uiClick')
    setShareError(null)
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setShareError('Clipboard blocked — select the URL manually.')
    }
  }

  async function nativeShare() {
    AudioManager.unlock()
    AudioManager.playSfx('uiClick')
    setShareError(null)
    if (!navigator.share) {
      await copyLink()
      return
    }
    try {
      await navigator.share({
        title: 'PolyMe challenge',
        text: `${headline} — ${scenario?.title ?? scenarioId}`,
        url: shareUrl,
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setShareError('Share cancelled or unavailable.')
    }
  }

  return (
    <section
      className={[
        'overflow-hidden rounded-3xl border-4 border-zinc-900 shadow-[6px_6px_0_#18181b]',
        className,
      ].join(' ')}
    >
      <div
        className="relative px-5 py-8 text-zinc-900"
        style={{
          background: `linear-gradient(145deg, ${config.quick.outfitColor} 0%, ${config.quick.skinTone} 55%, ${config.quick.hairColor} 100%)`,
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.35),transparent_45%)]" />
        <div className="relative">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-900/70">
            PolyMe
          </p>
          <h2
            className="mt-2 text-3xl font-black leading-none tracking-tight sm:text-4xl"
            style={{ textShadow: '2px 2px 0 rgba(255,255,255,0.5)' }}
          >
            {name}
          </h2>
          <p className="mt-3 max-w-sm text-sm font-bold text-zinc-900/85">
            {scenario?.title ?? scenarioId}
          </p>
          <p className="mt-6 text-4xl font-black leading-[0.95] tracking-tight sm:text-5xl">
            {headline}
          </p>
          <p className="mt-4 font-mono text-xs font-semibold text-zinc-900/75">
            seed {effectiveSeed || '—'} · {arenaId}
          </p>
        </div>
      </div>

      <div className="space-y-3 bg-white p-4 text-zinc-900">
        <p className="break-all rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-[10px] leading-relaxed text-zinc-600">
          {shareUrl || 'Generating link…'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyLink()}
            className="rounded-xl border-[3px] border-zinc-900 bg-[#118ab2] px-4 py-2.5 text-sm font-black uppercase text-white shadow-[3px_3px_0_#18181b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          <button
            type="button"
            onClick={() => void nativeShare()}
            className="rounded-xl border-[3px] border-zinc-900 bg-white px-4 py-2.5 text-sm font-black uppercase shadow-[3px_3px_0_#18181b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Share
          </button>
        </div>
        {shareError && (
          <p className="text-xs font-semibold text-[#ef476f]">{shareError}</p>
        )}
      </div>
    </section>
  )
}
