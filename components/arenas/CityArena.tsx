'use client'

import type { ArenaDef } from '@/lib/arenas/types'

/** Playable pad — keep in sync with sim DEFAULT_ARENA_SIZE. */
const SIZE = 40
/** Visual-only outer ground beyond the playable pad. */
const OUTER = 110
const HALF = SIZE * 0.5

type Props = { arena: ArenaDef }

/** Toy city plaza — asphalt, sidewalks, neon, crosswalk, vendor cart. */
export function CityArena({ arena }: Props) {
  const asphalt = arena.groundColor
  const neon = arena.accentColor

  return (
    <group>
      {/* Outer city block / surrounding streets */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[OUTER, OUTER]} />
        <meshStandardMaterial color="#2a2a30" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
        <planeGeometry args={[OUTER * 0.68, OUTER * 0.68]} />
        <meshStandardMaterial color="#32323a" />
      </mesh>

      {/* Playable plaza asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color={asphalt} />
      </mesh>

      <PlayableEdge color="#1e1e24" accent={neon} />

      {/* Sidewalk rim — raised curb edge via slightly thicker strips */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, SIZE * 0.5 - 1.2]} receiveShadow>
        <planeGeometry args={[SIZE, 2.4]} />
        <meshStandardMaterial color="#6a6a72" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -SIZE * 0.5 + 1.2]} receiveShadow>
        <planeGeometry args={[SIZE, 2.4]} />
        <meshStandardMaterial color="#6a6a72" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[SIZE * 0.5 - 1.2, 0.04, 0]} receiveShadow>
        <planeGeometry args={[2.4, SIZE - 4.8]} />
        <meshStandardMaterial color="#6a6a72" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-SIZE * 0.5 + 1.2, 0.04, 0]} receiveShadow>
        <planeGeometry args={[2.4, SIZE - 4.8]} />
        <meshStandardMaterial color="#6a6a72" />
      </mesh>
      {/* Curb lips */}
      <mesh position={[0, 0.08, SIZE * 0.5 - 2.45]} castShadow>
        <boxGeometry args={[SIZE - 4.8, 0.12, 0.2]} />
        <meshStandardMaterial color="#55555c" />
      </mesh>
      <mesh position={[0, 0.08, -SIZE * 0.5 + 2.45]} castShadow>
        <boxGeometry args={[SIZE - 4.8, 0.12, 0.2]} />
        <meshStandardMaterial color="#55555c" />
      </mesh>
      <mesh position={[SIZE * 0.5 - 2.45, 0.08, 0]} castShadow>
        <boxGeometry args={[0.2, 0.12, SIZE - 5.2]} />
        <meshStandardMaterial color="#55555c" />
      </mesh>
      <mesh position={[-SIZE * 0.5 + 2.45, 0.08, 0]} castShadow>
        <boxGeometry args={[0.2, 0.12, SIZE - 5.2]} />
        <meshStandardMaterial color="#55555c" />
      </mesh>

      {/* Lane stripe */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[0.35, SIZE * 0.6]} />
        <meshStandardMaterial color="#c9c9c0" />
      </mesh>

      {/* Crosswalk stripes */}
      {CROSSWALK.map((z, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.032, z]}
          receiveShadow
        >
          <planeGeometry args={[5.5, 0.55]} />
          <meshStandardMaterial color="#E8E8E0" />
        </mesh>
      ))}

      {/* Manhole */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.035, -5]} receiveShadow>
        <circleGeometry args={[0.55, 12]} />
        <meshStandardMaterial color="#2A2A30" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.038, -5]} receiveShadow>
        <ringGeometry args={[0.4, 0.55, 12]} />
        <meshStandardMaterial color="#3A3A42" />
      </mesh>

      {/* Buildings with window grids (playable plaza) */}
      <Building pos={[-18, 0, -8]} size={[4, 10, 12]} color="#4a4e58" neon={neon} neonLabel="#FF8C42" />
      <Building pos={[18, 0, 6]} size={[4, 14, 14]} color="#3d4149" neon="#FF6B6B" neonLabel="#FF6B6B" />
      <Building pos={[-6, 0, -18]} size={[14, 8, 3.5]} color="#52565f" neon={neon} neonLabel={neon} />
      <Building pos={[10, 0, 18]} size={[12, 11, 3.5]} color="#454950" neon="#FFB347" neonLabel="#FFB347" />

      {/* Billboard */}
      <group position={[16, 0, -14]}>
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[0.25, 5, 0.25]} />
          <meshStandardMaterial color="#2B2B30" />
        </mesh>
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[4.5, 2.2, 0.2]} />
          <meshStandardMaterial color="#1A1A20" />
        </mesh>
        <mesh position={[0, 5.2, 0.12]}>
          <boxGeometry args={[4.0, 1.7, 0.08]} />
          <meshStandardMaterial color="#FF4D6D" emissive="#FF4D6D" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, 5.5, 0.18]}>
          <boxGeometry args={[2.5, 0.35, 0.06]} />
          <meshStandardMaterial color="#FFE8B0" emissive="#FFE8B0" emissiveIntensity={0.3} />
        </mesh>
      </group>

      {/* Traffic cones */}
      <Cone pos={[-2, 0, 6]} />
      <Cone pos={[2.2, 0, 6.3]} />
      <Cone pos={[-1.5, 0, 7.2]} />
      <Cone pos={[14, 0, 12]} />

      {/* Street vendor cart */}
      <VendorCart pos={[-12, 0, 12]} rot={0.4} />

      {/* Extra neon sign freestanding */}
      <group position={[7, 0, -15]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[0.15, 2.4, 0.15]} />
          <meshStandardMaterial color="#2B2B30" />
        </mesh>
        <mesh position={[0, 2.6, 0]} castShadow>
          <boxGeometry args={[1.6, 0.7, 0.15]} />
          <meshStandardMaterial color="#FF6B6B" emissive="#FF6B6B" emissiveIntensity={0.7} />
        </mesh>
        <pointLight position={[0, 2.6, 0.5]} intensity={0.4} distance={8} color="#FF6B6B" />
      </group>

      <Lamp pos={[-8, 0, -8]} />
      <Lamp pos={[8, 0, 8]} />
      <Lamp pos={[-8, 0, 10]} />
      <Lamp pos={[10, 0, -10]} />

      <TrashCan pos={[-14, 0, 14]} />
      <TrashCan pos={[14, 0, -14]} />
      <TrashCan pos={[6, 0, 14]} />

      <Car pos={[-4, 0, 14]} rot={0.2} color="#2a9d8f" />
      <Car pos={[12, 0, -4]} rot={-1.1} color={neon} />

      {/* ── Exterior skyline beyond playable pad ── */}
      {SKYLINE.map((b, i) => (
        <Building
          key={`sky-${i}`}
          pos={b.pos}
          size={b.size}
          color={b.color}
          neon={b.neon}
          neonLabel={b.neonLabel}
        />
      ))}

      {/* Outer street lane marks extending past plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -32]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#8a8a80" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 32]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#8a8a80" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[-32, -0.005, 0]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#8a8a80" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[32, -0.005, 0]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#8a8a80" />
      </mesh>

      {/* Distant sidewalk strips */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, -28]} receiveShadow>
        <planeGeometry args={[OUTER * 0.55, 2]} />
        <meshStandardMaterial color="#55555e" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 28]} receiveShadow>
        <planeGeometry args={[OUTER * 0.55, 2]} />
        <meshStandardMaterial color="#55555e" />
      </mesh>

      {/* Outer lamps & parked cars for street life */}
      <Lamp pos={[-28, 0, -22]} />
      <Lamp pos={[28, 0, -24]} />
      <Lamp pos={[-26, 0, 24]} />
      <Lamp pos={[30, 0, 20]} />
      <Car pos={[-28, 0, 6]} rot={1.55} color="#E85D4C" />
      <Car pos={[30, 0, -8]} rot={-0.3} color="#457B9D" />
      <Car pos={[8, 0, 30]} rot={0.1} color="#FFB347" />
      <Cone pos={[-24, 0, -16]} />
      <Cone pos={[24, 0, 18]} />

      {/* Far block mass for horizon fill */}
      <mesh position={[0, 8, -48]}>
        <boxGeometry args={[60, 16, 8]} />
        <meshStandardMaterial color="#2e323a" />
      </mesh>
      <mesh position={[-48, 10, 0]}>
        <boxGeometry args={[8, 20, 50]} />
        <meshStandardMaterial color="#32363e" />
      </mesh>
      <mesh position={[48, 9, 4]}>
        <boxGeometry args={[8, 18, 48]} />
        <meshStandardMaterial color="#2a2e36" />
      </mesh>
      <mesh position={[4, 7, 48]}>
        <boxGeometry args={[52, 14, 8]} />
        <meshStandardMaterial color="#30343c" />
      </mesh>
    </group>
  )
}

