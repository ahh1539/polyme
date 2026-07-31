import { describe, expect, it } from 'vitest'
import { SfxPlaybackGate } from '@/lib/audio/sfx-gate'

describe('SFX playback gate', () => {
  it('coalesces repeated cues and caps mixed battle bursts', () => {
    const gate = new SfxPlaybackGate()

    expect(gate.shouldPlay('hit', 0)).toBe(true)
    expect(gate.shouldPlay('hit', 10)).toBe(false)
    expect(gate.shouldPlay('attack', 11)).toBe(true)
    expect(gate.shouldPlay('ko', 12)).toBe(true)
    expect(gate.shouldPlay('chaos', 13)).toBe(true)
    expect(gate.shouldPlay('hit', 40)).toBe(true)
    expect(gate.shouldPlay('attack', 70)).toBe(false)

    // UI feedback does not compete with battle voices for the burst budget.
    expect(gate.shouldPlay('uiClick', 71)).toBe(true)
    expect(gate.shouldPlay('attack', 200)).toBe(true)
  })

  it('throttles multi-tone stingers and can be reset between sessions', () => {
    const gate = new SfxPlaybackGate()
    expect(gate.shouldPlay('victory', 1_000)).toBe(true)
    expect(gate.shouldPlay('victory', 1_500)).toBe(false)
    expect(gate.shouldPlay('defeat', 1_500)).toBe(true)

    gate.reset()
    expect(gate.shouldPlay('victory', 1_501)).toBe(true)
  })
})
