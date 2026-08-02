'use client'

import { useFrame } from '@react-three/fiber'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react'
import type { Group } from 'three'
import {
  VoxelEnemyMesh,
  VoxelMiniFig,
  type VoxelJuiceSample,
  type VoxelMotionSample,
} from '@/components/avatar/VoxelMiniFig'
import type { HairStyle, MeshParams } from '@/lib/avatar/types'
import type {
  AttackPayload,
  BattleEvent,
  HitPayload,
  KoPayload,
  MovePayload,
  SpawnPayload,
  UnitState,
} from '@/lib/sim/types'

export type EventCue = 'hit' | 'ko' | 'attack' | 'chaos' | 'victory'

/**
 * Single-producer/single-consumer queue shared by the page RAF and R3F RAF.
 * `generation` changes only when a new live battle is created or cleaned up.
 */
export type LiveEventBuffer = {
  generation: number
  events: BattleEvent[]
  drain(): BattleEvent[]
}

export function createLiveEventBuffer(): LiveEventBuffer {
  const buffer: LiveEventBuffer = {
    generation: 0,
    events: [],
    drain() {
      const pending = buffer.events
      buffer.events = []
      return pending
    },
  }
  return buffer
}

type VisualUnit = {
  id: string
  team: 'player' | 'enemy'
  kind: string
  squadId?: string
  name: string
  x: number
  z: number
  fromX: number
  fromZ: number
  toX: number
  toZ: number
  moveT: number
  hp: number
  maxHp: number
  alive: boolean
  attackPulse: number
  hitFlash: number
  koFall: number
  /** Seconds since death — used to despawn corpses. */
  corpseAge: number
  isPlayerControlled?: boolean
  heading: number
}

export type VisualSyncInfo = {
  livingPlayer: number
  livingEnemy: number
  units: {
    id: string
    x: number
    z: number
    alive: boolean
    team: string
    heading: number
  }[]
}

export type CloneLook = {
  meshParams?: MeshParams
  colors?: { skin: string; outfit: string; hair: string }
  hairStyle?: HairStyle
}

type BattleUnitsProps = {
  events?: BattleEvent[]
  /** Auto/hybrid snapshot — prefer liveUnitsRef for hybrid hot path. */
  liveUnits?: UnitState[]
  /** Hybrid: mutated each sim tick without React setState. */
  liveUnitsRef?: MutableRefObject<UnitState[] | null>
  /** Hybrid: bounded incremental queue drained once per rendered frame. */
  liveEventsRef?: MutableRefObject<LiveEventBuffer>
  /** Camera follow — mutated every frame (no React). */
  visualSyncRef?: MutableRefObject<VisualSyncInfo | null>
  playbackTick?: number
  /** Auto: prefer ref so playback advances without React setState every tick. */
  playbackTickRef?: MutableRefObject<number>
  meshParams?: MeshParams
  cloneColors?: { skin: string; outfit: string; hair: string }
  hairStyle?: HairStyle
  /** Enemy-team clone look (Character Duel). Falls back to player look. */
  enemyCloneLook?: CloneLook
  /** Per-allied-squad looks used by social Squad Runs. */
  playerCloneLooks?: Record<string, CloneLook>
  controlledUnitId?: string | null
  /** Hide the controlled unit's own mesh (first-person view). */
  firstPerson?: boolean
  onEventCue?: (type: EventCue) => void
  /** Living-count HUD only — fired when counts change, not every frame. */
  onVisualSync?: (info: VisualSyncInfo) => void
}

const FOLLOW_RATE = 14
const TEAM_PLAYER_TINT = '#3a86ff'
const TEAM_ENEMY_TINT = '#ef476f'
/** How long dead bodies stay before vanishing (includes KO tumble). */
const CORPSE_LIFETIME = 2
/** Fade-out window at the end of CORPSE_LIFETIME. */
const CORPSE_FADE = 0.35
const EMPTY_EVENTS: BattleEvent[] = []
/** Render scale applied to player clones — used by the FP camera for eye-height. */
export const CLONE_RENDER_SCALE = 0.85
export const DEFAULT_BATTLE_MESH: MeshParams = {
  heightScale: 1,
  legsY: 1,
  torsoY: 1,
  torsoXZ: 1,
  limbThickness: 1,
  headScale: 1,
  postureLean: 0,
  idleBobAmp: 0.04,
}

function emptyMap() {
  return new Map<string, VisualUnit>()
}

