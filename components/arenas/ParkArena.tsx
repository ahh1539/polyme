'use client'

import type { ArenaDef } from '@/lib/arenas/types'
import { getArenaObstacles } from '@/lib/sim/arena-obstacles'
import { ArenaObstacles } from './ArenaObstacles'

/** Playable pad — keep in sync with sim DEFAULT_ARENA_SIZE. */
const SIZE = 40
/** Visual-only outer ground beyond the playable pad (sim stays SIZE). */
const OUTER = 200
const HALF = SIZE * 0.5

/** PolyMe toy palette — coral / banana / mint / sky / ink warmth */
const C = {
  lawn: '#4CAF6A',
  lawnSoft: '#5EC87A',
  lawnDeep: '#3A9A55',
  lawnMint: '#6ED99A',
  lawnSun: '#7AE0A0',
  meadow: '#3D8B58',
  meadowDeep: '#2F7348',
  path: '#D4A574',
  pathLight: '#E8C49A',
  pathEdge: '#C08A58',
  bark: '#6B4226',
  barkDark: '#5C3D1E',
  canopyA: '#2F9E6A',
  canopyB: '#52C98A',
  canopyC: '#1F7A52',
  canopyD: '#74D4A0',
  coral: '#FF6B5B',
  banana: '#FFD84D',
  mint: '#5EE0B0',
  sky: '#3DB8FF',
  ink: '#1C2430',
  cream: '#FFF8EF',
  wood: '#8B5E34',
} as const

type Props = { arena: ArenaDef }

/**
 * Picnic park — one readable composition:
 * winding path links picnic (SW) → center → playground (NE) → pond (SE),
 * with flower beds, sign, and a lush exterior ring. Solids from sim list.
 */
