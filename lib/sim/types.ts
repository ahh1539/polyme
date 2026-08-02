/** Core combat attributes driving MeLO / battle formulas. */
export type CombatAttrs = {
  power: number
  speed: number
  stamina: number
  grit: number
  chaos: number
  crit: number
}

export type TeamId = 'player' | 'enemy'

export type Vec2 = { x: number; z: number }

export type UnitState = {
  id: string
  team: TeamId
  name: string
  hp: number
  maxHp: number
  x: number
  z: number
  alive: boolean
  attrs: CombatAttrs
  /** e.g. 'clone' | 'gorilla' | 'goose' */
  kind: string
  /** Friendly-side squad identity; absent for legacy single-squad battles. */
  squadId?: string
  kOs: number
  isPlayerControlled?: boolean
}

export type BattleEventType =
  | 'spawn'
  | 'move'
  | 'attack'
  | 'hit'
  | 'ko'
  | 'chaos'
  | 'victory'
  | 'morale'

export type SpawnPayload = {
  unitId: string
  team: TeamId
  name: string
  kind: string
  squadId?: string
  x: number
  z: number
  hp: number
  maxHp: number
}

export type MovePayload = {
  unitId: string
  x: number
  z: number
  fromX: number
  fromZ: number
}

export type AttackPayload = {
  attackerId: string
  targetId: string
  x: number
  z: number
}

export type HitPayload = {
  attackerId: string
  targetId: string
  damage: number
  crit: boolean
  remainingHp: number
}

export type KoPayload = {
  unitId: string
  byUnitId?: string
  team: TeamId
  name: string
}

export type ChaosKind = 'banana_peel' | 'heroic_punch' | 'panic'

export type ChaosPayload = {
  kind: ChaosKind
  unitId: string
  targetId?: string
  message: string
}

export type VictoryPayload = {
  winner: TeamId | 'draw'
}

export type MoralePayload = {
  team: TeamId
  reason: string
  speedPenalty: number
  damageTakenMult: number
}

export type BattleEventPayloadMap = {
  spawn: SpawnPayload
  move: MovePayload
  attack: AttackPayload
  hit: HitPayload
  ko: KoPayload
  chaos: ChaosPayload
  victory: VictoryPayload
  morale: MoralePayload
}

export type BattleEvent = {
  [K in BattleEventType]: {
    tick: number
    type: K
    payload: BattleEventPayloadMap[K]
  }
}[BattleEventType]

export type BattleResult = {
  winner: TeamId | 'draw'
  seed: string | number
  events: BattleEvent[]
  units: UnitState[]
  durationTicks: number
  callouts: string[]
  mvpUnitId?: string
  playerKos?: number
  /** Pre-fight win probability for the player team, ~0–1 */
  odds?: number
}

export type EnemyWave = {
  kind: string
  name: string
  count: number
  attrs: CombatAttrs
  hp?: number
}

export type PlayerWave = {
  /** Stable identity used to keep allied character looks distinct. */
  id: string
  name: string
  count: number
  attrs: CombatAttrs
}

export type ArenaId = 'plains' | 'park' | 'city'

export type BattleOptions = {
  seed: string | number
  playerAttrs: CombatAttrs
  playerCount: number
  enemies: EnemyWave[]
  arenaId: ArenaId
  /** Default ~900 */
  maxTicks?: number
  /** Default 40 */
  arenaSize?: number
  /** Optional wildlife fear 0–1; if omitted, inferred from grit vs goose */
  wildlifeFear?: number
  /** Name prefix for player clones (default "Clone"). */
  playerName?: string
  /** Optional allied squads. When present, these replace the legacy player wave. */
  playerWaves?: PlayerWave[]
}

export type PlayerIntent = {
  unitId: string
  dx?: number
  dz?: number
  attack?: boolean
}

export type LiveBattle = {
  state: {
    tick: number
    units: UnitState[]
    done: boolean
  }
  tick(playerIntent?: PlayerIntent): void
  getEventsSince(index: number): BattleEvent[]
  isDone(): boolean
  getResult(): BattleResult | null
}