/** Sim ids are `${team}-${kind}-${n}` — reliable when the visuals map races React mount. */
function parseUnitIdentity(id: string): {
  kind: string
  team: 'player' | 'enemy'
} | null {
  const match = /^(player|enemy)-(.+)-(\d+)$/.exec(id)
  if (!match) return null
  return {
    team: match[1] as 'player' | 'enemy',
    kind: match[2]!,
  }
}

function resolveUnitMeta(
  id: string,
  seed?: Pick<VisualUnit, 'kind' | 'team' | 'squadId'> | null,
): { kind: string; team: 'player' | 'enemy'; squadId?: string } {
  if (seed) return { kind: seed.kind, team: seed.team, squadId: seed.squadId }
  return parseUnitIdentity(id) ?? { kind: 'clone', team: 'player' }
}

function applySpawn(map: Map<string, VisualUnit>, p: SpawnPayload) {
  map.set(p.unitId, {
    id: p.unitId,
    team: p.team,
    kind: p.kind,
    squadId: p.squadId,
    name: p.name,
    x: p.x,
    z: p.z,
    fromX: p.x,
    fromZ: p.z,
    toX: p.x,
    toZ: p.z,
    moveT: 1,
    hp: p.hp,
    maxHp: p.maxHp,
    alive: true,
    attackPulse: 0,
    hitFlash: 0,
    koFall: 0,
    corpseAge: 0,
    heading: 0,
  })
}

function fireCue(
  cue: MutableRefObject<((t: EventCue) => void) | undefined>,
  type: EventCue,
) {
  cue.current?.(type)
}

function juiceEvent(
  map: Map<string, VisualUnit>,
  ev: BattleEvent,
  cue: MutableRefObject<((t: EventCue) => void) | undefined>,
) {
  switch (ev.type) {
    case 'attack': {
      const p = ev.payload as AttackPayload
      const a = map.get(p.attackerId)
      if (a) a.attackPulse = 1
      fireCue(cue, 'attack')
      break
    }
    case 'hit': {
      const p = ev.payload as HitPayload
      const t = map.get(p.targetId)
      if (t) {
        t.hitFlash = 1
        t.hp = p.remainingHp
      }
      fireCue(cue, 'hit')
      break
    }
    case 'ko': {
      const p = ev.payload as KoPayload
      const t = map.get(p.unitId)
      if (t) {
        t.alive = false
        t.hp = 0
      }
      fireCue(cue, 'ko')
      break
    }
    case 'chaos':
      fireCue(cue, 'chaos')
      break
    case 'victory':
      fireCue(cue, 'victory')
      break
    default:
      break
  }
}

function applyPlaybackEvent(
  map: Map<string, VisualUnit>,
  ev: BattleEvent,
  cue: MutableRefObject<((t: EventCue) => void) | undefined>,
) {
  switch (ev.type) {
    case 'spawn':
      applySpawn(map, ev.payload as SpawnPayload)
      break
    case 'move': {
      const p = ev.payload as MovePayload
      const v = map.get(p.unitId)
      if (v) {
        // Continuous chase target — do not reset a timed lerp that finishes early.
        v.toX = p.x
        v.toZ = p.z
        v.moveT = 0
      }
      break
    }
    default:
      juiceEvent(map, ev, cue)
      break
  }
}

/**
 * Renders army + enemies. Auto mode interpolates from the event log;
 * hybrid mode mirrors live unit state and juices from new events.
 */
