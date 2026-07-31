'use client'

import type { ArenaDef } from '@/lib/arenas/types'
import { getArenaObstacles } from '@/lib/sim/arena-obstacles'
import { ArenaObstacles } from './ArenaObstacles'

/** Playable pad — keep in sync with sim DEFAULT_ARENA_SIZE. */
const SIZE = 40
/** Visual-only outer ground beyond the playable pad (sim stays SIZE). */
const OUTER = 200
const HALF = SIZE * 0.5

type Props = { arena: ArenaDef }

/** Toy city plaza — daytime asphalt, sidewalks, signs, crosswalk, vendor cart. */
export function CityArena({ arena }: Props) {
  const asphalt = arena.groundColor
  const accent = arena.accentColor
  const obstacles = getArenaObstacles('city')

  return (
    <group>
      {/* Outer city block / surrounding streets — sunlit concrete */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[OUTER, OUTER]} />
        <meshStandardMaterial color="#7a7a82" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
        <planeGeometry args={[OUTER * 0.68, OUTER * 0.68]} />
        <meshStandardMaterial color="#86868e" />
      </mesh>

      {/* Playable plaza asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color={asphalt} />
      </mesh>

      <PlayableEdge color="#4a4a52" accent={accent} />

      {/* Sidewalk rim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, SIZE * 0.5 - 1.2]} receiveShadow>
        <planeGeometry args={[SIZE, 2.4]} />
        <meshStandardMaterial color="#c4c4c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -SIZE * 0.5 + 1.2]} receiveShadow>
        <planeGeometry args={[SIZE, 2.4]} />
        <meshStandardMaterial color="#c4c4c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[SIZE * 0.5 - 1.2, 0.04, 0]} receiveShadow>
        <planeGeometry args={[2.4, SIZE - 4.8]} />
        <meshStandardMaterial color="#c4c4c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-SIZE * 0.5 + 1.2, 0.04, 0]} receiveShadow>
        <planeGeometry args={[2.4, SIZE - 4.8]} />
        <meshStandardMaterial color="#c4c4c8" />
      </mesh>
      {/* Curb lips */}
      <mesh position={[0, 0.08, SIZE * 0.5 - 2.45]} castShadow>
        <boxGeometry args={[SIZE - 4.8, 0.12, 0.2]} />
        <meshStandardMaterial color="#9a9aa2" />
      </mesh>
      <mesh position={[0, 0.08, -SIZE * 0.5 + 2.45]} castShadow>
        <boxGeometry args={[SIZE - 4.8, 0.12, 0.2]} />
        <meshStandardMaterial color="#9a9aa2" />
      </mesh>
      <mesh position={[SIZE * 0.5 - 2.45, 0.08, 0]} castShadow>
        <boxGeometry args={[0.2, 0.12, SIZE - 5.2]} />
        <meshStandardMaterial color="#9a9aa2" />
      </mesh>
      <mesh position={[-SIZE * 0.5 + 2.45, 0.08, 0]} castShadow>
        <boxGeometry args={[0.2, 0.12, SIZE - 5.2]} />
        <meshStandardMaterial color="#9a9aa2" />
      </mesh>

      {/* Lane stripe */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[0.35, SIZE * 0.6]} />
        <meshStandardMaterial color="#e8e8e0" />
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
          <meshStandardMaterial color="#F5F5F0" />
        </mesh>
      ))}

      {/* Manhole */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.035, -5]} receiveShadow>
        <circleGeometry args={[0.55, 12]} />
        <meshStandardMaterial color="#5A5A62" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.038, -5]} receiveShadow>
        <ringGeometry args={[0.4, 0.55, 12]} />
        <meshStandardMaterial color="#6A6A72" />
      </mesh>

      {/* Daytime buildings with glass windows */}
      <Building pos={[-18, 0, -8]} size={[4, 10, 12]} color="#9aa3b0" sign="#FF8C42" />
      <Building pos={[18, 0, 6]} size={[4, 14, 14]} color="#8a93a0" sign="#E85D4C" />
      <Building pos={[-6, 0, -18]} size={[14, 8, 3.5]} color="#a8b0bc" sign={accent} />
      <Building pos={[10, 0, 18]} size={[12, 11, 3.5]} color="#929aa8" sign="#FFB347" />

      {/* Billboard — printed, not neon */}
      <group position={[16, 0, -14]}>
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[0.25, 5, 0.25]} />
          <meshStandardMaterial color="#6B6B72" />
        </mesh>
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[4.5, 2.2, 0.2]} />
          <meshStandardMaterial color="#E8E8EC" />
        </mesh>
        <mesh position={[0, 5.2, 0.12]}>
          <boxGeometry args={[4.0, 1.7, 0.08]} />
          <meshStandardMaterial color="#FF6B5B" />
        </mesh>
        <mesh position={[0, 5.5, 0.18]}>
          <boxGeometry args={[2.5, 0.35, 0.06]} />
          <meshStandardMaterial color="#FFE8B0" />
        </mesh>
      </group>

      {/* Cones tucked to sidewalks — keep center fight lane clear */}
      <Cone pos={[-14, 0, 8]} />
      <Cone pos={[-13.2, 0, 9.1]} />
      <Cone pos={[14, 0, 12]} />
      <Cone pos={[13.4, 0, -13]} />

      <VendorCart pos={[-12, 0, 12]} rot={0.4} />

      {/* Freestanding shop sign — printed panel, daytime */}
      <group position={[7, 0, -15]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[0.15, 2.4, 0.15]} />
          <meshStandardMaterial color="#7A7A82" />
        </mesh>
        <mesh position={[0, 2.6, 0]} castShadow>
          <boxGeometry args={[1.6, 0.7, 0.15]} />
          <meshStandardMaterial color="#E85D4C" />
        </mesh>
        <mesh position={[0, 2.6, 0.1]}>
          <boxGeometry args={[1.2, 0.35, 0.06]} />
          <meshStandardMaterial color="#FFE8B0" />
        </mesh>
      </group>

      <Lamp pos={[-8, 0, -8]} />
      <Lamp pos={[8, 0, 8]} />
      <Lamp pos={[-8, 0, 10]} />
      <Lamp pos={[10, 0, -10]} />

      <TrashCan pos={[-14, 0, 14]} />
      <TrashCan pos={[14, 0, -14]} />
      <TrashCan pos={[6, 0, 14]} />

      <Car pos={[-4, 0, 14]} rot={0.2} color="#2a9d8f" />
      <Car pos={[12, 0, -4]} rot={-1.1} color={accent} />

      {/* Sim-synced plaza blockers */}
      <ArenaObstacles obstacles={obstacles} />

      {/* ── Exterior skyline beyond playable pad ── */}
      {SKYLINE.map((b, i) => (
        <Building
          key={`sky-${i}`}
          pos={b.pos}
          size={b.size}
          color={b.color}
          sign={b.sign}
        />
      ))}

      {/* Outer street lane marks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -32]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#d0d0c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 32]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#d0d0c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[-32, -0.005, 0]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#d0d0c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[32, -0.005, 0]} receiveShadow>
        <planeGeometry args={[0.3, 18]} />
        <meshStandardMaterial color="#d0d0c8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -55]} receiveShadow>
        <planeGeometry args={[0.3, 24]} />
        <meshStandardMaterial color="#c8c8c0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 55]} receiveShadow>
        <planeGeometry args={[0.3, 24]} />
        <meshStandardMaterial color="#c8c8c0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[-55, -0.005, 0]} receiveShadow>
        <planeGeometry args={[0.3, 24]} />
        <meshStandardMaterial color="#c8c8c0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[55, -0.005, 0]} receiveShadow>
        <planeGeometry args={[0.3, 24]} />
        <meshStandardMaterial color="#c8c8c0" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, -28]} receiveShadow>
        <planeGeometry args={[OUTER * 0.45, 2]} />
        <meshStandardMaterial color="#b8b8c0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 28]} receiveShadow>
        <planeGeometry args={[OUTER * 0.45, 2]} />
        <meshStandardMaterial color="#b8b8c0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, -58]} receiveShadow>
        <planeGeometry args={[OUTER * 0.55, 2.4]} />
        <meshStandardMaterial color="#b0b0b8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 58]} receiveShadow>
        <planeGeometry args={[OUTER * 0.55, 2.4]} />
        <meshStandardMaterial color="#b0b0b8" />
      </mesh>

      <Lamp pos={[-28, 0, -22]} />
      <Lamp pos={[28, 0, -24]} />
      <Lamp pos={[-26, 0, 24]} />
      <Lamp pos={[30, 0, 20]} />
      <Lamp pos={[-48, 0, -40]} />
      <Lamp pos={[50, 0, -38]} />
      <Lamp pos={[-46, 0, 42]} />
      <Lamp pos={[52, 0, 40]} />
      <Car pos={[-28, 0, 6]} rot={1.55} color="#E85D4C" />
      <Car pos={[30, 0, -8]} rot={-0.3} color="#457B9D" />
      <Car pos={[8, 0, 30]} rot={0.1} color="#FFB347" />
      <Car pos={[-50, 0, 18]} rot={1.4} color="#2a9d8f" />
      <Car pos={[48, 0, -22]} rot={-0.5} color="#E85D4C" />
      <Cone pos={[-24, 0, -16]} />
      <Cone pos={[24, 0, 18]} />
      <Cone pos={[-42, 0, 30]} />
      <Cone pos={[44, 0, -32]} />

      {/* Far block mass for horizon fill — expanded outer ring */}
      <mesh position={[0, 8, -48]}>
        <boxGeometry args={[60, 16, 8]} />
        <meshStandardMaterial color="#9aa3b0" />
      </mesh>
      <mesh position={[-48, 10, 0]}>
        <boxGeometry args={[8, 20, 50]} />
        <meshStandardMaterial color="#8e97a4" />
      </mesh>
      <mesh position={[48, 9, 4]}>
        <boxGeometry args={[8, 18, 48]} />
        <meshStandardMaterial color="#a0a8b4" />
      </mesh>
      <mesh position={[4, 7, 48]}>
        <boxGeometry args={[52, 14, 8]} />
        <meshStandardMaterial color="#949ca8" />
      </mesh>
      <mesh position={[0, 12, -78]}>
        <boxGeometry args={[110, 24, 14]} />
        <meshStandardMaterial color="#8a93a0" />
      </mesh>
      <mesh position={[-78, 14, 0]}>
        <boxGeometry args={[14, 28, 100]} />
        <meshStandardMaterial color="#7e8794" />
      </mesh>
      <mesh position={[80, 13, 4]}>
        <boxGeometry args={[14, 26, 105]} />
        <meshStandardMaterial color="#929aa8" />
      </mesh>
      <mesh position={[4, 11, 78]}>
        <boxGeometry args={[100, 22, 14]} />
        <meshStandardMaterial color="#9aa3b0" />
      </mesh>
      <mesh position={[-62, 10, -62]}>
        <boxGeometry args={[28, 20, 24]} />
        <meshStandardMaterial color="#8e97a4" />
      </mesh>
      <mesh position={[64, 11, 58]}>
        <boxGeometry args={[26, 22, 22]} />
        <meshStandardMaterial color="#a0a8b4" />
      </mesh>
    </group>
  )
}

