'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { ArenaScene } from '@/components/arenas/ArenaScene'
import {
  BattleUnits,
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
        onEventCue={onEventCue}
        onVisualSync={onVisualSync}
      />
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
