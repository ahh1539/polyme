'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BattleCanvas } from '@/components/battle/BattleCanvas'
import { BattleHUD } from '@/components/battle/BattleHUD'
import { BattlePauseOverlay } from '@/components/battle/BattlePauseOverlay'
import {
  createLiveEventBuffer,
  type EventCue,
  type LiveEventBuffer,
} from '@/components/battle/BattleUnits'
import { avatarToMeshParams } from '@/lib/avatar'
import { buildBattleOptions, estimateOdds } from '@/lib/battle/options'
import { getScenario } from '@/lib/scenarios'
import {
  createLiveBattle,
  type LiveBattle,
  type PlayerIntent,
  type UnitState,
} from '@/lib/sim'
import { AudioManager } from '@/lib/audio/manager'
import { getArena } from '@/lib/arenas'
import { useAvatarStore } from '@/lib/store/avatar-store'
import { useBattleStore } from '@/lib/store/battle-store'
import { useSettingsUiStore } from '@/lib/store/settings-ui-store'

const TICKS_PER_SEC = 12

function emptyKeys() {
  return { w: false, a: false, s: false, d: false, space: false }
}

export default function BattlePage() {
  const router = useRouter()
  const {
    scenarioId,
    arenaId,
    cloneCount,
    seed,
    battleMode,
    lastResult,
    customEnemies,
    opponentConfig,
    opponentCloneCount,
    socialBattle,
    shareVersionBehind,
    setLastResult,
  } = useBattleStore()
  const avatar = useAvatarStore((s) => s.config)

  const scenario = getScenario(scenarioId)
  const [speed, setSpeed] = useState(0.5)
  const speedRef = useRef(speed)
  useEffect(() => {
    speedRef.current = speed
  }, [speed])
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const pausedBySettingsRef = useRef(false)
  const settingsOpen = useSettingsUiStore((state) => state.open)
  const keys = useRef(emptyKeys())
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  // Settings modal freezes the sim while open, then resumes if it was the pause cause.
  useEffect(() => {
    if (settingsOpen) {
      if (!pausedRef.current) {
        pausedBySettingsRef.current = true
        keys.current = emptyKeys()
        pausedRef.current = true
        setPaused(true)
      }
      return
    }

    if (pausedBySettingsRef.current) {
      pausedBySettingsRef.current = false
      pausedRef.current = false
      setPaused(false)
    }
  }, [settingsOpen])

  // Escape toggles pause (battle stays mounted). Settings owns Esc while open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.repeat) return
      if (useSettingsUiStore.getState().open) return
      e.preventDefault()
      setPaused((p) => {
        const next = !p
        pausedRef.current = next
        pausedBySettingsRef.current = false
        if (next) keys.current = emptyKeys()
        return next
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const [playbackTick, setPlaybackTick] = useState(0)
  const playbackTickRef = useRef(0)
  const [livingPlayer, setLivingPlayer] = useState(0)
  const [livingEnemy, setLivingEnemy] = useState(0)
  const [controlledId, setControlledId] = useState<string | null>(null)
  const [controlling, setControlling] = useState(false)
  const [firstPerson, setFirstPerson] = useState(false)
  const [hybridMorale, setHybridMorale] = useState<{
    speedPenalty: number
    damageTakenMult: number
  } | null>(null)
  const controlledIdRef = useRef<string | null>(null)
  const controllingRef = useRef(false)
  useEffect(() => {
    controlledIdRef.current = controlledId
  }, [controlledId])
  /** Hybrid spawn gate only — units stream via liveUnitsRef (no per-frame setState). */
  const [liveReady, setLiveReady] = useState(false)
  const liveUnitsRef = useRef<UnitState[] | null>(null)
  const liveEventsRef = useRef<LiveEventBuffer>(createLiveEventBuffer())

  const liveRef = useRef<LiveBattle | null>(null)
  const eventCursor = useRef(0)
  const finished = useRef(false)

  const meshParams = useMemo(
    () => avatarToMeshParams(avatar.quick),
    [avatar.quick],
  )
  const cloneColors = useMemo(
    () => ({
      skin: avatar.quick.skinTone,
      outfit: avatar.quick.outfitColor,
      hair: avatar.quick.hairColor,
    }),
    [avatar.quick],
  )
  const hairStyle = avatar.quick.hairStyle

  const enemyCloneLook = useMemo(() => {
    const opponent = socialBattle?.mode === 'duel'
      ? socialBattle.senderConfig
      : opponentConfig
    if (!opponent) return undefined
    return {
      meshParams: avatarToMeshParams(opponent.quick),
      colors: {
        skin: opponent.quick.skinTone,
        outfit: opponent.quick.outfitColor,
        hair: opponent.quick.hairColor,
      },
      hairStyle: opponent.quick.hairStyle,
    }
  }, [opponentConfig, socialBattle])

  const playerCloneLooks = useMemo(() => {
    if (socialBattle?.mode !== 'squad') return undefined
    const friend = socialBattle.senderConfig
    return {
      friend: {
        meshParams: avatarToMeshParams(friend.quick),
        colors: {
          skin: friend.quick.skinTone,
          outfit: friend.quick.outfitColor,
          hair: friend.quick.hairColor,
        },
        hairStyle: friend.quick.hairStyle,
      },
    }
  }, [socialBattle])

  const onEventCue = useCallback((type: EventCue) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('polyme:battle-cue', { detail: { type } }),
      )
    }
  }, [])

  useEffect(() => {
    AudioManager.playMusic('battle')
    const arena = getArena(arenaId)
    AudioManager.playAmbience(arena.ambienceKey)
    return () => {
      AudioManager.stopMusic()
      AudioManager.stopAmbience()
    }
  }, [arenaId])

  const goResults = useCallback(() => {
    if (finished.current) return
    finished.current = true
    router.push('/results')
  }, [router])

  // lastResult is irrelevant to a running hybrid battle. Keeping this value
  // null in hybrid mode prevents the result write from recreating the battle
  // during the navigation to /results.
  const autoResult = battleMode === 'auto' ? lastResult : null

  // Auto: require lastResult. Hybrid: create live battle.
  useEffect(() => {
    finished.current = false
    pausedRef.current = false
    keys.current = emptyKeys()
    liveRef.current = null
    liveUnitsRef.current = null
    eventCursor.current = 0
    controlledIdRef.current = null
    controllingRef.current = false

    const eventBuffer = liveEventsRef.current
    eventBuffer.generation += 1
    eventBuffer.events.length = 0

    if (battleMode === 'auto') {
      if (!autoResult) {
        router.replace('/setup')
        return
      }
      playbackTickRef.current = 0
      return
    }

    // Hybrid
    if (!seed) {
      router.replace('/setup')
      return
    }
    const options = buildBattleOptions({
      scenarioId,
      arenaId,
      cloneCount,
      seed,
      avatar,
      customEnemies,
      opponentConfig,
      opponentCloneCount,
      socialBattle,
    })
    if (!options) {
      router.replace('/setup')
      return
    }

    const live = createLiveBattle(options)
    liveRef.current = live
    const initialEvents = live.getEventsSince(0)
    eventCursor.current = initialEvents.length
    eventBuffer.events.push(...initialEvents)
    liveUnitsRef.current = live.state.units
    const firstClone = live.state.units.find(
      (u) => u.team === 'player' && u.alive,
    )
    if (firstClone) {
      controlledIdRef.current = firstClone.id
      controllingRef.current = true
    } else {
      controlledIdRef.current = null
      controllingRef.current = false
    }

    return () => {
      if (liveRef.current === live) liveRef.current = null
      liveUnitsRef.current = null
      controllingRef.current = false
      controlledIdRef.current = null
      keys.current = emptyKeys()
      eventBuffer.generation += 1
      eventBuffer.events.length = 0
      setLiveReady(false)
      setHybridMorale(null)
    }
  }, [
    battleMode,
    autoResult,
    seed,
    scenarioId,
    arenaId,
    cloneCount,
    customEnemies,
    opponentConfig,
    opponentCloneCount,
    socialBattle,
    avatar,
    router,
  ])

  // Auto playback clock
  useEffect(() => {
    if (battleMode !== 'auto' || !autoResult) return
    let raf = 0
    let acc = 0
    let last = performance.now()
    let tick = playbackTickRef.current
    let initialized = false

    const loop = (now: number) => {
      if (!initialized) {
        initialized = true
        pausedRef.current = false
        setPaused(false)
        setFirstPerson(false)
        setControlledId(null)
        setControlling(false)
        setPlaybackTick(0)
        setLivingPlayer(
          autoResult.units.filter((u) => u.team === 'player' && u.alive).length,
        )
        setLivingEnemy(
          autoResult.units.filter((u) => u.team === 'enemy' && u.alive).length,
        )
      }
      if (pausedRef.current) {
        last = now
        raf = requestAnimationFrame(loop)
        return
      }

      const dt = (now - last) / 1000
      last = now
      acc += dt * TICKS_PER_SEC * speedRef.current
      // At most 2 sim ticks per frame — prevents teleporting through waypoints.
      let steps = 0
      while (acc >= 1 && steps < 2) {
        acc -= 1
        steps++
        tick = Math.min(autoResult.durationTicks, tick + 1)
        playbackTickRef.current = tick
        if (tick >= autoResult.durationTicks) {
          setPlaybackTick(tick)
          onEventCue('victory')
          goResults()
          return
        }
      }
      // Drop excess accumulator during hitch so we don't catch up in a burst.
      if (acc > 2) acc = 2
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [battleMode, autoResult, goResults, onEventCue])

  // Hybrid keyboard + sim tick
  useEffect(() => {
    if (battleMode !== 'hybrid') return

    const down = (e: KeyboardEvent) => {
      if (pausedRef.current) return
      const k = e.key.toLowerCase()
      if (k === 'w') keys.current.w = true
      if (k === 'a') keys.current.a = true
      if (k === 's') keys.current.s = true
      if (k === 'd') keys.current.d = true
      if (k === ' ') {
        keys.current.space = true
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'w') keys.current.w = false
      if (k === 'a') keys.current.a = false
      if (k === 's') keys.current.s = false
      if (k === 'd') keys.current.d = false
      if (k === ' ') keys.current.space = false
    }
    const clearKeys = () => {
      keys.current = emptyKeys()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearKeys)

    let raf = 0
    let acc = 0
    let last = performance.now()
    let initialized = false

    const loop = (now: number) => {
      const live = liveRef.current
      if (!live || live.isDone()) {
        if (live?.isDone()) {
          const result = live.getResult()
          if (result) setLastResult(result)
          goResults()
        }
        return
      }

      if (!initialized) {
        initialized = true
        pausedRef.current = false
        setPaused(false)
        let morale: {
          speedPenalty: number
          damageTakenMult: number
        } | null = null
        for (const event of liveEventsRef.current.events) {
          if (event.type === 'morale') {
            morale = {
              speedPenalty: event.payload.speedPenalty,
              damageTakenMult: event.payload.damageTakenMult,
            }
            break
          }
        }
        setHybridMorale(morale)
        setLiveReady(true)
        setFirstPerson(false)
        setControlledId(controlledIdRef.current)
        setControlling(controllingRef.current)
      }

      if (pausedRef.current) {
        last = now
        raf = requestAnimationFrame(loop)
        return
      }

      const dt = (now - last) / 1000
      last = now
      acc += dt * TICKS_PER_SEC * speedRef.current

      let steps = 0
      while (acc >= 1 && !live.isDone() && steps < 2) {
        acc -= 1
        steps++
        let intent: PlayerIntent | undefined
        const intentId = controlledIdRef.current
        if (controllingRef.current && intentId) {
          const dx =
            (keys.current.d ? 1 : 0) - (keys.current.a ? 1 : 0)
          const dz =
            (keys.current.s ? 1 : 0) - (keys.current.w ? 1 : 0)
          intent = {
            unitId: intentId,
            dx,
            dz,
            attack: keys.current.space,
          }
          // Space is edge-ish: clear after one tick so we don't spam forever
          keys.current.space = false
        }
        live.tick(intent)
      }
      if (acc > 2) acc = 2

      // Hand off to next living clone when the controlled unit dies
      if (controllingRef.current && controlledIdRef.current) {
        const stillAlive = live.state.units.some(
          (u) => u.id === controlledIdRef.current && u.alive,
        )
        if (!stillAlive) {
          const next = live.state.units.find(
            (u) => u.team === 'player' && u.alive,
          )
          if (next) {
            controlledIdRef.current = next.id
            controllingRef.current = true
            setControlledId(next.id)
            setControlling(true)
          } else {
            controlledIdRef.current = null
            controllingRef.current = false
            setFirstPerson(false)
            setControlledId(null)
            setControlling(false)
          }
        }
      }

      // Units: mutate ref only — BattleUnits reads this in useFrame.
      liveUnitsRef.current = live.state.units

      if (steps > 0) {
        const fresh = live.getEventsSince(eventCursor.current)
        if (fresh.length) {
          eventCursor.current += fresh.length
          liveEventsRef.current.events.push(...fresh)
        }
      }

      if (live.isDone()) {
        const result = live.getResult()
        if (result) setLastResult(result)
        onEventCue('victory')
        goResults()
        return
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearKeys)
      clearKeys()
    }
  }, [
    battleMode,
    setLastResult,
    goResults,
    onEventCue,
  ])

  const takeWheel = () => {
    const units =
      liveUnitsRef.current ?? liveRef.current?.state.units ?? []
    const first = units.find((u) => u.team === 'player' && u.alive)
    if (!first) return
    controlledIdRef.current = first.id
    controllingRef.current = true
    setControlledId(first.id)
    setControlling(true)
  }

  const pause = () => {
    keys.current = emptyKeys()
    pausedBySettingsRef.current = false
    pausedRef.current = true
    setPaused(true)
  }

  const resume = () => {
    pausedBySettingsRef.current = false
    pausedRef.current = false
    setPaused(false)
  }

  const quitToSetup = () => {
    router.push('/setup')
  }

  const skip = () => {
    if (battleMode === 'auto' && lastResult) {
      setLastResult(lastResult)
      goResults()
      return
    }
    const live = liveRef.current
    if (live) {
      let guard = 0
      while (!live.isDone() && guard < 5000) {
        live.tick()
        guard++
      }
      const result = live.getResult()
      if (result) setLastResult(result)
    }
    goResults()
  }

  const odds = useMemo(() => {
    if (lastResult?.odds != null) return lastResult.odds
    const options = buildBattleOptions({
      scenarioId,
      arenaId,
      cloneCount,
      seed: seed ?? 'preview',
      avatar,
      customEnemies,
      opponentConfig,
      opponentCloneCount,
      socialBattle,
    })
    if (!options) return undefined
    return estimateOdds(
      options.playerAttrs,
      options.playerCount,
      options.enemies,
    )
  }, [
    lastResult,
    scenarioId,
    arenaId,
    cloneCount,
    seed,
    avatar,
    customEnemies,
    opponentConfig,
    opponentCloneCount,
    socialBattle,
  ])

  const moraleBanner =
    battleMode === 'hybrid'
      ? hybridMorale
      : lastResult?.events.find((event) => event.type === 'morale')?.payload ??
        null

  const onVisualSync = useCallback(
    (info: { livingPlayer: number; livingEnemy: number }) => {
      setLivingPlayer(info.livingPlayer)
      setLivingEnemy(info.livingEnemy)
    },
    [],
  )

  if (battleMode === 'auto' && !lastResult) {
    return (
      <div className="flex min-h-full items-center justify-center bg-zinc-950 text-zinc-400">
        Loading battle…
      </div>
    )
  }

  if (battleMode === 'hybrid' && !liveReady) {
    return (
      <div className="flex min-h-full items-center justify-center bg-zinc-950 text-zinc-400">
        Spawning arena…
      </div>
    )
  }

  return (
    <div className="relative min-h-[100dvh] bg-zinc-950">
      <BattleCanvas
        arenaId={arenaId}
        result={battleMode === 'auto' ? lastResult : null}
        liveActive={battleMode === 'hybrid' && liveReady}
        liveUnitsRef={battleMode === 'hybrid' ? liveUnitsRef : undefined}
        liveEventsRef={battleMode === 'hybrid' ? liveEventsRef : undefined}
        playbackTick={playbackTick}
        playbackTickRef={
          battleMode === 'auto' ? playbackTickRef : undefined
        }
        controlledUnitId={controlling ? controlledId : null}
        followControlled={controlling}
        firstPerson={firstPerson}
        meshParams={meshParams}
        cloneColors={cloneColors}
        hairStyle={hairStyle}
        enemyCloneLook={enemyCloneLook}
        playerCloneLooks={playerCloneLooks}
        onEventCue={onEventCue}
        onVisualSync={onVisualSync}
      />
      <BattleHUD
        title={socialBattle?.title ?? scenario?.title ?? 'Battle'}
        playbackSpeed={speed}
        onSpeedChange={setSpeed}
        onSkip={skip}
        onPause={pause}
        livingPlayer={livingPlayer}
        livingEnemy={livingEnemy}
        odds={odds}
        morale={moraleBanner}
        shareVersionBehind={shareVersionBehind}
        showTakeWheel={battleMode === 'hybrid'}
        onTakeWheel={takeWheel}
        controlling={controlling}
        firstPerson={firstPerson}
        onToggleFirstPerson={() => setFirstPerson((f) => !f)}
        modeLabel={
          socialBattle?.mode === 'squad'
            ? 'Squad Run'
            : socialBattle?.mode === 'duel'
              ? 'Rivalry replay'
              : battleMode === 'auto'
            ? 'Auto replay'
            : controlling
              ? "You're in control"
              : 'Take control'
        }
      />
      <BattlePauseOverlay
        open={paused && !settingsOpen}
        onResume={resume}
        onQuit={quitToSetup}
      />
    </div>
  )
}