const CROSSWALK = [-3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6]

const SKYLINE: {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  sign: string
}[] = [
  { pos: [-30, 0, -24], size: [6, 16, 8], color: '#9aa3b0', sign: '#FF8C42' },
  { pos: [-34, 0, -8], size: [5, 12, 10], color: '#8a93a0', sign: '#E85D4C' },
  { pos: [-32, 0, 12], size: [5.5, 18, 7], color: '#a8b0bc', sign: '#FFB347' },
  { pos: [-28, 0, 28], size: [7, 11, 6], color: '#929aa8', sign: '#FF4D6D' },
  { pos: [-10, 0, 32], size: [10, 14, 5], color: '#9aa3b0', sign: '#FF8C42' },
  { pos: [10, 0, 34], size: [8, 17, 5], color: '#8a93a0', sign: '#E85D4C' },
  { pos: [28, 0, 28], size: [6, 13, 7], color: '#a8b0bc', sign: '#FFB347' },
  { pos: [34, 0, 10], size: [5, 20, 9], color: '#7e8794', sign: '#FF4D6D' },
  { pos: [32, 0, -10], size: [5.5, 15, 8], color: '#929aa8', sign: '#FF8C42' },
  { pos: [28, 0, -28], size: [7, 12, 6], color: '#9aa3b0', sign: '#E85D4C' },
  { pos: [8, 0, -34], size: [12, 16, 5], color: '#8a93a0', sign: '#FFB347' },
  { pos: [-12, 0, -32], size: [9, 13, 5], color: '#a8b0bc', sign: '#FF4D6D' },
  // Far skyline ring
  { pos: [-50, 0, -40], size: [8, 22, 10], color: '#8a93a0', sign: '#FF8C42' },
  { pos: [-55, 0, -5], size: [7, 18, 12], color: '#9aa3b0', sign: '#E85D4C' },
  { pos: [-52, 0, 30], size: [8, 24, 9], color: '#7e8794', sign: '#FFB347' },
  { pos: [-25, 0, 52], size: [12, 16, 7], color: '#a8b0bc', sign: '#FF4D6D' },
  { pos: [15, 0, 55], size: [10, 20, 7], color: '#929aa8', sign: '#FF8C42' },
  { pos: [48, 0, 42], size: [8, 19, 10], color: '#8a93a0', sign: '#E85D4C' },
  { pos: [55, 0, 8], size: [7, 26, 11], color: '#7e8794', sign: '#FFB347' },
  { pos: [52, 0, -28], size: [8, 17, 9], color: '#9aa3b0', sign: '#FF4D6D' },
  { pos: [20, 0, -55], size: [14, 21, 7], color: '#a8b0bc', sign: '#FF8C42' },
  { pos: [-18, 0, -54], size: [11, 15, 7], color: '#929aa8', sign: '#E85D4C' },
  { pos: [-60, 0, 15], size: [6, 23, 10], color: '#8a93a0', sign: '#FFB347' },
  { pos: [60, 0, -15], size: [6, 25, 10], color: '#7e8794', sign: '#FF4D6D' },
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
          <meshStandardMaterial color={accent} />
        </mesh>
      ))}
    </group>
  )
}

