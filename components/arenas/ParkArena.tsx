'use client'

import type { ArenaDef } from '@/lib/arenas/types'

/** Playable pad — keep in sync with sim DEFAULT_ARENA_SIZE. */
const SIZE = 40
/** Visual-only outer ground beyond the playable pad. */
const OUTER = 110
const HALF = SIZE * 0.5

type Props = { arena: ArenaDef }

/** Picnic park — trees, benches, winding path, pond, playground, ducks. */
export function ParkArena({ arena }: Props) {
  const g = arena.groundColor
  const pond = arena.accentColor

  return (
    <group>
      {/* Outer lawn / meadow ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[OUTER, OUTER]} />
        <meshStandardMaterial color="#2d6a40" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
        <planeGeometry args={[OUTER * 0.7, OUTER * 0.7]} />
        <meshStandardMaterial color="#347a4a" />
      </mesh>

      {/* Playable lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color={g} />
      </mesh>

      <PlayableEdge color="#245a35" accent="#D4A574" />

      {/* Slightly darker lawn patches for dappled feel */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-8, 0.01, -6]} receiveShadow>
        <planeGeometry args={[6, 5]} />
        <meshStandardMaterial color="#347a45" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, 0.01, 8]} receiveShadow>
        <planeGeometry args={[5, 6]} />
        <meshStandardMaterial color="#458f55" />
      </mesh>

      {/* Winding path — segmented strips */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -8]} receiveShadow>
        <planeGeometry args={[3.8, 12]} />
        <meshStandardMaterial color="#5c4a32" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0.4, 0]} position={[3, 0.022, 2]} receiveShadow>
        <planeGeometry args={[3.4, 10]} />
        <meshStandardMaterial color="#534028" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, -0.25, 0]} position={[5, 0.024, 10]} receiveShadow>
        <planeGeometry args={[3.2, 9]} />
        <meshStandardMaterial color="#5c4a32" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, Math.PI / 2, 0]} position={[-4, 0.025, 6]} receiveShadow>
        <planeGeometry args={[3.0, 12]} />
        <meshStandardMaterial color="#4e3c26" />
      </mesh>

      {/* Pond */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.03, -10]} receiveShadow>
        <circleGeometry args={[5.5, 16]} />
        <meshStandardMaterial color={pond} transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.04, -10]} receiveShadow>
        <ringGeometry args={[5.2, 6.2, 16]} />
        <meshStandardMaterial color="#2d6a4f" />
      </mesh>

      {/* Ducks on pond */}
      <Duck pos={[11, 0.12, -9]} rot={0.4} />
      <Duck pos={[13.5, 0.12, -11]} rot={-0.8} />
      <Duck pos={[10.2, 0.12, -11.5]} rot={1.2} />

      {/* Fountain / playground blob near path */}
      <Fountain pos={[-2, 0, -2]} />
      <Playground pos={[8, 0, 4]} />

      {/* Picnic blanket */}
      <group position={[-6, 0.05, -10]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.2]} receiveShadow>
          <planeGeometry args={[2.4, 2.0]} />
          <meshStandardMaterial color="#E85D4C" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[2.0, 0.15]} />
          <meshStandardMaterial color="#F5E6C8" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[0, 0.012, 0]} receiveShadow>
          <planeGeometry args={[0.15, 1.6]} />
          <meshStandardMaterial color="#F5E6C8" />
        </mesh>
        {/* Picnic basket blob */}
        <mesh position={[0.6, 0.2, 0.4]} castShadow>
          <boxGeometry args={[0.45, 0.35, 0.35]} />
          <meshStandardMaterial color="#A67C52" />
        </mesh>
      </group>

      {/* Trees — varied canopy colors (playable) */}
      <Tree pos={[-14, 0, -12]} />
      <Tree pos={[-10, 0, 14]} canopy="#2d6a4f" />
      <Tree pos={[14, 0, 12]} canopy="#52b788" />
      <Tree pos={[-16, 0, 4]} canopy="#40916c" />
      <Tree pos={[8, 0, 16]} canopy="#1b4332" />
      <Tree pos={[16, 0, -2]} canopy="#74c69d" />
      <Tree pos={[-12, 0, -4]} canopy="#95d5b2" trunkH={1.6} />
      <Tree pos={[4, 0, -16]} canopy="#2d6a4f" />
      <Tree pos={[-4, 0, 16]} canopy="#40916c" trunkH={1.2} />
      <Tree pos={[16, 0, 8]} canopy="#1b4332" />

      {/* Flower blobs */}
      <FlowerBed pos={[-10, 0, -8]} colors={['#E63946', '#F4A261', '#E9C46A']} />
      <FlowerBed pos={[2, 0, 12]} colors={['#F72585', '#FFB703', '#90BE6D']} />
      <FlowerBed pos={[10, 0, -4]} colors={['#FF6B6B', '#FFE66D', '#4ECDC4']} />

      {/* Park sign */}
      <group position={[-3, 0, 14]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <boxGeometry args={[0.15, 1.4, 0.15]} />
          <meshStandardMaterial color="#5C4033" />
        </mesh>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[1.8, 0.7, 0.12]} />
          <meshStandardMaterial color="#2D6A4F" />
        </mesh>
        <mesh position={[0, 1.5, 0.08]}>
          <boxGeometry args={[1.4, 0.35, 0.04]} />
          <meshStandardMaterial color="#D8F3DC" />
        </mesh>
      </group>

      {/* Trash bin */}
      <mesh position={[6.5, 0.4, 11]} castShadow>
        <boxGeometry args={[0.5, 0.8, 0.5]} />
        <meshStandardMaterial color="#3D5A45" />
      </mesh>
      <mesh position={[6.5, 0.85, 11]} castShadow>
        <boxGeometry args={[0.55, 0.1, 0.55]} />
        <meshStandardMaterial color="#2A3D30" />
      </mesh>

      <Bench pos={[-5, 0, -8]} rot={0.3} />
      <Bench pos={[5, 0, 10]} rot={-0.5} />
      <Bench pos={[-8, 0, 8]} rot={1.2} />
      <Bench pos={[10, 0, -14]} rot={0.9} />

      {/* ── Exterior: tree ring outside playable pad ── */}
      {TREE_RING.map((t, i) => (
        <Tree
          key={`ring-${i}`}
          pos={t.pos}
          canopy={t.canopy}
          trunkH={t.trunkH}
          scale={t.scale}
        />
      ))}

      {/* Distant treeline / soft green hills */}
      <mesh position={[0, 3, -38]}>
        <boxGeometry args={[50, 6, 10]} />
        <meshStandardMaterial color="#1b4332" />
      </mesh>
      <mesh position={[-40, 2.5, -20]}>
        <boxGeometry args={[14, 5, 28]} />
        <meshStandardMaterial color="#245a38" />
      </mesh>
      <mesh position={[42, 2.8, 8]}>
        <boxGeometry args={[12, 5.5, 32]} />
        <meshStandardMaterial color="#1f4d32" />
      </mesh>
      <mesh position={[12, 2.2, 40]}>
        <boxGeometry args={[40, 4.5, 10]} />
        <meshStandardMaterial color="#2d6a4f" />
      </mesh>
      <mesh position={[-28, 2, 36]}>
        <boxGeometry args={[18, 4, 12]} />
        <meshStandardMaterial color="#245a38" />
      </mesh>

      {/* Outer flower beds + distant benches for depth */}
      <FlowerBed pos={[-24, 0, -22]} colors={['#E63946', '#F4A261', '#90BE6D']} />
      <FlowerBed pos={[26, 0, 20]} colors={['#FF6B6B', '#FFE66D', '#4ECDC4']} />
      <FlowerBed pos={[-22, 0, 24]} colors={['#F72585', '#FFB703', '#52b788']} />
      <Bench pos={[-26, 0, 8]} rot={0.6} />
      <Bench pos={[28, 0, -10]} rot={-1.0} />

      {/* Far pond shimmer outside pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-32, 0.02, -28]} receiveShadow>
        <circleGeometry args={[4, 12]} />
        <meshStandardMaterial color={pond} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

const TREE_RING: {
  pos: [number, number, number]
  canopy: string
  trunkH?: number
  scale?: number
}[] = [
  { pos: [-24, 0, -18], canopy: '#2d6a4f', scale: 1.35 },
  { pos: [-22, 0, -6], canopy: '#40916c', trunkH: 1.8, scale: 1.2 },
  { pos: [-26, 0, 8], canopy: '#1b4332', scale: 1.45 },
  { pos: [-23, 0, 20], canopy: '#52b788', trunkH: 1.5 },
  { pos: [-10, 0, 26], canopy: '#2d6a4f', scale: 1.3 },
  { pos: [4, 0, 28], canopy: '#74c69d', trunkH: 1.7, scale: 1.25 },
  { pos: [18, 0, 26], canopy: '#1b4332', scale: 1.4 },
  { pos: [26, 0, 14], canopy: '#40916c', scale: 1.2 },
  { pos: [28, 0, 0], canopy: '#2d6a4f', trunkH: 1.9, scale: 1.35 },
  { pos: [26, 0, -14], canopy: '#95d5b2', scale: 1.15 },
  { pos: [18, 0, -26], canopy: '#1b4332', scale: 1.4 },
  { pos: [4, 0, -28], canopy: '#52b788', trunkH: 1.6, scale: 1.3 },
  { pos: [-10, 0, -26], canopy: '#40916c', scale: 1.25 },
  { pos: [-28, 0, -28], canopy: '#1b4332', scale: 1.5 },
  { pos: [32, 0, 24], canopy: '#2d6a4f', trunkH: 2.0, scale: 1.55 },
  { pos: [-34, 0, 4], canopy: '#245a38', scale: 1.6 },
]

function PlayableEdge({ color, accent }: { color: string; accent: string }) {
  const t = 0.4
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
      {(
        [
          [HALF, -HALF],
          [HALF, HALF],
          [-HALF, -HALF],
          [-HALF, HALF],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.16, z]} castShadow>
          <boxGeometry args={[0.28, 0.32, 0.28]} />
          <meshStandardMaterial color={accent} />
        </mesh>
      ))}
    </group>
  )
}

function Tree({
  pos,
  canopy = '#2d6a4f',
  trunkH = 1.4,
  scale = 1,
}: {
  pos: [number, number, number]
  canopy?: string
  trunkH?: number
  scale?: number
}) {
  const s = scale
  return (
    <group position={pos} scale={[s, s, s]}>
      <mesh position={[0, trunkH * 0.5, 0]} castShadow>
        <boxGeometry args={[0.35, trunkH, 0.35]} />
        <meshStandardMaterial color="#6b4226" />
      </mesh>
      <mesh position={[0, trunkH + 0.5, 0]} castShadow>
        <boxGeometry args={[1.6, 1.4, 1.6]} />
        <meshStandardMaterial color={canopy} />
      </mesh>
      <mesh position={[0, trunkH + 1.3, 0]} castShadow>
        <boxGeometry args={[1.1, 0.9, 1.1]} />
        <meshStandardMaterial color={canopy} />
      </mesh>
    </group>
  )
}

function Bench({ pos, rot }: { pos: [number, number, number]; rot: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[1.6, 0.12, 0.45]} />
        <meshStandardMaterial color="#8b5e34" />
      </mesh>
      <mesh position={[0, 0.55, -0.18]} castShadow>
        <boxGeometry args={[1.6, 0.4, 0.1]} />
        <meshStandardMaterial color="#7a4e2a" />
      </mesh>
      <mesh position={[-0.6, 0.18, 0]} castShadow>
        <boxGeometry args={[0.12, 0.35, 0.4]} />
        <meshStandardMaterial color="#5c3d1e" />
      </mesh>
      <mesh position={[0.6, 0.18, 0]} castShadow>
        <boxGeometry args={[0.12, 0.35, 0.4]} />
        <meshStandardMaterial color="#5c3d1e" />
      </mesh>
    </group>
  )
}

function Duck({ pos, rot }: { pos: [number, number, number]; rot: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.35, 0.2, 0.22]} />
        <meshStandardMaterial color="#F4E8C1" />
      </mesh>
      <mesh position={[0.18, 0.22, 0]} castShadow>
        <boxGeometry args={[0.16, 0.16, 0.14]} />
        <meshStandardMaterial color="#F4E8C1" />
      </mesh>
      <mesh position={[0.28, 0.2, 0]}>
        <boxGeometry args={[0.12, 0.06, 0.08]} />
        <meshStandardMaterial color="#E85D04" />
      </mesh>
    </group>
  )
}

function Fountain({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.3, 2.2]} />
        <meshStandardMaterial color="#8A9BA8" />
      </mesh>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[1.4, 0.35, 1.4]} />
        <meshStandardMaterial color="#7A8B98" />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[0.35, 0.7, 0.35]} />
        <meshStandardMaterial color="#9AABBA" />
      </mesh>
      <mesh position={[0, 1.3, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.5]} />
        <meshStandardMaterial color="#6EC6E0" transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

function Playground({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      {/* Sand pit */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[3.5, 3]} />
        <meshStandardMaterial color="#D4A574" />
      </mesh>
      {/* Slide frame */}
      <mesh position={[-0.8, 0.7, 0]} castShadow>
        <boxGeometry args={[0.15, 1.4, 0.15]} />
        <meshStandardMaterial color="#E63946" />
      </mesh>
      <mesh position={[-0.8, 1.3, 0.6]} rotation={[0.5, 0, 0]} castShadow>
        <boxGeometry args={[0.7, 0.1, 1.4]} />
        <meshStandardMaterial color="#F4A261" />
      </mesh>
      {/* Swing posts */}
      <mesh position={[0.9, 0.8, -0.5]} castShadow>
        <boxGeometry args={[0.12, 1.6, 0.12]} />
        <meshStandardMaterial color="#457B9D" />
      </mesh>
      <mesh position={[0.9, 0.8, 0.5]} castShadow>
        <boxGeometry args={[0.12, 1.6, 0.12]} />
        <meshStandardMaterial color="#457B9D" />
      </mesh>
      <mesh position={[0.9, 1.55, 0]} castShadow>
        <boxGeometry args={[0.12, 0.12, 1.1]} />
        <meshStandardMaterial color="#457B9D" />
      </mesh>
    </group>
  )
}

function FlowerBed({
  pos,
  colors,
}: {
  pos: [number, number, number]
  colors: string[]
}) {
  const offsets: [number, number][] = [
    [0, 0],
    [0.35, 0.2],
    [-0.3, 0.15],
    [0.15, -0.3],
    [-0.2, -0.25],
  ]
  return (
    <group position={pos}>
      {offsets.map(([ox, oz], i) => (
        <mesh key={i} position={[ox, 0.12, oz]} castShadow>
          <boxGeometry args={[0.22, 0.22, 0.22]} />
          <meshStandardMaterial color={colors[i % colors.length]} />
        </mesh>
      ))}
    </group>
  )
}
