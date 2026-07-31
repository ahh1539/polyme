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

/** Open grassland — rocks, dirt path, hills, fence, scarecrow, soft clouds. */
export function PlainsArena({ arena }: Props) {
  const g = arena.groundColor
  const accent = arena.accentColor
  const obstacles = getArenaObstacles('plains')

  return (
    <group>
      {/* Outer meadow ring — fills skybox when looking past playable pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[OUTER, OUTER]} />
        <meshStandardMaterial color="#3a6a35" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
        <planeGeometry args={[OUTER * 0.72, OUTER * 0.72]} />
        <meshStandardMaterial color="#457a3e" />
      </mesh>

      {/* Playable grass pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color={g} />
      </mesh>

      {/* Subtle playable-bounds ring */}
      <PlayableEdge color="#2f5530" accent="#C4A35A" />

      {/* Varied grass patches / color noise */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, 0.01, -8]} receiveShadow>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color="#3d7a38" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10, 0.01, 5]} receiveShadow>
        <planeGeometry args={[7, 9]} />
        <meshStandardMaterial color="#5a9a4a" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.012, 10]} receiveShadow>
        <planeGeometry args={[5, 7]} />
        <meshStandardMaterial color="#458a3a" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4, 0.012, -14]} receiveShadow>
        <planeGeometry args={[6, 4]} />
        <meshStandardMaterial color="#6aad52" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0.013, 14]} receiveShadow>
        <planeGeometry args={[4, 5]} />
        <meshStandardMaterial color="#3a7032" />
      </mesh>

      {/* Scattered darker grass tufts */}
      {TUFTS.map((t, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[t[0], 0.02, t[1]]}
          receiveShadow
        >
          <planeGeometry args={[t[2], t[3]]} />
          <meshStandardMaterial color={t[4]} />
        </mesh>
      ))}

      {/* Dirt path — yaw via Z after laying flat (Y euler tips the plane) */}
      <mesh rotation={[-Math.PI / 2, 0, 0.35]} position={[-2, 0.015, 1]} receiveShadow>
        <planeGeometry args={[3.2, SIZE * 0.9]} />
        <meshStandardMaterial color="#8B6F47" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0.35]} position={[-1.2, 0.018, 2]} receiveShadow>
        <planeGeometry args={[1.4, SIZE * 0.75]} />
        <meshStandardMaterial color="#A08050" />
      </mesh>

      {/* Edge scatter only — solids rendered by ArenaObstacles (avoid stacking on blockers) */}
      <Rock pos={[-13, 0, -11]} scale={[0.85, 0.5, 0.75]} color={accent} />
      <Rock pos={[14, 0, 12]} scale={[0.7, 0.4, 0.65]} color="#8a7a5a" />
      <Rock pos={[11, 0, -14]} scale={[0.65, 0.38, 0.7]} color={accent} />
      <Rock pos={[-12, 0, 13]} scale={[0.75, 0.42, 0.6]} color="#7a6a4a" />
      <Rock pos={[-15, 0, 1]} scale={[0.55, 0.32, 0.5]} color="#6e5e42" />
      <Rock pos={[15, 0, -2]} scale={[0.5, 0.28, 0.55]} color="#7a6f55" />
      <Rock pos={[1, 0, 15]} scale={[0.6, 0.35, 0.5]} color="#95856a" />
      <Rock pos={[-1, 0, -15]} scale={[0.55, 0.3, 0.48]} color="#857555" />

      <ArenaObstacles obstacles={obstacles} />

      {/* Fence posts along one edge */}
      {FENCE_POSTS.map((x, i) => (
        <group key={i} position={[x, 0, -18.5]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.18, 1.1, 0.18]} />
            <meshStandardMaterial color="#6B4E2E" />
          </mesh>
          {i < FENCE_POSTS.length - 1 && (
            <mesh position={[(FENCE_POSTS[i + 1]! - x) / 2, 0.7, 0]} castShadow>
              <boxGeometry args={[Math.abs(FENCE_POSTS[i + 1]! - x) - 0.1, 0.12, 0.1]} />
              <meshStandardMaterial color="#5A4024" />
            </mesh>
          )}
        </group>
      ))}

      {/* Scarecrow blob */}
      <group position={[11, 0, -11]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <boxGeometry args={[0.2, 1.4, 0.2]} />
          <meshStandardMaterial color="#6B4E2E" />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow>
          <boxGeometry args={[1.4, 0.2, 0.2]} />
          <meshStandardMaterial color="#6B4E2E" />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow>
          <boxGeometry args={[0.55, 0.55, 0.55]} />
          <meshStandardMaterial color="#C4A35A" />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[0.7, 0.5, 0.35]} />
          <meshStandardMaterial color="#8B3A2A" />
        </mesh>
      </group>

      {/* Near hills just outside playable pad */}
      <mesh position={[-26, 2.5, -22]} castShadow>
        <boxGeometry args={[16, 5, 10]} />
        <meshStandardMaterial color="#6a8f5a" />
      </mesh>
      <mesh position={[28, 3.2, -24]} castShadow>
        <boxGeometry args={[18, 6.5, 12]} />
        <meshStandardMaterial color="#5a7f4a" />
      </mesh>
      <mesh position={[0, 2.2, -30]} castShadow>
        <boxGeometry args={[28, 4.5, 8]} />
        <meshStandardMaterial color="#4f7540" />
      </mesh>
      <mesh position={[-28, 1.8, 26]} castShadow>
        <boxGeometry args={[14, 3.5, 10]} />
        <meshStandardMaterial color="#628a52" />
      </mesh>
      <mesh position={[30, 2.4, 22]} castShadow>
        <boxGeometry args={[12, 4.5, 12]} />
        <meshStandardMaterial color="#557848" />
      </mesh>
      <mesh position={[-10, 1.6, 32]} castShadow>
        <boxGeometry args={[16, 3.2, 7]} />
        <meshStandardMaterial color="#5d8250" />
      </mesh>

      {/* Mid / far ridge silhouettes — fill expanded outer ground */}
      <mesh position={[-42, 4, -38]}>
        <boxGeometry args={[24, 8, 14]} />
        <meshStandardMaterial color="#4a6e42" />
      </mesh>
      <mesh position={[44, 5, -36]}>
        <boxGeometry args={[22, 10, 16]} />
        <meshStandardMaterial color="#3f6340" />
      </mesh>
      <mesh position={[8, 3.5, -48]}>
        <boxGeometry args={[36, 7, 10]} />
        <meshStandardMaterial color="#456848" />
      </mesh>
      <mesh position={[-38, 3, 40]}>
        <boxGeometry args={[18, 6, 12]} />
        <meshStandardMaterial color="#507550" />
      </mesh>
      <mesh position={[40, 3.8, 42]}>
        <boxGeometry args={[20, 7.5, 14]} />
        <meshStandardMaterial color="#486e45" />
      </mesh>
      <mesh position={[0, 6, -72]}>
        <boxGeometry args={[90, 12, 18]} />
        <meshStandardMaterial color="#3d5f3a" />
      </mesh>
      <mesh position={[-70, 5, 10]}>
        <boxGeometry args={[22, 10, 70]} />
        <meshStandardMaterial color="#456848" />
      </mesh>
      <mesh position={[72, 5.5, -8]}>
        <boxGeometry args={[20, 11, 75]} />
        <meshStandardMaterial color="#3f6340" />
      </mesh>
      <mesh position={[12, 4.5, 70]}>
        <boxGeometry args={[80, 9, 16]} />
        <meshStandardMaterial color="#4a6e42" />
      </mesh>
      <mesh position={[-55, 4, -60]}>
        <boxGeometry args={[30, 8, 24]} />
        <meshStandardMaterial color="#507550" />
      </mesh>
      <mesh position={[58, 4.2, 55]}>
        <boxGeometry args={[28, 8.5, 22]} />
        <meshStandardMaterial color="#486e45" />
      </mesh>

      {/* Outer rock / boulder ring */}
      {OUTER_ROCKS.map((r, i) => (
        <Rock key={i} pos={r.pos} scale={r.scale} color={r.color} />
      ))}

      {/* Soft clouds — near + far sky fill */}
      <Cloud pos={[-8, 14, -6]} scale={[5, 0.6, 2.2]} />
      <Cloud pos={[10, 15.5, 4]} scale={[4.2, 0.5, 1.8]} />
      <Cloud pos={[-2, 13.5, 12]} scale={[3.5, 0.45, 1.6]} />
      <Cloud pos={[14, 16, -12]} scale={[4.8, 0.55, 2]} />
      <Cloud pos={[-14, 14.5, 8]} scale={[3, 0.4, 1.4]} />
      <Cloud pos={[-28, 17, -30]} scale={[7, 0.7, 2.8]} />
      <Cloud pos={[32, 18, -22]} scale={[6.5, 0.65, 2.5]} />
      <Cloud pos={[22, 16.5, 34]} scale={[5.5, 0.55, 2.2]} />
      <Cloud pos={[-36, 15, 18]} scale={[5, 0.5, 2]} />
      <Cloud pos={[0, 19, -42]} scale={[8, 0.75, 3]} />
      <Cloud pos={[-55, 20, -55]} scale={[10, 0.9, 3.5]} />
      <Cloud pos={[60, 21, -40]} scale={[9, 0.85, 3.2]} />
      <Cloud pos={[45, 18, 58]} scale={[8, 0.7, 2.8]} />
      <Cloud pos={[-62, 19, 35]} scale={[7.5, 0.7, 2.6]} />
    </group>
  )
}