function Building({
  pos,
  size,
  color,
  sign,
}: {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  sign: string
}) {
  const [sx, sy, sz] = size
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
            color={i % 2 === 0 ? '#A8D4F0' : '#8EC4E8'}
            metalness={0.35}
            roughness={0.25}
          />
        </mesh>
      ))}
      {/* Painted shop sign — no glow */}
      <mesh position={[0, sy * 0.65, faceZ + 0.02]} castShadow>
        <boxGeometry args={[sx * 0.55, 0.45, 0.12]} />
        <meshStandardMaterial color={sign} />
      </mesh>
      <mesh position={[0, sy * 0.2, faceZ + 0.02]}>
        <boxGeometry args={[sx * 0.35, 0.2, 0.08]} />
        <meshStandardMaterial color="#FFE8B0" />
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
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[1.9, 0.12, 1.2]} />
        <meshStandardMaterial color="#FFB347" />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <boxGeometry args={[1.5, 0.35, 0.08]} />
        <meshStandardMaterial color="#FFE8B0" />
      </mesh>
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
    </group>
  )
}

function Lamp({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[0.12, 3, 0.12]} />
        <meshStandardMaterial color="#7A7A82" />
      </mesh>
      <mesh position={[0, 3.15, 0]} castShadow>
        <boxGeometry args={[0.45, 0.25, 0.45]} />
        <meshStandardMaterial color="#F2EDE0" />
      </mesh>
      {/* Daytime fixture only — no point light / neon */}
      <mesh position={[0, 3.0, 0]}>
        <boxGeometry args={[0.32, 0.12, 0.32]} />
        <meshStandardMaterial color="#D8D0C0" />
      </mesh>
    </group>
  )
}

function TrashCan({ pos }: { pos: [number, number, number] }) {
  return (
    <mesh position={[pos[0], 0.4, pos[2]]} castShadow>
      <boxGeometry args={[0.45, 0.8, 0.45]} />
      <meshStandardMaterial color="#5a5a5a" />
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
        <meshStandardMaterial color="#A8D4F0" metalness={0.3} roughness={0.3} />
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