export function ParkArena({ arena }: Props) {
  const g = arena.groundColor
  const pond = arena.accentColor
  const obstacles = getArenaObstacles('park')

  return (
    <group>
      {/* ── Outer meadow (fills skybox) ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[OUTER, OUTER]} />
        <meshStandardMaterial color={C.meadowDeep} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
        <planeGeometry args={[OUTER * 0.72, OUTER * 0.72]} />
        <meshStandardMaterial color={C.meadow} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[OUTER * 0.42, OUTER * 0.42]} />
        <meshStandardMaterial color={C.lawnDeep} />
      </mesh>

      {/* Playable lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color={g} />
      </mesh>

      <PlayableEdge color={C.meadowDeep} accent={C.banana} />

      {/* Soft lawn variation — intentional patches, not noise soup */}
      <LawnPatch pos={[-7, 0.01, -4]} size={[9, 7]} color={C.lawnDeep} />
      <LawnPatch pos={[5, 0.011, 7]} size={[8, 6]} color={C.lawnSoft} />
      <LawnPatch pos={[-3, 0.012, 10]} size={[6, 5]} color={C.lawnMint} />
      <LawnPatch pos={[9, 0.011, -3]} size={[5, 7]} color={C.lawnSun} />
      <LawnPatch pos={[-11, 0.012, 3]} size={[5, 6]} color={C.lawn} />
      <LawnPatch pos={[2, 0.013, -12]} size={[7, 4]} color={C.lawnSoft} />

      {/*
        Winding path — S-curve clear of solids:
        picnic (-5.2,-9.2), pond (12,-10), playground (7,5), trees, bench.
        Yaw via Z after flatten: rotation={[-PI/2, 0, yaw]} — never yaw-in-Y.
      */}
      <PathSeg pos={[-4.5, 0.02, -11]} size={[2.4, 5.5]} yaw={0.15} color={C.path} />
      <PathSeg pos={[-2.2, 0.021, -5.5]} size={[2.5, 6]} yaw={0.55} color={C.pathLight} />
      <PathSeg pos={[0.2, 0.022, 0.5]} size={[2.6, 6.5]} yaw={0.35} color={C.path} />
      <PathSeg pos={[3.2, 0.023, 5.5]} size={[2.4, 5.5]} yaw={0.65} color={C.pathEdge} />
      <PathSeg pos={[6.5, 0.024, 8.5]} size={[2.3, 4.5]} yaw={1.1} color={C.path} />
      {/* spur toward pond */}
      <PathSeg pos={[8.5, 0.022, -4]} size={[2.2, 7]} yaw={-0.85} color={C.pathLight} />
      {/* spur west toward bench / flower gate */}
      <PathSeg pos={[-6, 0.023, 4]} size={[2.2, 6]} yaw={1.35} color={C.path} />

      {/* Path edge pep — tiny banana bricks */}
      {PATH_PEPS.map((p, i) => (
        <mesh key={`pep-${i}`} position={[p[0], 0.035, p[1]]} castShadow>
          <boxGeometry args={[0.22, 0.06, 0.22]} />
          <meshStandardMaterial color={i % 2 === 0 ? C.banana : C.coral} />
        </mesh>
      ))}

      {/* Solid pond / playground / picnic / trees / bench — sim-synced */}
      <ArenaObstacles obstacles={obstacles} />

      {/* Pond shore — reeds + lily pads (decorative, inside/near water) */}
      <LilyPad pos={[11.1, 0.06, -9.2]} s={0.35} />
      <LilyPad pos={[12.6, 0.06, -10.6]} s={0.28} />
      <LilyPad pos={[11.5, 0.06, -10.8]} s={0.22} />
      <Reed pos={[10.3, 0, -9.0]} />
      <Reed pos={[13.5, 0, -10.2]} />
      <Reed pos={[12.2, 0, -11.7]} />
      <Duck pos={[11.2, 0.12, -9.4]} rot={0.4} />
      <Duck pos={[12.8, 0.12, -10.8]} rot={-0.8} />
      <Duck pos={[11.4, 0.12, -10.9]} rot={1.2} />

      {/* Decorative fountain on the path hub (walkable — not a solid) */}
      <ToyFountain pos={[-0.5, 0, -1]} />

      {/* Decorative trees — clear of solid trunks */}
      <Tree pos={[-16, 0, 1]} canopy={C.canopyB} trunkH={1.5} />
      <Tree pos={[5, 0, 16]} canopy={C.canopyC} />
      <Tree pos={[16, 0, -3]} canopy={C.canopyD} trunkH={1.7} />
      <Tree pos={[-15, 0, -4]} canopy={C.canopyA} trunkH={1.6} />
      <Tree pos={[-1, 0, 16]} canopy={C.canopyB} trunkH={1.25} />
      <Tree pos={[16, 0, 6]} canopy={C.canopyC} />

      {/* Flower beds — frame the composition, not scatter */}
      <FlowerBed pos={[-14, 0, 5]} colors={[C.coral, C.banana, C.mint]} />
      <FlowerBed pos={[-1, 0, 13]} colors={[C.sky, C.banana, C.coral]} />
      <FlowerBed pos={[9.5, 0, -1.5]} colors={[C.coral, C.mint, C.banana]} />
      <FlowerBed pos={[-10, 0, -13]} colors={[C.banana, C.coral, C.sky]} />
      <FlowerBed pos={[14, 0, 8]} colors={[C.mint, C.coral, C.banana]} />

      {/* Park welcome sign — south edge, near path */}
      <ParkSign pos={[-2.5, 0, 15.5]} />

      {/* Trash + recycling twin near path spur */}
      <TrashBin pos={[4.2, 0, 11.5]} color={C.meadowDeep} />
      <TrashBin pos={[5.1, 0, 11.5]} color={C.sky} lid="#2A6A90" />

      {/* Decorative benches (not the solid one at -7.5, 8) */}
      <Bench pos={[1, 0, -15]} rot={0.15} />
      <Bench pos={[14.5, 0, 1.5]} rot={-0.85} />
      <Bench pos={[-14.5, 0, 9]} rot={0.95} />

      {/* Lamp posts along path — soft daytime silhouettes */}
      <LampPost pos={[-3.5, 0, -7]} />
      <LampPost pos={[1.5, 0, 3]} />
      <LampPost pos={[5.5, 0, 9]} />

      {/* ── Exterior: lush tree ring ── */}
      {TREE_RING.map((t, i) => (
        <Tree
          key={`ring-${i}`}
          pos={t.pos}
          canopy={t.canopy}
          trunkH={t.trunkH}
          scale={t.scale}
        />
      ))}

      {/* Distant canopy hills — soft chunky silhouettes, no void */}
      <CanopyHill pos={[0, 2.8, -40]} size={[55, 6.5, 14]} color={C.canopyC} />
      <CanopyHill pos={[-42, 2.4, -18]} size={[16, 5.5, 32]} color={C.meadowDeep} />
      <CanopyHill pos={[44, 2.6, 6]} size={[14, 6, 34]} color={C.canopyA} />
      <CanopyHill pos={[10, 2.1, 42]} size={[44, 5, 12]} color={C.meadow} />
      <CanopyHill pos={[-30, 1.9, 38]} size={[20, 4.5, 14]} color={C.canopyC} />
      <CanopyHill pos={[0, 4.5, -74]} size={[110, 11, 18]} color="#163528" />
      <CanopyHill pos={[-74, 4.2, 4]} size={[18, 10, 90]} color={C.canopyC} />
      <CanopyHill pos={[76, 4.6, -4]} size={[18, 11, 95]} color={C.meadowDeep} />
      <CanopyHill pos={[6, 3.8, 74]} size={[100, 9, 16]} color="#1F4D32" />
      <CanopyHill pos={[-56, 3.2, -56]} size={[30, 7.5, 26]} color={C.meadow} />
      <CanopyHill pos={[60, 3.5, 54]} size={[28, 8, 24]} color={C.canopyA} />

      {/* Outer depth: flowers + benches + shimmer ponds */}
      <FlowerBed pos={[-24, 0, -22]} colors={[C.coral, C.banana, C.mint]} />
      <FlowerBed pos={[26, 0, 20]} colors={[C.sky, C.coral, C.banana]} />
      <FlowerBed pos={[-22, 0, 24]} colors={[C.mint, C.banana, C.coral]} />
      <FlowerBed pos={[-48, 0, 12]} colors={[C.coral, C.sky, C.banana]} />
      <FlowerBed pos={[50, 0, -18]} colors={[C.banana, C.mint, C.coral]} />
      <Bench pos={[-26, 0, 8]} rot={0.6} />
      <Bench pos={[28, 0, -10]} rot={-1.0} />
      <Bench pos={[-42, 0, -30]} rot={0.4} />
      <Bench pos={[44, 0, 28]} rot={-0.7} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-32, 0.02, -28]} receiveShadow>
        <circleGeometry args={[4, 14]} />
        <meshStandardMaterial color={pond} transparent opacity={0.72} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[48, 0.02, 38]} receiveShadow>
        <circleGeometry args={[5, 14]} />
        <meshStandardMaterial color={pond} transparent opacity={0.65} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-52, 0.02, 40]} receiveShadow>
        <circleGeometry args={[3.5, 14]} />
        <meshStandardMaterial color={pond} transparent opacity={0.6} />
      </mesh>
    </group>
  )
}

