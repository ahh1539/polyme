import { afterEach, describe, expect, it, vi } from 'vitest'
import { AudioManagerImpl } from '@/lib/audio/manager'

class FakeAudioParam {
  value = 0
  setValueAtTime(): void {}
  exponentialRampToValueAtTime(): void {}
}

class FakeAudioNode {
  connect(): this {
    return this
  }
  disconnect(): void {}
}

class FakeOscillatorNode extends FakeAudioNode {
  type = 'sine'
  frequency = new FakeAudioParam()
  detune = new FakeAudioParam()
  onended: (() => void) | null = null
  start(): void {}
  stop(): void {}
}

class FakeGainNode extends FakeAudioNode {
  gain = new FakeAudioParam()
}

class FakeBufferSourceNode extends FakeAudioNode {
  buffer: unknown = null
  onended: (() => void) | null = null
  start(): void {}
  stop(): void {}
}

class FakeFilterNode extends FakeAudioNode {
  type = 'lowpass'
  frequency = new FakeAudioParam()
  Q = new FakeAudioParam()
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = []
  readonly destination = new FakeAudioNode()
  readonly currentTime = 0
  readonly sampleRate = 10
  readonly state = 'running'
  voicesCreated = 0

  constructor() {
    FakeAudioContext.instances.push(this)
  }

  resume(): Promise<void> {
    return Promise.resolve()
  }

  createOscillator(): FakeOscillatorNode {
    this.voicesCreated += 1
    return new FakeOscillatorNode()
  }

  createGain(): FakeGainNode {
    return new FakeGainNode()
  }

  createBuffer(): { getChannelData: () => Float32Array } {
    return { getChannelData: () => new Float32Array(10) }
  }

  createBufferSource(): FakeBufferSourceNode {
    this.voicesCreated += 1
    return new FakeBufferSourceNode()
  }

  createBiquadFilter(): FakeFilterNode {
    return new FakeFilterNode()
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  FakeAudioContext.instances = []
})

describe('AudioManager mute intents', () => {
  it('restores the requested bed and ambience after unmuting', () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', {
      AudioContext: FakeAudioContext,
      webkitAudioContext: FakeAudioContext,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })

    const manager = new AudioManagerImpl()
    manager.playMusic('battle')
    manager.playAmbience('park')

    const context = FakeAudioContext.instances[0]!
    expect(context.voicesCreated).toBeGreaterThan(0)

    manager.setMuted(true)
    const mutedVoiceCount = context.voicesCreated
    vi.advanceTimersByTime(3_000)
    expect(context.voicesCreated).toBe(mutedVoiceCount)

    manager.setMuted(false)
    expect(context.voicesCreated).toBeGreaterThan(mutedVoiceCount)
    const restoredVoiceCount = context.voicesCreated
    vi.advanceTimersByTime(3_000)
    expect(context.voicesCreated).toBeGreaterThan(restoredVoiceCount)

    manager.stopMusic()
    manager.stopAmbience()
    expect(vi.getTimerCount()).toBe(0)
  })
})