const CROSSWALK = [-3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6]

const SKYLINE: {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  neon: string
  neonLabel: string
}[] = [
  { pos: [-30, 0, -24], size: [6, 16, 8], color: '#3a3e48', neon: '#FF8C42', neonLabel: '#FF8C42' },
  { pos: [-34, 0, -8], size: [5, 12, 10], color: '#454950', neon: '#FF6B6B', neonLabel: '#FF6B6B' },
  { pos: [-32, 0, 12], size: [5.5, 18, 7], color: '#3d4149', neon: '#FFB347', neonLabel: '#FFB347' },
  { pos: [-28, 0, 28], size: [7, 11, 6], color: '#4a4e58', neon: '#FF4D6D', neonLabel: '#FF4D6D' },
  { pos: [-10, 0, 32], size: [10, 14, 5], color: '#52565f', neon: '#FF8C42', neonLabel: '#FF8C42' },
  { pos: [10, 0, 34], size: [8, 17, 5], color: '#3a3e48', neon: '#FF6B6B', neonLabel: '#FF6B6B' },
  { pos: [28, 0, 28], size: [6, 13, 7], color: '#454950', neon: '#FFB347', neonLabel: '#FFB347' },
  { pos: [34, 0, 10], size: [5, 20, 9], color: '#2e323a', neon: '#FF4D6D', neonLabel: '#FF4D6D' },
  { pos: [32, 0, -10], size: [5.5, 15, 8], color: '#3d4149', neon: '#FF8C42', neonLabel: '#FF8C42' },
  { pos: [28, 0, -28], size: [7, 12, 6], color: '#4a4e58', neon: '#FF6B6B', neonLabel: '#FF6B6B' },
  { pos: [8, 0, -34], size: [12, 16, 5], color: '#32363e', neon: '#FFB347', neonLabel: '#FFB347' },
  { pos: [-12, 0, -32], size: [9, 13, 5], color: '#3a3e48', neon: '#FF4D6D', neonLabel: '#FF4D6D' },
]

