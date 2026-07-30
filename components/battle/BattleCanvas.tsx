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
  type EventCue,
  type VisualSyncInfo,
} from '@/components/battle/BattleUnits'
import type { MeshParams } from '@/lib/avatar/types'
import type { ArenaId } from '@/lib/arenas/types'
import type { BattleEvent, BattleResult, UnitState } from '@/lib/sim/types'

export type BattleCanvasProps = {
  arenaId: ArenaId
  result?: BattleResult | null
  /** Hybrid: true once battle is spawned (units live in liveUnitsRef). */
  liveActive?: boolean
  liveUnitsRef?: MutableRefObject<UnitState[] | null>
  liveEvents?: BattleEvent[]
  playbackTick?: number
  playbackTickRef?: MutableRefObject<number>
  controlledUnitId?: string | null
  followControlled?: boolean
  firstPerson?: boolean
  meshParams?: MeshParams
  cloneColors?: { skin: string; outfit: string; hair: string }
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
  const { camera } = useThree()
  const lookTarget = useRef(new THREE.Vector3())

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const prevFov = cam.fov
    cam.fov = FP_FOV
    cam.updateProjectionMatrix()
    return () => {
      // Runs before OrbitControls' mount effect in the same commit, so it
      // captures a sane third-person baseline instead of clamping to minDistance.
      const u = controlledUnitId
        ? syncRef.current?.units.find((x) => x.id === controlledUnitId)
        : null
      if (u) {
        camera.position.set(u.x + 14, 16, u.z + 14)
        camera.lookAt(u.x, 0.5, u.z)
      }
      cam.fov = prevFov
      cam.updateProjectionMatrix()
    }
  }, [camera, controlledUnitId, syncRef])

  useFrame(() => {
    if (!controlledUnitId || !syncRef.current) return
    const u = syncRef.current.units.find(
      (x) => x.id === controlledUnitId && x.alive,
    )
    if (!u) return

    const mesh = meshParams ?? DEFAULT_BATTLE_MESH
    const legH = 0.38 * mesh.legsY
    const torsoH = 0.42 * mesh.torsoY
    const headS = 0.28 * mesh.headScale
    const eyeY = (legH + torsoH + headS * 0.55) * CLONE_RENDER_SCALE

    camera.position.set(u.x, eyeY, u.z)
    lookTarget.current.set(
      u.x + Math.sin(u.heading),
      eyeY,
      u.z + Math.cos(u.heading),
    )
    camera.lookAt(lookTarget.current)
  })

  return null
}

function SceneInner(props: BattleCanvasProps) {
  const {
    arenaId,
    result,
    liveActive,
    liveUnitsRef,
    liveEvents,
    playbackTick,
    playbackTickRef,
    controlledUnitId,
    followControlled,
    firstPerson,
    meshParams,
    cloneColors,
    onEventCue,
    onVisualSync,
  } = props

  const syncRef = useRef<VisualSyncInfo | null>(null)
  const events = liveActive ? (liveEvents ?? []) : (result?.events ?? [])

  return (
    <>
      <ArenaScene arenaId={arenaId} quality="battle" />
      <BattleUnits
        events={events}
        liveUnitsRef={liveActive ? liveUnitsRef : undefined}
        visualSyncRef={syncRef}
        playbackTick={playbackTick ?? 0}
        playbackTickRef={playbackTickRef}
        meshParams={meshParams}
        cloneColors={cloneColors}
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
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [28, 32, 28], fov: 42, near: 0.1, far: 200 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <SceneInner {...props} />
        </Suspense>
      </Canvas>
    </div>
  )
}
