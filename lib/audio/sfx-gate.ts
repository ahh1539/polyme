import type { SfxName } from './procedural'

const BURST_WINDOW_MS = 200
const MAX_BURST_PLAYS = 5
const MIN_INTERVAL_MS: Partial<Record<SfxName, number>> = {
  hit: 40,
  attack: 55,
  ko: 80,
  chaos: 140,
  victory: 1_000,
  defeat: 1_000,
  ambience: 500,
}
const BURST_NAMES = new Set<SfxName>(['hit', 'attack', 'ko', 'chaos'])

/**
 * Coalesces dense battle cue bursts before they allocate Web Audio voices.
 * UI feedback bypasses the burst budget so controls remain responsive.
 */
export class SfxPlaybackGate {
  private readonly lastPlayedAt = new Map<SfxName, number>()
  private recentBattlePlays: number[] = []

  shouldPlay(name: SfxName, nowMs: number): boolean {
    const minimumInterval = MIN_INTERVAL_MS[name]
    const lastPlayed = this.lastPlayedAt.get(name)
    if (
      minimumInterval !== undefined &&
      lastPlayed !== undefined &&
      nowMs - lastPlayed < minimumInterval
    ) {
      return false
    }

    if (BURST_NAMES.has(name)) {
      this.recentBattlePlays = this.recentBattlePlays.filter(
        (playedAt) => nowMs - playedAt < BURST_WINDOW_MS,
      )
      if (this.recentBattlePlays.length >= MAX_BURST_PLAYS) return false
      this.recentBattlePlays.push(nowMs)
    }

    if (minimumInterval !== undefined) this.lastPlayedAt.set(name, nowMs)
    return true
  }

  reset(): void {
    this.lastPlayedAt.clear()
    this.recentBattlePlays = []
  }
}