export function BattleUnits({
  events = EMPTY_EVENTS,
  liveUnits,
  liveUnitsRef,
  liveEventsRef,
  visualSyncRef,
  playbackTick = 0,
  playbackTickRef,
  meshParams,
  cloneColors,
  hairStyle = 'short',
  enemyCloneLook,
  playerCloneLooks,
  controlledUnitId,
  firstPerson,
  onEventCue,
  onVisualSync,
}: BattleUnitsProps) {
  const visuals = useRef(emptyMap())
  const despawnedIds = useRef(new Set<string>())
  const lastEventIndex = useRef(-1)
  const cue = useRef(onEventCue)
  const sync = useRef(onVisualSync)
  const [unitIds, setUnitIds] = useState<string[]>([])
  const liveMode = liveUnits != null || liveUnitsRef != null
  const wasLive = useRef(false)
  const liveGeneration = useRef(-1)
  const idsNeedRefresh = useRef(false)
  const lastLiving = useRef({ player: -1, enemy: -1 })
  // Reused buffer for visualSyncRef — avoid allocating units[] every frame.
  const syncUnitsBuf = useRef<VisualSyncInfo['units']>([])

  useEffect(() => {
    cue.current = onEventCue
  }, [onEventCue])

  useEffect(() => {
    sync.current = onVisualSync
  }, [onVisualSync])

  const mesh = useMemo(
    () => meshParams ?? DEFAULT_BATTLE_MESH,
    [meshParams],
  )

  const colors = cloneColors ?? {
    skin: '#c68642',
    outfit: '#118ab2',
    hair: '#1a1a1a',
  }

  const enemyMesh = useMemo(
    () => enemyCloneLook?.meshParams ?? mesh,
    [enemyCloneLook?.meshParams, mesh],
  )

  const enemyColors = enemyCloneLook?.colors ?? colors
  const enemyHairStyle = enemyCloneLook?.hairStyle ?? hairStyle

  const autoEvents = liveMode ? EMPTY_EVENTS : events

  // Auto: reset when the replay log changes. Hybrid reset is generation-based
  // in useFrame, so event identity/queue writes never reset live visuals.
  useEffect(() => {
    if (liveMode) {
      if (!wasLive.current) {
        visuals.current = emptyMap()
        despawnedIds.current.clear()
        lastEventIndex.current = -1
        idsNeedRefresh.current = true
        lastLiving.current = { player: -1, enemy: -1 }
        liveGeneration.current = -1
        wasLive.current = true
      }
      return
    }
    wasLive.current = false
    visuals.current = emptyMap()
    despawnedIds.current.clear()
    lastEventIndex.current = -1
    idsNeedRefresh.current = true
    lastLiving.current = { player: -1, enemy: -1 }
    liveGeneration.current = -1
  }, [autoEvents, liveMode])

  const refreshIds = useCallback(() => {
    const next = [...visuals.current.keys()]
    setUnitIds((prev) => {
      if (
        prev.length === next.length &&
        prev.every((id, i) => id === next[i])
      ) {
        return prev
      }
      return next
    })
  }, [])

  useFrame((_, dt) => {
    const map = visuals.current
    let idsDirty = idsNeedRefresh.current
    idsNeedRefresh.current = false
    const live = liveUnitsRef?.current ?? liveUnits ?? null

    if (live) {
      const eventBuffer = liveEventsRef?.current
      if (
        eventBuffer &&
        liveGeneration.current !== eventBuffer.generation
      ) {
        map.clear()
        despawnedIds.current.clear()
        lastEventIndex.current = -1
        lastLiving.current = { player: -1, enemy: -1 }
        liveGeneration.current = eventBuffer.generation
        idsDirty = true
      }

      const seen = new Set<string>()
      for (const u of live) {
        seen.add(u.id)
        const v = map.get(u.id)
        if (!v) {
          // Sim keeps corpses forever — don't resurrect ones we already despawned,
          // and skip units that were already dead the first time we saw them.
          if (!u.alive) {
            despawnedIds.current.add(u.id)
            continue
          }
          despawnedIds.current.delete(u.id)
          map.set(u.id, {
            id: u.id,
            team: u.team,
            kind: u.kind,
            squadId: u.squadId,
            name: u.name,
            x: u.x,
            z: u.z,
            fromX: u.x,
            fromZ: u.z,
            toX: u.x,
            toZ: u.z,
            moveT: 1,
            hp: u.hp,
            maxHp: u.maxHp,
            alive: true,
            attackPulse: 0,
            hitFlash: 0,
            koFall: 0,
            corpseAge: 0,
            isPlayerControlled: u.isPlayerControlled,
            heading: 0,
          })
          idsDirty = true
        } else {
          // Exponential follow of live sim positions — never stop-start.
          const dx = u.x - v.x
          const dz = u.z - v.z
          const k = 1 - Math.exp(-FOLLOW_RATE * dt)
          v.x += dx * k
          v.z += dz * k
          v.toX = u.x
          v.toZ = u.z
          v.moveT = Math.hypot(dx, dz) > 0.04 ? 0 : 1
          v.hp = u.hp
          v.maxHp = u.maxHp
          v.isPlayerControlled = u.isPlayerControlled
          v.squadId = u.squadId
          if (!u.alive) {
            v.alive = false
            v.koFall = Math.min(1, v.koFall + dt * 2.4)
          } else {
            v.alive = true
            v.corpseAge = 0
            despawnedIds.current.delete(u.id)
          }
        }
      }
      for (const id of [...map.keys()]) {
        if (!seen.has(id)) {
          map.delete(id)
          idsDirty = true
        }
      }

      if (eventBuffer) {
        for (const event of eventBuffer.drain()) {
          juiceEvent(map, event, cue)
        }
      } else {
        // Backward-compatible live snapshot mode for callers without a queue.
        const start = lastEventIndex.current + 1
        for (let i = start; i < events.length; i++) {
          juiceEvent(map, events[i]!, cue)
          lastEventIndex.current = i
        }
      }
    } else {
      let i = lastEventIndex.current + 1
      while (i < events.length) {
        const ev = events[i]!
        if (ev.tick > (playbackTickRef?.current ?? playbackTick)) break
        if (ev.type === 'spawn') idsDirty = true
        applyPlaybackEvent(map, ev, cue)
        lastEventIndex.current = i
        i++
      }

      for (const v of map.values()) {
        // Chase latest sim waypoint every frame so gaps between ticks don't idle.
        const dx = v.toX - v.x
        const dz = v.toZ - v.z
        const dist = Math.hypot(dx, dz)
        if (dist > 1e-4) {
          const k = 1 - Math.exp(-FOLLOW_RATE * dt)
          v.x += dx * k
          v.z += dz * k
          v.moveT = dist > 0.05 ? 0 : 1
        } else {
          v.moveT = 1
        }
        if (!v.alive) v.koFall = Math.min(1, v.koFall + dt * 2.2)
      }
    }

    for (const [id, v] of [...map.entries()]) {
      v.attackPulse = Math.max(0, v.attackPulse - dt * 4)
      v.hitFlash = Math.max(0, v.hitFlash - dt * 3.5)
      if (!v.alive) {
        v.corpseAge += dt
        if (v.corpseAge >= CORPSE_LIFETIME) {
          map.delete(id)
          despawnedIds.current.add(id)
          idsDirty = true
        }
      } else {
        v.corpseAge = 0
      }
    }

    if (idsDirty) refreshIds()

    // Camera + HUD sync: mutate ref every frame; React callback only on count change.
    if (visualSyncRef || sync.current) {
      let livingPlayer = 0
      let livingEnemy = 0
      const buf = syncUnitsBuf.current
      let i = 0
      for (const v of map.values()) {
        if (v.alive) {
          if (v.team === 'player') livingPlayer++
          else livingEnemy++
        }
        const slot = buf[i]
        if (slot) {
          slot.id = v.id
          slot.x = v.x
          slot.z = v.z
          slot.alive = v.alive
          slot.team = v.team
          slot.heading = v.heading
        } else {
          buf[i] = {
            id: v.id,
            x: v.x,
            z: v.z,
            alive: v.alive,
            team: v.team,
            heading: v.heading,
          }
        }
        i++
      }
      buf.length = i

      const info: VisualSyncInfo = {
        livingPlayer,
        livingEnemy,
        units: buf,
      }
      if (visualSyncRef) visualSyncRef.current = info

      if (
        sync.current &&
        (livingPlayer !== lastLiving.current.player ||
          livingEnemy !== lastLiving.current.enemy)
      ) {
        lastLiving.current = { player: livingPlayer, enemy: livingEnemy }
        // Clone units for React consumers so buffer mutations don't leak.
        sync.current({
          livingPlayer,
          livingEnemy,
          units: buf.map((u) => ({ ...u })),
        })
      }
    }
  })

  return (
    <group>
      {unitIds.map((id) => (
        <UnitMesh
          key={id}
          id={id}
          visuals={visuals}
          mesh={mesh}
          colors={colors}
          hairStyle={hairStyle}
          enemyMesh={enemyMesh}
          enemyColors={enemyColors}
          enemyHairStyle={enemyHairStyle}
          playerCloneLooks={playerCloneLooks}
          controlledUnitId={controlledUnitId}
          firstPerson={firstPerson}
        />
      ))}
    </group>
  )
}

