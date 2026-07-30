import {
  playAmbienceStub,
  playDefeat,
  playSfxByName,
  playVictory,
  type SfxName,
} from '@/lib/audio/procedural'

export type MusicBed = 'menu' | 'battle'
export type StingerKind = 'victory' | 'defeat'

type MusicHandle = {
  stop: () => void
}

/**
 * Singleton audio facade. Procedural Web Audio beds + SFX.
 * Call unlock() after the first user gesture.
 */
class AudioManagerImpl {
  musicVolume = 0.55
  sfxVolume = 0.75
  muted = false

  private ctx: AudioContext | null = null
  private unlocked = false
  private music: MusicHandle | null = null
  private ambienceTimer: ReturnType<typeof setInterval> | null = null
  private currentBed: MusicBed | null = null
  private unlockBound = false

  get isUnlocked(): boolean {
    return this.unlocked
  }

  /** Resume / create AudioContext. Safe to call multiple times. */
  unlock(): void {
    if (typeof window === 'undefined') return
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      this.ctx = new Ctx()
    }
    void this.ctx.resume()
    this.unlocked = this.ctx.state === 'running' || this.ctx.state === 'suspended'
    if (this.ctx.state === 'running') this.unlocked = true
  }

  /** Attach one-shot pointerdown unlock listener (idempotent). */
  bindUnlockOnGesture(): void {
    if (typeof window === 'undefined' || this.unlockBound) return
    this.unlockBound = true
    const handler = () => {
      this.unlock()
      window.removeEventListener('pointerdown', handler)
    }
    window.addEventListener('pointerdown', handler, { once: true })
  }

  setMusicVolume(v: number): void {
    this.musicVolume = clamp01(v)
  }

  setSfxVolume(v: number): void {
    this.sfxVolume = clamp01(v)
  }

  setMuted(m: boolean): void {
    this.muted = m
    if (m) {
      this.stopMusic()
      this.stopAmbience()
    }
  }

  private effectiveSfx(): number {
    return this.muted ? 0 : this.sfxVolume
  }

  private effectiveMusic(): number {
    return this.muted ? 0 : this.musicVolume
  }

  private ensureCtx(): AudioContext | null {
    if (!this.ctx) this.unlock()
    return this.ctx
  }

  playSfx(name: SfxName): void {
    const ctx = this.ensureCtx()
    if (!ctx || this.muted) return
    void ctx.resume()
    playSfxByName(ctx, name, this.effectiveSfx())
  }

  playMusic(bed: MusicBed): void {
    if (this.currentBed === bed && this.music) return
    this.stopMusic()
    const ctx = this.ensureCtx()
    if (!ctx || this.muted) return
    void ctx.resume()
    this.currentBed = bed
    this.music =
      bed === 'menu' ? startMenuBed(ctx, () => this.effectiveMusic()) : startBattleBed(ctx, () => this.effectiveMusic())
  }

  stopMusic(): void {
    this.music?.stop()
    this.music = null
    this.currentBed = null
  }

  playAmbience(arenaKey: string): void {
    this.stopAmbience()
    const ctx = this.ensureCtx()
    if (!ctx || this.muted) return
    void ctx.resume()

    const tick = () => {
      if (this.muted || !this.ctx) return
      playAmbienceStub(this.ctx, this.effectiveSfx() * 0.45, arenaKey)
    }
    tick()
    this.ambienceTimer = setInterval(tick, 2800)
  }

  stopAmbience(): void {
    if (this.ambienceTimer) {
      clearInterval(this.ambienceTimer)
      this.ambienceTimer = null
    }
  }

  playStinger(kind: StingerKind): void {
    const ctx = this.ensureCtx()
    if (!ctx || this.muted) return
    void ctx.resume()
    const vol = this.effectiveSfx()
    if (kind === 'victory') playVictory(ctx, vol)
    else playDefeat(ctx, vol)
  }
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n))
}

/** Quiet quirky arpeggio bed — CPU-light (few oscillators, long intervals). */
function startMenuBed(
  ctx: AudioContext,
  getVolume: () => number,
): MusicHandle {
  const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63]
  let i = 0
  let stopped = false
  let timer: ReturnType<typeof setInterval> | null = null

  const blip = () => {
    if (stopped) return
    const vol = getVolume()
    if (vol <= 0) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    const out = ctx.createGain()
    out.gain.value = vol * 0.35
    out.connect(ctx.destination)

    osc.type = 'triangle'
    osc.frequency.value = notes[i % notes.length]!
    i++
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(0.08, t0 + 0.02)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28)
    osc.connect(env)
    env.connect(out)
    osc.start(t0)
    osc.stop(t0 + 0.32)
    osc.onended = () => {
      osc.disconnect()
      env.disconnect()
      out.disconnect()
    }
  }

  blip()
  timer = setInterval(blip, 420)

  return {
    stop: () => {
      stopped = true
      if (timer) clearInterval(timer)
      timer = null
    },
  }
}

/** Slightly punchier low pulse for battle — still toy-like. */
function startBattleBed(
  ctx: AudioContext,
  getVolume: () => number,
): MusicHandle {
  const bass = [110, 130.81, 98, 146.83]
  let i = 0
  let stopped = false
  let timer: ReturnType<typeof setInterval> | null = null

  const pulse = () => {
    if (stopped) return
    const vol = getVolume()
    if (vol <= 0) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    const out = ctx.createGain()
    out.gain.value = vol * 0.4
    out.connect(ctx.destination)

    osc.type = 'square'
    osc.frequency.value = bass[i % bass.length]!
    i++
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(0.07, t0 + 0.015)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18)
    osc.connect(env)
    env.connect(out)
    osc.start(t0)
    osc.stop(t0 + 0.22)
    osc.onended = () => {
      osc.disconnect()
      env.disconnect()
      out.disconnect()
    }
  }

  pulse()
  timer = setInterval(pulse, 280)

  return {
    stop: () => {
      stopped = true
      if (timer) clearInterval(timer)
      timer = null
    },
  }
}

export const AudioManager = new AudioManagerImpl()