const PATH_PEPS: [number, number][] = [
  [-4.2, -13],
  [-3.0, -8.5],
  [-1.0, -3],
  [1.5, 2],
  [4.0, 7],
  [7.5, -2],
  [-7.5, 5],
]

const TREE_RING: {
  pos: [number, number, number]
  canopy: string
  trunkH?: number
  scale?: number
}[] = [
  { pos: [-24, 0, -18], canopy: C.canopyA, scale: 1.35 },
  { pos: [-22, 0, -6], canopy: C.canopyB, trunkH: 1.8, scale: 1.2 },
  { pos: [-26, 0, 8], canopy: C.canopyC, scale: 1.45 },
  { pos: [-23, 0, 20], canopy: C.canopyD, trunkH: 1.5 },
  { pos: [-10, 0, 26], canopy: C.canopyA, scale: 1.3 },
  { pos: [4, 0, 28], canopy: C.canopyB, trunkH: 1.7, scale: 1.25 },
  { pos: [18, 0, 26], canopy: C.canopyC, scale: 1.4 },
  { pos: [26, 0, 14], canopy: C.canopyD, scale: 1.2 },
  { pos: [28, 0, 0], canopy: C.canopyA, trunkH: 1.9, scale: 1.35 },
  { pos: [26, 0, -14], canopy: C.canopyB, scale: 1.15 },
  { pos: [18, 0, -26], canopy: C.canopyC, scale: 1.4 },
  { pos: [4, 0, -28], canopy: C.canopyD, trunkH: 1.6, scale: 1.3 },
  { pos: [-10, 0, -26], canopy: C.canopyA, scale: 1.25 },
  { pos: [-28, 0, -28], canopy: C.canopyC, scale: 1.5 },
  { pos: [32, 0, 24], canopy: C.canopyA, trunkH: 2.0, scale: 1.55 },
  { pos: [-34, 0, 4], canopy: C.meadowDeep, scale: 1.6 },
  { pos: [-48, 0, -36], canopy: C.canopyC, scale: 1.7 },
  { pos: [-52, 0, 0], canopy: C.canopyA, trunkH: 2.1, scale: 1.65 },
  { pos: [-46, 0, 38], canopy: C.canopyB, scale: 1.55 },
  { pos: [-20, 0, 50], canopy: C.canopyC, scale: 1.6 },
  { pos: [12, 0, 52], canopy: C.canopyD, trunkH: 1.8, scale: 1.5 },
  { pos: [42, 0, 44], canopy: C.meadowDeep, scale: 1.7 },
  { pos: [54, 0, 12], canopy: C.canopyA, trunkH: 2.0, scale: 1.65 },
  { pos: [50, 0, -30], canopy: C.canopyC, scale: 1.55 },
  { pos: [24, 0, -50], canopy: C.canopyB, scale: 1.6 },
  { pos: [-8, 0, -52], canopy: C.meadowDeep, trunkH: 1.9, scale: 1.55 },
  { pos: [-55, 0, -18], canopy: C.canopyD, scale: 1.75 },
  { pos: [58, 0, -8], canopy: C.canopyB, scale: 1.7 },
]