function UnitMesh({
  id,
  visuals,
  mesh,
  colors,
  hairStyle,
  enemyMesh,
  enemyColors,
  enemyHairStyle,
  playerCloneLooks,
  controlledUnitId,
  firstPerson,
}: {
  id: string
  visuals: MutableRefObject<Map<string, VisualUnit>>
  mesh: MeshParams
  colors: { skin: string; outfit: string; hair: string }
  hairStyle: HairStyle
  enemyMesh: MeshParams
  enemyColors: { skin: string; outfit: string; hair: string }
  enemyHairStyle: HairStyle
  playerCloneLooks?: Record<string, CloneLook>
  controlledUnitId?: string | null
  firstPerson?: boolean
}) {
  const ref = useRef<Group>(null)
  const prevXZ = useRef({ x: 0, z: 0, primed: false })
  /** Live motion — meshes read this in useFrame (no per-frame React state). */
  const motionRef = useRef<VoxelMotionSample>({ moving: false, vx: 0, vz: 0 })
  /** Attack / hit / KO — meshes read this in useFrame (no setState). */
  const juiceRef = useRef<VoxelJuiceSample>({ attack: 0, hit: 0, ko: 0 })
  /** Rendered facing (rotation.y), written by VoxelMiniFig — used by the FP camera. */
  const headingRef = useRef(0)
  const crownRef = useRef(false)

  // Prefer visuals seed; fall back to id parse so a cleared map can't force player clones.
  const [meta, setMeta] = useState(() =>
    resolveUnitMeta(id, visuals.current.get(id)),
  )
  const metaRef = useRef(meta)
  // Crown flips only on control handoff — rare setState OK.
  const [crown, setCrown] = useState(false)
  const isClone = meta.team === 'player' || meta.kind === 'clone'
  const hideForFirstPerson = Boolean(firstPerson && controlledUnitId === id)
  const squadLook =
    meta.team === 'player' && meta.squadId
      ? playerCloneLooks?.[meta.squadId]
      : undefined
  const lookMesh =
    meta.team === 'enemy' ? enemyMesh : squadLook?.meshParams ?? mesh
  const lookColors =
    meta.team === 'enemy' ? enemyColors : squadLook?.colors ?? colors
  const lookHair =
    meta.team === 'enemy' ? enemyHairStyle : squadLook?.hairStyle ?? hairStyle
  const teamTint = meta.team === 'enemy' ? TEAM_ENEMY_TINT : TEAM_PLAYER_TINT

  useFrame((_, dt) => {
    const v = visuals.current.get(id)
    if (!v || !ref.current) {
      if (ref.current) ref.current.visible = false
      return
    }
    // Correct frozen identity if mount raced an empty visuals map.
    if (
      v.kind !== metaRef.current.kind ||
      v.team !== metaRef.current.team ||
      v.squadId !== metaRef.current.squadId
    ) {
      const next = { kind: v.kind, team: v.team, squadId: v.squadId }
      metaRef.current = next
      setMeta(next)
    }
    ref.current.position.set(v.x, 0, v.z)

    // Shrink away in the last beat before despawn.
    const fadeStart = CORPSE_LIFETIME - CORPSE_FADE
    let scale = 1
    if (!v.alive && v.corpseAge > fadeStart) {
      scale = Math.max(0, 1 - (v.corpseAge - fadeStart) / CORPSE_FADE)
    }
    ref.current.scale.setScalar(scale)
    ref.current.visible = scale > 0.02 && !hideForFirstPerson

    let vx = 0
    let vz = 0
    if (!prevXZ.current.primed) {
      prevXZ.current = { x: v.x, z: v.z, primed: true }
    } else {
      const invDt = dt > 1e-5 ? 1 / dt : 0
      vx = (v.x - prevXZ.current.x) * invDt
      vz = (v.z - prevXZ.current.z) * invDt
      prevXZ.current.x = v.x
      prevXZ.current.z = v.z
    }
    const speed = Math.hypot(vx, vz)
    const moving = speed > 0.08 || v.moveT < 1
    // Face chase target when visual velocity is tiny
    if (moving) {
      const tx = v.toX - v.x
      const tz = v.toZ - v.z
      if (Math.hypot(tx, tz) > 1e-4) {
        vx = tx
        vz = tz
      }
    }
    motionRef.current.moving = moving
    motionRef.current.vx = vx
    motionRef.current.vz = vz

    juiceRef.current.attack = v.attackPulse
    juiceRef.current.hit = v.hitFlash
    juiceRef.current.ko = v.koFall

    v.heading = headingRef.current

    const nextCrown =
      controlledUnitId === id ||
      Boolean(v.isPlayerControlled && controlledUnitId === id)
    if (nextCrown !== crownRef.current) {
      crownRef.current = nextCrown
      setCrown(nextCrown)
    }
  })

  return (
    <group ref={ref} visible={!hideForFirstPerson}>
      {isClone ? (
        <VoxelMiniFig
          mesh={lookMesh}
          hairStyle={lookHair}
          colors={{
            skin: lookColors.skin,
            outfit: lookColors.outfit,
            hair: lookColors.hair,
            teamTint,
          }}
          showCrown={crown}
          motionRef={motionRef}
          juiceRef={juiceRef}
          headingRef={headingRef}
          castShadow={false}
          scale={CLONE_RENDER_SCALE}
        />
      ) : (
        <VoxelEnemyMesh
          kind={meta.kind}
          motionRef={motionRef}
          juiceRef={juiceRef}
          castShadow={false}
        />
      )}
    </group>
  )
}
