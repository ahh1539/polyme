'use client'

import type { ArenaObstacle } from '@/lib/sim/arena-obstacles'

type Props = {
  obstacles: readonly ArenaObstacle[]
}

/** Renders sim-authoritative solids so visuals match collision. */
export function ArenaObstacles({ obstacles }: Props) {
  return (
    <group>
      {obstacles.map((o, i) => (
        <ObstacleMesh key={i} obstacle={o} />
      ))}
    </group>
  )
}

function ObstacleMesh({ obstacle: o }: { obstacle: ArenaObstacle }) {
  if (o.kind === 'circle') {
    const visual = o.visual ?? 'rock'
    if (visual === 'pond') {
      // Water disk matches collision r; soft rim + shimmer keeps it readable at ~1.6–2.0
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
            <circleGeometry args={[o.r * 1.14, 24]} />
            <meshStandardMaterial color="#3D8B4F" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]} receiveShadow>
            <circleGeometry args={[o.r * 1.06, 24]} />
            <meshStandardMaterial color="#2A6A78" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.048, 0]} receiveShadow>
            <circleGeometry args={[o.r, 28]} />
            <meshStandardMaterial color="#3DB8FF" transparent opacity={0.88} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.058, 0]} receiveShadow>
            <ringGeometry args={[o.r * 0.42, o.r * 0.88, 24]} />
            <meshStandardMaterial color="#5EC8E8" transparent opacity={0.5} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[-o.r * 0.25, 0.065, o.r * 0.15]}>
            <circleGeometry args={[o.r * 0.18, 8]} />
            <meshStandardMaterial color="#FFF8EF" transparent opacity={0.45} />
          </mesh>
        </group>
      )
    }
    if (visual === 'tree') {
      // Trunk footprint ≈ collision r; canopy stays modest (not a giant blocker)
      const trunk = Math.max(0.28, o.r * 0.55)
      const canopy = Math.max(0.95, o.r * 1.15)
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <boxGeometry args={[trunk, 1.4, trunk]} />
            <meshStandardMaterial color="#6B4226" />
          </mesh>
          <mesh position={[0, 1.8, 0]} castShadow>
            <boxGeometry args={[canopy, 1.1, canopy]} />
            <meshStandardMaterial color="#2F9E6A" />
          </mesh>
          <mesh position={[0, 2.55, 0]} castShadow>
            <boxGeometry args={[canopy * 0.72, 0.8, canopy * 0.72]} />
            <meshStandardMaterial color="#52C98A" />
          </mesh>
          <mesh position={[canopy * 0.28, 1.95, canopy * 0.22]}>
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            <meshStandardMaterial color="#FF6B5B" />
          </mesh>
          <mesh position={[-canopy * 0.22, 2.35, -canopy * 0.15]}>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshStandardMaterial color="#FFD84D" />
          </mesh>
        </group>
      )
    }
    if (visual === 'planter') {
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[o.r * 0.88, o.r * 0.98, 0.55, 12]} />
            <meshStandardMaterial color="#C9B39A" />
          </mesh>
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[o.r * 0.92, o.r * 0.92, 0.08, 12]} />
            <meshStandardMaterial color="#B8A080" />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <boxGeometry args={[o.r * 0.85, 0.4, o.r * 0.85]} />
            <meshStandardMaterial color="#4A9A5A" />
          </mesh>
          <mesh position={[0, 1.02, 0]} castShadow>
            <boxGeometry args={[o.r * 0.55, 0.28, o.r * 0.55]} />
            <meshStandardMaterial color="#3D8B4F" />
          </mesh>
        </group>
      )
    }
    if (visual === 'kiosk') {
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[o.r * 1.35, 1.5, o.r * 1.35]} />
            <meshStandardMaterial color="#E07060" />
          </mesh>
          <mesh position={[0, 1.05, o.r * 0.68]} castShadow>
            <boxGeometry args={[o.r * 1.05, 0.55, 0.06]} />
            <meshStandardMaterial color="#FFE8B0" />
          </mesh>
          <mesh position={[0, 1.65, 0]} castShadow>
            <boxGeometry args={[o.r * 1.65, 0.14, o.r * 1.65]} />
            <meshStandardMaterial color="#F0C070" />
          </mesh>
        </group>
      )
    }
    if (visual === 'fountain') {
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[o.r, o.r, 0.32, 18]} />
            <meshStandardMaterial color="#A8B0BC" />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[o.r * 0.42, o.r * 0.5, 0.38, 12]} />
            <meshStandardMaterial color="#C0C8D4" />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <boxGeometry args={[0.18, 0.45, 0.18]} />
            <meshStandardMaterial color="#9AA8B8" />
          </mesh>
          <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[o.r * 0.78, 18]} />
            <meshStandardMaterial color="#7EC8E0" transparent opacity={0.7} />
          </mesh>
        </group>
      )
    }
    if (visual === 'playground') {
      const pole = Math.min(0.55, o.r * 0.4)
      const bar = Math.max(0.9, o.r * 0.95)
      return (
        <group position={[o.x, 0, o.z]}>
          {/* Sand pit */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
            <circleGeometry args={[o.r, 16]} />
            <meshStandardMaterial color="#E8C49A" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
            <ringGeometry args={[o.r * 0.82, o.r, 16]} />
            <meshStandardMaterial color="#D4A574" />
          </mesh>
          {/* Climb frame — coral + sky poles, banana bar */}
          <mesh position={[-pole, 0.55, 0.15]} castShadow>
            <boxGeometry args={[0.18, 1.1, 0.18]} />
            <meshStandardMaterial color="#FF6B5B" />
          </mesh>
          <mesh position={[pole, 0.75, -0.15]} castShadow>
            <boxGeometry args={[0.18, 1.5, 0.18]} />
            <meshStandardMaterial color="#3DB8FF" />
          </mesh>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[bar, 0.14, 0.14]} />
            <meshStandardMaterial color="#FFD84D" />
          </mesh>
          {/* Slide wedge */}
          <mesh position={[pole * 0.35, 0.45, pole * 0.55]} rotation={[0.45, 0.3, 0]} castShadow>
            <boxGeometry args={[0.35, 0.12, 0.9]} />
            <meshStandardMaterial color="#5EE0B0" />
          </mesh>
          {/* Seat / platform */}
          <mesh position={[-pole * 0.2, 0.85, -0.25]} castShadow>
            <boxGeometry args={[0.55, 0.1, 0.4]} />
            <meshStandardMaterial color="#FFD84D" />
          </mesh>
        </group>
      )
    }
    if (visual === 'hay') {
      // Compact bale stack sized for r ~0.9–1.4
      const h = Math.min(0.95, o.r * 0.85)
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[o.r * 1.55, h, o.r * 1.25]} />
            <meshStandardMaterial color="#D4B06A" />
          </mesh>
          <mesh position={[0, h + h * 0.28, 0]} castShadow>
            <boxGeometry args={[o.r * 1.25, h * 0.55, o.r * 1.0]} />
            <meshStandardMaterial color="#C4A35A" />
          </mesh>
        </group>
      )
    }
    // rock default — boulder cluster within circle footprint (r ~0.9–1.4)
    return (
      <group position={[o.x, 0, o.z]}>
        <mesh position={[0, o.r * 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[o.r * 1.35, o.r * 0.85, o.r * 1.2]} />
          <meshStandardMaterial color="#8a7a5a" />
        </mesh>
        <mesh position={[o.r * 0.28, o.r * 0.58, o.r * 0.12]} castShadow>
          <boxGeometry args={[o.r * 0.7, o.r * 0.48, o.r * 0.62]} />
          <meshStandardMaterial color="#7a6a4a" />
        </mesh>
      </group>
    )
  }

  // AABB
  const cx = (o.minX + o.maxX) * 0.5
  const cz = (o.minZ + o.maxZ) * 0.5
  const sx = o.maxX - o.minX
  const sz = o.maxZ - o.minZ
  const visual = o.visual ?? 'crate'

  if (visual === 'picnic') {
    return (
      <group position={[cx, 0, cz]}>
        {/* Checkered blanket — yaw on Z after flatten */}
        <mesh rotation={[-Math.PI / 2, 0, 0.15]} position={[0, 0.035, 0]} receiveShadow>
          <planeGeometry args={[sx, sz]} />
          <meshStandardMaterial color="#FF6B5B" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0.15]} position={[0, 0.042, 0]} receiveShadow>
          <planeGeometry args={[sx * 0.55, sz * 0.55]} />
          <meshStandardMaterial color="#FFF8EF" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0.15]} position={[sx * 0.22, 0.048, -sz * 0.18]} receiveShadow>
          <planeGeometry args={[sx * 0.28, sz * 0.28]} />
          <meshStandardMaterial color="#FFD84D" />
        </mesh>
        {/* Basket */}
        <mesh position={[sx * 0.12, 0.22, sz * 0.1]} castShadow>
          <boxGeometry args={[0.38, 0.3, 0.3]} />
          <meshStandardMaterial color="#8B5E34" />
        </mesh>
        <mesh position={[sx * 0.12, 0.4, sz * 0.1]} castShadow>
          <boxGeometry args={[0.42, 0.08, 0.34]} />
          <meshStandardMaterial color="#6B4226" />
        </mesh>
        {/* Apple */}
        <mesh position={[-sx * 0.2, 0.14, -sz * 0.12]} castShadow>
          <boxGeometry args={[0.18, 0.18, 0.18]} />
          <meshStandardMaterial color="#FF6B5B" />
        </mesh>
      </group>
    )
  }
  if (visual === 'bench') {
    const depth = Math.max(0.38, sz * 0.75)
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[sx, 0.12, depth]} />
          <meshStandardMaterial color="#8B5E34" />
        </mesh>
        <mesh position={[0, 0.55, -sz * 0.28]} castShadow>
          <boxGeometry args={[sx, 0.4, 0.1]} />
          <meshStandardMaterial color="#7A4E2A" />
        </mesh>
        <mesh position={[-sx * 0.38, 0.18, 0]} castShadow>
          <boxGeometry args={[0.1, 0.36, depth * 0.9]} />
          <meshStandardMaterial color="#5C3D1E" />
        </mesh>
        <mesh position={[sx * 0.38, 0.18, 0]} castShadow>
          <boxGeometry args={[0.1, 0.36, depth * 0.9]} />
          <meshStandardMaterial color="#5C3D1E" />
        </mesh>
      </group>
    )
  }
  if (visual === 'barrier') {
    const h = Math.min(0.7, Math.max(0.48, Math.min(sx, sz) * 0.4))
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[sx, h, sz]} />
          <meshStandardMaterial color="#FF7A2E" />
        </mesh>
        <mesh position={[0, h * 0.58, 0]}>
          <boxGeometry args={[sx * 1.02, h * 0.2, sz * 1.02]} />
          <meshStandardMaterial color="#F5F5F0" />
        </mesh>
        <mesh position={[0, h * 0.95, 0]} castShadow>
          <boxGeometry args={[sx * 0.18, 0.1, sz * 0.85]} />
          <meshStandardMaterial color="#F5F5F0" />
        </mesh>
      </group>
    )
  }
  if (visual === 'dumpster') {
    const h = Math.min(1.15, Math.max(0.85, Math.min(sx, sz) * 0.55))
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[sx, h, sz]} />
          <meshStandardMaterial color="#5A8A68" />
        </mesh>
        <mesh position={[0, h + 0.05, 0]} castShadow>
          <boxGeometry args={[sx * 1.04, 0.1, sz * 1.04]} />
          <meshStandardMaterial color="#4A7055" />
        </mesh>
        <mesh position={[sx * 0.32, h * 0.55, sz * 0.52]} castShadow>
          <boxGeometry args={[0.1, 0.28, 0.06]} />
          <meshStandardMaterial color="#3A5A45" />
        </mesh>
      </group>
    )
  }
  // crate default — squat crate for ~1.5–2.5 wide AABBs
  {
    const h = Math.min(0.9, Math.max(0.5, Math.min(sx, sz) * 0.38))
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[sx, h, sz]} />
          <meshStandardMaterial color="#C09870" />
        </mesh>
        <mesh position={[0, h * 0.5, 0]}>
          <boxGeometry args={[sx * 1.02, 0.06, sz * 1.02]} />
          <meshStandardMaterial color="#8B6914" />
        </mesh>
        <mesh position={[0, h + 0.04, 0]} castShadow>
          <boxGeometry args={[sx * 0.9, 0.1, sz * 0.9]} />
          <meshStandardMaterial color="#A87850" />
        </mesh>
      </group>
    )
  }
}