function LawnPatch({
  pos,
  size,
  color,
}: {
  pos: [number, number, number]
  size: [number, number]
  color: string
}) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={pos} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

/** Flat path segment — yaw around world up after ground flatten. */
function PathSeg({
  pos,
  size,
  yaw,
  color,
}: {
  pos: [number, number, number]
  size: [number, number]
  yaw: number
  color: string
}) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, yaw]} position={pos} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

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

function CanopyHill({
  pos,
  size,
  color,
}: {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
}) {
  return (
    <mesh position={pos}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

function Tree({
  pos,
  canopy = C.canopyA,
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
        <boxGeometry args={[0.38, trunkH, 0.38]} />
        <meshStandardMaterial color={C.bark} />
      </mesh>
      <mesh position={[0, trunkH + 0.55, 0]} castShadow>
        <boxGeometry args={[1.7, 1.45, 1.7]} />
        <meshStandardMaterial color={canopy} />
      </mesh>
      <mesh position={[0, trunkH + 1.4, 0]} castShadow>
        <boxGeometry args={[1.15, 0.95, 1.15]} />
        <meshStandardMaterial color={canopy} />
      </mesh>
      {/* tiny fruit / blossom pops */}
      <mesh position={[0.45, trunkH + 0.7, 0.4]}>
        <boxGeometry args={[0.2, 0.2, 0.2]} />
        <meshStandardMaterial color={C.coral} />
      </mesh>
      <mesh position={[-0.4, trunkH + 1.1, -0.25]}>
        <boxGeometry args={[0.16, 0.16, 0.16]} />
        <meshStandardMaterial color={C.banana} />
      </mesh>
    </group>
  )
}

function Bench({ pos, rot }: { pos: [number, number, number]; rot: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[1.65, 0.12, 0.48]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <mesh position={[0, 0.58, -0.2]} castShadow>
        <boxGeometry args={[1.65, 0.42, 0.1]} />
        <meshStandardMaterial color="#7A4E2A" />
      </mesh>
      <mesh position={[-0.62, 0.18, 0]} castShadow>
        <boxGeometry args={[0.12, 0.35, 0.42]} />
        <meshStandardMaterial color={C.barkDark} />
      </mesh>
      <mesh position={[0.62, 0.18, 0]} castShadow>
        <boxGeometry args={[0.12, 0.35, 0.42]} />
        <meshStandardMaterial color={C.barkDark} />
      </mesh>
    </group>
  )
}

function Duck({ pos, rot }: { pos: [number, number, number]; rot: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.36, 0.2, 0.24]} />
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
      <mesh position={[-0.12, 0.14, 0.02]}>
        <boxGeometry args={[0.1, 0.08, 0.14]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
    </group>
  )
}

function LilyPad({ pos, s }: { pos: [number, number, number]; s: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0.4]} position={pos} receiveShadow>
      <circleGeometry args={[s, 8]} />
      <meshStandardMaterial color="#3D9A5A" />
    </mesh>
  )
}