function PlayableEdge({ color, accent }: { color: string; accent: string }) {
  const t = 0.3
  const y = 0.055
  return (
    <group>
      <mesh position={[0, y, HALF]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE + t, t]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, y, -HALF]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE + t, t]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[HALF, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[t, SIZE]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[-HALF, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[t, SIZE]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Neon corner studs */}
      {(
        [
          [HALF, -HALF],
          [HALF, HALF],
          [-HALF, -HALF],
          [-HALF, HALF],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.2, z]}>
          <boxGeometry args={[0.25, 0.4, 0.25]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} />
        </mesh>
      ))}
    </group>
  )
}

function Building({
  pos,
  size,
  color,
  neon,
  neonLabel,
}: {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  neon: string
  neonLabel: string
}) {
  const [sx, sy, sz] = size
  // Window grid on the larger face — keep sparse (few boxes)
  const faceZ = sz * 0.51
  const cols = Math.min(4, Math.max(2, Math.floor(sx / 2.2)))
  const rows = Math.min(5, Math.max(2, Math.floor(sy / 2.2)))
  const windows: [number, number][] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * sx * 0.75
      const wy = 1.2 + ((r + 0.5) / rows) * (sy - 2.2)
      windows.push([wx, wy])
    }
  }

  return (
    <group position={pos}>
      <mesh position={[0, sy * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} />
      </mesh>
      {windows.map(([wx, wy], i) => (
        <mesh key={i} position={[wx, wy, faceZ]}>
          <boxGeometry args={[0.55, 0.7, 0.08]} />
          <meshStandardMaterial
            color="#1a1e28"
            emissive={i % 3 === 0 ? '#FFB070' : '#0a0c12'}
            emissiveIntensity={i % 3 === 0 ? 0.35 : 0}
          />
        </mesh>
      ))}
      {/* Neon sign strip */}
      <mesh position={[0, sy * 0.65, faceZ + 0.02]} castShadow>
        <boxGeometry args={[sx * 0.55, 0.45, 0.12]} />
        <meshStandardMaterial color={neonLabel} emissive={neonLabel} emissiveIntensity={0.65} />
      </mesh>
      {/* Secondary accent strip */}
      <mesh position={[0, sy * 0.2, faceZ + 0.02]}>
        <boxGeometry args={[sx * 0.35, 0.2, 0.08]} />
        <meshStandardMaterial color={neon} emissive={neon} emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

function Cone({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.35, 0.7, 0.35]} />
        <meshStandardMaterial color="#FF6B1A" />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.38, 0.12, 0.38]} />
        <meshStandardMaterial color="#F5F5F0" />
      </mesh>
      <mesh position={[0, 0.05, 0]} castShadow>
        <boxGeometry args={[0.45, 0.1, 0.45]} />
        <meshStandardMaterial color="#FF6B1A" />
      </mesh>
    </group>
  )
}

