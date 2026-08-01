'use client'

import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import type { Group } from 'three'
import {
  DEFAULT_ENEMY_HEIGHT,
  ENEMY_TARGET_HEIGHT,
  VoxelEnemyMesh,
} from '@/components/avatar/VoxelMiniFig'

/** Beyond this many distinct kinds, models get too small to read — the rest just get counted. */
const MAX_RENDERED_KINDS = 4

/** Wide enough to clear the escalator model (the catalog's widest, ~1.5 units). */
const LINEUP_SPACING = 1.7

/**
 * A slow turntable spin only reads right on a single centered subject — spun as
 * a group, a multi-item lineup swings the outer items through a wide arc and
 * they occlude each other mid-rotation. Only used when there's one enemy kind.
 */
function SlowSpin({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25
  })
  return <group ref={ref}>{children}</group>
}

/**
 * The `camera` prop on `<Canvas>` only configures the camera at construction
 * time — it does not react to later prop changes. Since this Canvas stays
 * mounted as the enemy roster grows (1 kind → 4), the camera must be
 * repositioned imperatively whenever the framing needs to change.
 */
function CameraRig({ x, z }: { x: number; z: number }) {
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    camera.position.set(x, 1.6, z)
    camera.lookAt(0, 0, 0)
  }, [camera, x, z])
  return null
}

/**
 * A per-kind floor offset would put each model's feet at a different height
 * and detach the shared ContactShadows plane from most of them — so the
 * whole lineup shares one floor, derived from the tallest kind on screen.
 */
function groundYFor(kinds: string[]): number {
  const tallest = Math.max(
    ...kinds.map((k) => ENEMY_TARGET_HEIGHT[k] ?? DEFAULT_ENEMY_HEIGHT),
  )
  return -tallest / 2
}

function Rig({ kinds, camX, camZ }: { kinds: string[]; camX: number; camZ: number }) {
  const startX = -((kinds.length - 1) * LINEUP_SPACING) / 2
  const groundY = groundYFor(kinds)

  const models = (
    <>
      {kinds.map((kind, i) => (
        <group key={kind} position={[startX + i * LINEUP_SPACING, groundY, 0]}>
          <VoxelEnemyMesh kind={kind} castShadow={false} />
        </group>
      ))}
    </>
  )

  return (
    <>
      <CameraRig x={camX} z={camZ} />
      <ambientLight intensity={0.65} />
      <directionalLight
        position={[4, 8, 3]}
        intensity={1.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-3, 4, -2]} intensity={0.35} color="#ffe8a3" />
      {kinds.length === 1 ? <SlowSpin>{models}</SlowSpin> : models}
      <ContactShadows
        position={[0, groundY, 0]}
        opacity={0.35}
        scale={6}
        blur={2.2}
        far={3}
      />
    </>
  )
}

function PreviewFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--poly-coral)]/10 text-sm font-medium text-[var(--poly-ink-muted)]">
      Loading the enemy…
    </div>
  )
}

export type EnemyPreviewProps = {
  /** Unique enemy kinds to render side by side. */
  kinds: string[]
  compact?: boolean
}

export function EnemyPreview({ kinds, compact = true }: EnemyPreviewProps) {
  if (kinds.length === 0) return null
  const shown = kinds.slice(0, MAX_RENDERED_KINDS)
  const overflow = kinds.length - shown.length
  const spread = Math.max(0, shown.length - 1)
  // A single enemy gets the same flattering 3/4 portrait angle as the player's
  // card; a lineup needs a centered camera or one side crowds out of frame.
  const camX = shown.length <= 1 ? 1.6 : 0
  // The card is portrait (220×280), so the *horizontal* FOV is much narrower
  // than the nominal (vertical) 44° — distance must be derived from that, not
  // from the vertical fov, or a wide lineup clips at the card's edges.
  const camZ = shown.length <= 1 ? 4.0 : 3.4 * (spread + 1)

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[1.75rem] border-[4px] border-[var(--poly-ink)] bg-[linear-gradient(165deg,#ffe0d6_0%,#fff6d6_45%,#e8f6ff_100%)] shadow-[6px_6px_0_var(--poly-ink)] ${
        compact ? 'h-[240px] sm:h-[280px]' : 'h-[320px] sm:h-[380px]'
      }`}
    >
      <Suspense fallback={<PreviewFallback />}>
        <Canvas
          shadows="percentage"
          camera={{ position: [camX, 1.6, camZ], fov: 44 }}
          gl={{ antialias: true, alpha: true }}
          dpr={[1, 1.75]}
          className="h-full w-full"
        >
          <Rig kinds={shown} camX={camX} camZ={camZ} />
        </Canvas>
      </Suspense>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[1.5rem] ring-1 ring-inset ring-white/40"
      />
      {overflow > 0 ? (
        <span className="absolute bottom-2 right-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]">
          +{overflow} more
        </span>
      ) : null}
    </div>
  )
}