function Reed({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#4A8A3A" />
      </mesh>
      <mesh position={[0.06, 0.55, 0.04]} castShadow>
        <boxGeometry args={[0.06, 0.45, 0.06]} />
        <meshStandardMaterial color="#5AAA48" />
      </mesh>
    </group>
  )
}

function ToyFountain({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.24, 1.8]} />
        <meshStandardMaterial color="#A8B8C8" />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <boxGeometry args={[1.1, 0.28, 1.1]} />
        <meshStandardMaterial color="#9AACBC" />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.28, 0.5, 0.28]} />
        <meshStandardMaterial color="#B0C0D0" />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[0.45, 0.14, 0.45]} />
        <meshStandardMaterial color={C.sky} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 12]} />
        <meshStandardMaterial color="#6EC6E0" transparent opacity={0.65} />
      </mesh>
    </group>
  )
}

function ParkSign({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[-0.55, 0.7, 0]} castShadow>
        <boxGeometry args={[0.14, 1.4, 0.14]} />
        <meshStandardMaterial color={C.bark} />
      </mesh>
      <mesh position={[0.55, 0.7, 0]} castShadow>
        <boxGeometry args={[0.14, 1.4, 0.14]} />
        <meshStandardMaterial color={C.bark} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[1.9, 0.85, 0.14]} />
        <meshStandardMaterial color={C.coral} />
      </mesh>
      <mesh position={[0, 1.55, 0.09]}>
        <boxGeometry args={[1.5, 0.45, 0.05]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <boxGeometry args={[0.55, 0.18, 0.18]} />
        <meshStandardMaterial color={C.banana} />
      </mesh>
    </group>
  )
}

function TrashBin({
  pos,
  color,
  lid = '#2A3D30',
}: {
  pos: [number, number, number]
  color: string
  lid?: string
}) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[0.48, 0.8, 0.48]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.54, 0.1, 0.54]} />
        <meshStandardMaterial color={lid} />
      </mesh>
    </group>
  )
}

function LampPost({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[0.14, 2.2, 0.14]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[0.4, 0.28, 0.4]} />
        <meshStandardMaterial color={C.banana} />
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
    [0.38, 0.22],
    [-0.32, 0.18],
    [0.18, -0.32],
    [-0.22, -0.28],
    [0.42, -0.12],
  ]
  return (
    <group position={pos}>
      {/* soil pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[1.15, 0.9]} />
        <meshStandardMaterial color="#5C4033" />
      </mesh>
      {offsets.map(([ox, oz], i) => (
        <mesh key={i} position={[ox, 0.14, oz]} castShadow>
          <boxGeometry args={[0.24, 0.26, 0.24]} />
          <meshStandardMaterial color={colors[i % colors.length]} />
        </mesh>
      ))}
    </group>
  )
}