function VendorCart({ pos, rot }: { pos: [number, number, number]; rot: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[1.6, 0.9, 0.9]} />
        <meshStandardMaterial color="#E85D4C" />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[1.7, 0.15, 1.0]} />
        <meshStandardMaterial color="#C44A3C" />
      </mesh>
      {/* Awning */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[1.9, 0.12, 1.2]} />
        <meshStandardMaterial color="#FFB347" emissive="#FFB347" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <boxGeometry args={[1.5, 0.35, 0.08]} />
        <meshStandardMaterial color="#FFE8B0" emissive="#FFE8B0" emissiveIntensity={0.2} />
      </mesh>
      {/* Wheels */}
      <mesh position={[-0.55, 0.2, 0.5]} castShadow>
        <boxGeometry args={[0.25, 0.4, 0.15]} />
        <meshStandardMaterial color="#1a1a1e" />
      </mesh>
      <mesh position={[0.55, 0.2, 0.5]} castShadow>
        <boxGeometry args={[0.25, 0.4, 0.15]} />
        <meshStandardMaterial color="#1a1a1e" />
      </mesh>
      <mesh position={[-0.55, 0.2, -0.5]} castShadow>
        <boxGeometry args={[0.25, 0.4, 0.15]} />
        <meshStandardMaterial color="#1a1a1e" />
      </mesh>
      <mesh position={[0.55, 0.2, -0.5]} castShadow>
        <boxGeometry args={[0.25, 0.4, 0.15]} />
        <meshStandardMaterial color="#1a1a1e" />
      </mesh>
      <pointLight position={[0, 1.6, 0.6]} intensity={0.35} distance={6} color="#FFB347" />
    </group>
  )
}

function Lamp({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[0.12, 3, 0.12]} />
        <meshStandardMaterial color="#2b2b30" />
      </mesh>
      <mesh position={[0, 3.15, 0]} castShadow>
        <boxGeometry args={[0.45, 0.25, 0.45]} />
        <meshStandardMaterial color="#f4e8c1" emissive="#f4e8c1" emissiveIntensity={0.5} />
      </mesh>
      <pointLight position={[0, 3, 0]} intensity={0.55} distance={10} color="#ffe8b0" />
    </group>
  )
}

function TrashCan({ pos }: { pos: [number, number, number] }) {
  return (
    <mesh position={[pos[0], 0.4, pos[2]]} castShadow>
      <boxGeometry args={[0.45, 0.8, 0.45]} />
      <meshStandardMaterial color="#3a3a3a" />
    </mesh>
  )
}

function Car({
  pos,
  rot,
  color,
}: {
  pos: [number, number, number]
  rot: number
  color: string
}) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[1.8, 0.45, 0.9]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[1.1, 0.35, 0.85]} />
        <meshStandardMaterial color="#1a1a1e" />
      </mesh>
      <mesh position={[-0.55, 0.15, 0.5]} castShadow>
        <boxGeometry args={[0.28, 0.28, 0.18]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0.55, 0.15, 0.5]} castShadow>
        <boxGeometry args={[0.28, 0.28, 0.18]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[-0.55, 0.15, -0.5]} castShadow>
        <boxGeometry args={[0.28, 0.28, 0.18]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0.55, 0.15, -0.5]} castShadow>
        <boxGeometry args={[0.28, 0.28, 0.18]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    </group>
  )
}
