'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense, useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { ArenaScene } from '@/components/arenas/ArenaScene'
import {
  BattleUnits,
  CLONE_RENDER_SCALE,
  DEFAULT_BATTLE_MESH,
  type CloneLook,
  type EventCue,
  type LiveEventBuffer,
  type VisualSyncInfo,
} from '@/components/battle/BattleUnits'
import type { HairStyle, MeshParams } from '@/lib/avatar/types'
import type { ArenaId } from '@/lib/arenas/types'
import type { BattleResult, UnitState } from '@/lib/sim/types'

export type BattleCanvasProps = {
  arenaId: ArenaId
  result?: BattleResult | null
  /** Hybrid: true once battle is spawned (units live in liveUnitsRef). */
  liveActive?: boolean
  liveUnitsRef?: MutableRefObject<UnitState[] | null>
  /** Hybrid event queue, drained inside the R3F frame loop. */
  liveEventsRef?: MutableRefObject<LiveEventBuffer>
  playbackTick?: number
  playbackTickRef?: MutableRefObject<number>
  controlledUnitId?: string | null
  followControlled?: boolean
  firstPerson?: boolean
  meshParams?: MeshParams
  cloneColors?: { skin: string; outfit: string; hair: string }
  hairStyle?: HairStyle
  /** Enemy-team clone cosmetics for Character Duel. */
  enemyCloneLook?: CloneLook
  /** Per-allied-squad cosmetics for social Squad Runs. */
  playerCloneLooks?: Record<string, CloneLook>
  onEventCue?: (type: EventCue) => void
  onVisualSync?: (info: VisualSyncInfo) => void
}

function FollowCamera({
  controlledUnitId,
  syncRef,
  enabled,
}: {
  controlledUnitId?: string | null
  syncRef: React.MutableRefObject<VisualSyncInfo | null>
  enabled: boolean
}) {
  const { camera, controls } = useThree()
  const camTarget = useRef(new THREE.Vector3())
  const lookTarget = useRef(new THREE.Vector3())

  useFrame(() => {
    if (!enabled || !controlledUnitId || !syncRef.current) return
    const u = syncRef.current.units.find(
      (x) => x.id === controlledUnitId && x.alive,
    )
    if (!u) return

    camTarget.current.set(u.x + 14, 16, u.z + 14)
    camera.position.lerp(camTarget.current, 0.06)

    const orbit = controls as null | {
      target: THREE.Vector3
      update: () => void
    }
    if (orbit?.target) {
      lookTarget.current.set(u.x, 0.5, u.z)
      orbit.target.lerp(lookTarget.current, 0.08)
      orbit.update()
    }
  })

  return null
}

const FP_FOV = 70

function FirstPersonCamera({
  controlledUnitId,
  syncRef,
  meshParams,
}: {
  controlledUnitId?: string | null
  syncRef: React.MutableRefObject<VisualSyncInfo | null>
  meshParams?: MeshParams
}) {
  const get = useThree((state) => state.get)
  const lookTarget = useRef(new THREE.Vector3())
  const controlledRef = useRef(controlledUnitId)

  useEffect(() => {
    controlledRef.current = controlledUnitId
  }, [controlledUnitId])

  useEffect(() => {
    const cam = get().camera as THREE.PerspectiveCamera
    const sync = syncRef.current
    const prevFov = cam.fov
    cam.fov = FP_FOV
    cam.updateProjectionMatrix()
    return () => {
      // Only restore third-person when leaving FP mode (unmount), not on
      // controlled-unit handoff while still first-person.
      const id = controlledRef.current
      const u = id ? sync?.units.find((x) => x.id === id) : null
      if (u) {
        cam.position.set(u.x + 14, 16, u.z + 14)
        cam.lookAt(u.x, 0.5, u.z)
      }
      cam.fov = prevFov
      cam.updateProjectionMatrix()
    }
  }, [get, syncRef])

  useFrame((state) => {
    if (!controlledUnitId || !syncRef.current) return
    const u = syncRef.current.units.find(
      (x) => x.id === controlledUnitId && x.alive,
    )
    if (!u) return

    const mesh = meshParams ?? DEFAULT_BATTLE_MESH
    const legH = 0.38 * mesh.legsY
    const torsoH = 0.42 * mesh.torsoY
    const headS = 0.28 * mesh.headScale
    const heightScale =
      Number.isFinite(mesh.heightScale) && (mesh.heightScale ?? 0) > 0
        ? mesh.heightScale!
        : 1
    const eyeY =
      (legH + torsoH + headS * 0.55) * CLONE_RENDER_SCALE * heightScale

    state.camera.position.set(u.x, eyeY, u.z)
    lookTarget.current.set(
      u.x + Math.sin(u.heading),
      eyeY,
      u.z + Math.cos(u.heading),
    )
    state.camera.lookAt(lookTarget.current)
  })

  return null
}

function SceneInner(props: BattleCanvasProps) {
  const {
    arenaId,
    result,
    liveActive,
    liveUnitsRef,
    liveEventsRef,
    playbackTick,
    playbackTickRef,
    controlledUnitId,
    followControlled,
    firstPerson,
    meshParams,
    cloneColors,
    hairStyle,
    enemyCloneLook,
    playerCloneLooks,
    onEventCue,
    onVisualSync,
  } = props

  const syncRef = useRef<VisualSyncInfo | null>(null)
  return (
    <>
      <ArenaScene arenaId={arenaId} quality="battle" />
      <BattleUnits
        events={liveActive ? undefined : result?.events}
        liveUnitsRef={liveActive ? liveUnitsRef : undefined}
        liveEventsRef={liveActive ? liveEventsRef : undefined}
        visualSyncRef={syncRef}
        playbackTick={playbackTick ?? 0}
        playbackTickRef={playbackTickRef}
        meshParams={meshParams}
        cloneColors={cloneColors}
        hairStyle={hairStyle}
        enemyCloneLook={enemyCloneLook}
        playerCloneLooks={playerCloneLooks}
        controlledUnitId={controlledUnitId}
        firstPerson={firstPerson}
        onEventCue={onEventCue}
        onVisualSync={onVisualSync}
      />
      {firstPerson && controlledUnitId ? (
        <FirstPersonCamera
          controlledUnitId={controlledUnitId}
          syncRef={syncRef}
          meshParams={meshParams}
        />
      ) : (
        <>
          <OrbitControls
            makeDefault
            enablePan
            maxPolarAngle={Math.PI / 2.15}
            minPolarAngle={0.35}
            minDistance={12}
            maxDistance={55}
            target={[0, 0, 0]}
          />
          <FollowCamera
            controlledUnitId={controlledUnitId}
            syncRef={syncRef}
            enabled={Boolean(followControlled && controlledUnitId)}
          />
        </>
      )}
    </>
  )
}

/** R3F canvas hosting arena + units + isometric-ish camera. */
export function BattleCanvas(props: BattleCanvasProps) {
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        camera={{ position: [28, 32, 28], fov: 42, near: 0.1, far: 320 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <SceneInner {...props} />
        </Suspense>
      </Canvas>
    </div>
  )
}
