/**
 * Quirky Web Audio SFX — no external mp3s required for MVP.
 * Callers must unlock AudioContext via a user gesture first.
 */

export type SfxName =
  | 'uiClick'
  | 'hit'
  | 'attack'
  | 'ko'
  | 'chaos'
  | 'victory'
  | 'defeat'
  | 'meloTick'
  | 'ambience'

type ToneOpts = {
  freq?: number
  duration?: number
  type?: OscillatorType
  gain?: number
  detune?: number
  slideTo?: number
}

function now(ctx: AudioContext): number {
  return ctx.currentTime
}

function masterGain(ctx: AudioContext, volume: number): GainNode {
  const g = ctx.createGain()
  const safe = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0
  g.gain.value = safe
  g.connect(ctx.destination)
  return g
}

/** Short pitched tone with optional frequency slide. */
export function playTone(
  ctx: AudioContext,
  volume: number,
  {
    freq = 440,
    duration = 0.12,
    type = 'square',
    gain = 0.18,
    detune = 0,
    slideTo,
  }: ToneOpts = {},
): void {
  if (volume <= 0) return
  const t0 = now(ctx)
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  const out = masterGain(ctx, volume)

  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo != null) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, slideTo),
      t0 + duration,
    )
  }
  if (detune) osc.detune.setValueAtTime(detune, t0)

  env.gain.setValueAtTime(0.0001, t0)
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

  osc.connect(env)
  env.connect(out)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
  osc.onended = () => {
    osc.disconnect()
    env.disconnect()
    out.disconnect()
  }
}

/** Filtered noise burst for hits / chaos / ambience stubs. */
export function playNoiseBurst(
  ctx: AudioContext,
  volume: number,
  {
    duration = 0.1,
    gain = 0.22,
    filterFreq = 1200,
    filterType = 'bandpass' as BiquadFilterType,
  } = {},
): void {
  if (volume <= 0) return
  const t0 = now(ctx)
  const frames = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) {
    data[i] = Math.random() * 2 - 1
  }

  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.value = filterFreq
  filter.Q.value = 1.2

  const env = ctx.createGain()
  const out = masterGain(ctx, volume)
  env.gain.setValueAtTime(0.0001, t0)
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.008)
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

  src.connect(filter)
  filter.connect(env)
  env.connect(out)
  src.start(t0)
  src.stop(t0 + duration + 0.02)
  src.onended = () => {
    src.disconnect()
    filter.disconnect()
    env.disconnect()
    out.disconnect()
  }
}

export function playUiClick(ctx: AudioContext, volume: number): void {
  playTone(ctx, volume, {
    freq: 880,
    duration: 0.05,
    type: 'triangle',
    gain: 0.12,
  })
  playTone(ctx, volume, {
    freq: 1320,
    duration: 0.04,
    type: 'square',
    gain: 0.06,
  })
}

export function playHit(ctx: AudioContext, volume: number): void {
  playNoiseBurst(ctx, volume, {
    duration: 0.08,
    gain: 0.28,
    filterFreq: 600,
    filterType: 'lowpass',
  })
  playTone(ctx, volume, {
    freq: 180,
    duration: 0.09,
    type: 'sawtooth',
    gain: 0.14,
    slideTo: 80,
  })
}

export function playAttack(ctx: AudioContext, volume: number): void {
  playTone(ctx, volume, {
    freq: 220,
    duration: 0.1,
    type: 'square',
    gain: 0.16,
    slideTo: 420,
  })
  playNoiseBurst(ctx, volume, {
    duration: 0.05,
    gain: 0.12,
    filterFreq: 2400,
  })
}

export function playKo(ctx: AudioContext, volume: number): void {
  playTone(ctx, volume, {
    freq: 320,
    duration: 0.18,
    type: 'sawtooth',
    gain: 0.2,
    slideTo: 90,
  })
  playTone(ctx, volume, {
    freq: 160,
    duration: 0.22,
    type: 'triangle',
    gain: 0.12,
    slideTo: 60,
  })
}

export function playChaos(ctx: AudioContext, volume: number): void {
  playNoiseBurst(ctx, volume, {
    duration: 0.16,
    gain: 0.3,
    filterFreq: 900,
    filterType: 'bandpass',
  })
  playTone(ctx, volume, {
    freq: 500,
    duration: 0.08,
    type: 'square',
    gain: 0.1,
    slideTo: 900,
  })
  playTone(ctx, volume, {
    freq: 700,
    duration: 0.08,
    type: 'square',
    gain: 0.08,
    slideTo: 200,
  })
}

export function playVictory(ctx: AudioContext, volume: number): void {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, i) => {
    const delay = i * 0.09
    window.setTimeout(() => {
      playTone(ctx, volume, {
        freq,
        duration: 0.16,
        type: 'triangle',
        gain: 0.14,
      })
    }, delay * 1000)
  })
}

export function playDefeat(ctx: AudioContext, volume: number): void {
  const notes = [392, 349.23, 293.66, 220]
  notes.forEach((freq, i) => {
    const delay = i * 0.14
    window.setTimeout(() => {
      playTone(ctx, volume, {
        freq,
        duration: 0.2,
        type: 'sawtooth',
        gain: 0.12,
        slideTo: freq * 0.85,
      })
    }, delay * 1000)
  })
}

export function playMeloTick(ctx: AudioContext, volume: number): void {
  playTone(ctx, volume, {
    freq: 990,
    duration: 0.035,
    type: 'sine',
    gain: 0.08,
  })
}

/** Soft looping-ish ambience stub (one-shot texture). */
export function playAmbienceStub(
  ctx: AudioContext,
  volume: number,
  arenaKey: string,
): void {
  const profiles: Record<string, { filterFreq: number; gain: number }> = {
    wind: { filterFreq: 400, gain: 0.06 },
    birds: { filterFreq: 2800, gain: 0.05 },
    traffic: { filterFreq: 180, gain: 0.07 },
    plains: { filterFreq: 400, gain: 0.06 },
    park: { filterFreq: 2800, gain: 0.05 },
    city: { filterFreq: 180, gain: 0.07 },
  }
  const p = profiles[arenaKey] ?? profiles.wind!
  playNoiseBurst(ctx, volume, {
    duration: 0.45,
    gain: p.gain,
    filterFreq: p.filterFreq,
    filterType: 'bandpass',
  })
  if (arenaKey === 'birds' || arenaKey === 'park') {
    playTone(ctx, volume, {
      freq: 1400 + Math.random() * 400,
      duration: 0.06,
      type: 'sine',
      gain: 0.04,
      slideTo: 1800,
    })
  }
}

const SFX_MAP: Record<
  Exclude<SfxName, 'ambience'>,
  (ctx: AudioContext, volume: number) => void
> = {
  uiClick: playUiClick,
  hit: playHit,
  attack: playAttack,
  ko: playKo,
  chaos: playChaos,
  victory: playVictory,
  defeat: playDefeat,
  meloTick: playMeloTick,
}

export function playSfxByName(
  ctx: AudioContext,
  name: SfxName,
  volume: number,
  arenaKey?: string,
): void {
  if (name === 'ambience') {
    playAmbienceStub(ctx, volume, arenaKey ?? 'wind')
    return
  }
  SFX_MAP[name](ctx, volume)
}