/** [x, z, w, d, color] */
const TUFTS: [number, number, number, number, string][] = [
  [-7, -3, 1.2, 0.9, '#2f5f2c'],
  [4, 7, 1.0, 1.1, '#356832'],
  [9, -2, 0.8, 0.7, '#2a5528'],
  [-13, 10, 1.4, 0.8, '#3a6a34'],
  [15, -10, 1.1, 1.0, '#2f5a2a'],
  [-1, 9, 0.7, 0.6, '#386230'],
  [7, 3, 0.9, 0.8, '#2c582a'],
  [-9, -12, 1.0, 0.7, '#345e30'],
]

const FENCE_POSTS = [-14, -10, -6, -2, 2, 6, 10]

const OUTER_ROCKS: {
  pos: [number, number, number]
  scale: [number, number, number]
  color: string
}[] = [
  { pos: [-24, 0, -8], scale: [1.8, 1.1, 1.5], color: '#7a6a4a' },
  { pos: [26, 0, 4], scale: [1.5, 0.9, 1.3], color: '#8a7a5a' },
  { pos: [-8, 0, 26], scale: [1.2, 0.7, 1.1], color: '#6e5e42' },
  { pos: [22, 0, -28], scale: [2, 1.2, 1.6], color: '#857555' },
  { pos: [-30, 0, 14], scale: [1.4, 0.85, 1.2], color: '#95856a' },
  { pos: [32, 0, 18], scale: [1.6, 1, 1.4], color: '#7a6f55' },
  { pos: [6, 0, -34], scale: [1.3, 0.75, 1.1], color: '#6e5e42' },
  { pos: [-18, 0, -32], scale: [1.7, 1, 1.4], color: '#8a7a5a' },
  { pos: [-48, 0, -20], scale: [2.2, 1.3, 1.8], color: '#7a6a4a' },
  { pos: [52, 0, -12], scale: [2, 1.2, 1.7], color: '#8a7a5a' },
  { pos: [-40, 0, 48], scale: [1.8, 1.0, 1.5], color: '#6e5e42' },
  { pos: [45, 0, 40], scale: [1.9, 1.1, 1.6], color: '#857555' },
  { pos: [0, 0, 55], scale: [2.4, 1.4, 2.0], color: '#95856a' },
  { pos: [-60, 0, 8], scale: [2.1, 1.25, 1.7], color: '#7a6f55' },
  { pos: [15, 0, -58], scale: [2.0, 1.15, 1.6], color: '#6e5e42' },
]

function PlayableEdge({ color, accent }: { color: string; accent: string }) {
  const t = 0.35
  const y = 0.04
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
      {/* Tiny corner posts so the bound reads as intentional */}
      {(
        [
          [HALF, -HALF],
          [HALF, HALF],
          [-HALF, -HALF],
          [-HALF, HALF],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.18, z]} castShadow>
          <boxGeometry args={[0.22, 0.36, 0.22]} />
          <meshStandardMaterial color={accent} />
        </mesh>
      ))}
    </group>
  )
}

function Rock({
  pos,
  scale,
  color,
}: {
  pos: [number, number, number]
  scale: [number, number, number]
  color: string
}) {
  return (
    <mesh position={[pos[0], scale[1] * 0.5, pos[2]]} scale={scale} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

function Cloud({
  pos,
  scale,
}: {
  pos: [number, number, number]
  scale: [number, number, number]
}) {
  return (
    <group position={pos}>
      <mesh scale={scale}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#F5F8FC" transparent opacity={0.85} />
      </mesh>
      <mesh position={[scale[0] * 0.35, 0.1, 0.2]} scale={[scale[0] * 0.55, scale[1] * 0.9, scale[2] * 0.7]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={0.8} />
      </mesh>
    </group>
  )
}
