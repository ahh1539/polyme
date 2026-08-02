import {
  displaceWithObstacles,
  getArenaObstacles,
  resolveAgainstObstacles,
  type ArenaObstacle,
} from './arena-obstacles'
import { getArenaModifiers } from './arena-modifiers'
import {
  enemyIsSkirmisher,
  enemyTriggersWildlifeFear,
} from '@/lib/enemies'
import { estimateCombatOdds, getCombatProfile } from './balance'
import { createSeededRng, type SeededRng } from './seeded-rng'
import type {
  ArenaId,
  BattleEvent,
  BattleOptions,
  BattleResult,
  ChaosKind,
  CombatAttrs,
  LiveBattle,
  PlayerIntent,
  PlayerWave,
  TeamId,
  UnitState,
} from './types'

const DEFAULT_MAX_TICKS = 900
const DEFAULT_ARENA_SIZE = 40
const ATTACK_RANGE = 1.6
/** Emit a move every tick the unit actually displaces — keeps playback smooth. */
const MOVE_EVENT_INTERVAL = 1
const CHAOS_BASE_CHANCE = 0.05
const BASE_HP = 100
const STAMINA_HP_SCALE = 1.2
/** How far a unit can “see” foes for smart targeting (arena units). */
const VISION_BASE = 8.5
/** Base ticks to stick on a chosen scrap (~1s at 20 TPS). */
const COMMIT_BASE_TICKS = 22
/** Reaction delay when a new foe enters vision. */
const REACT_BASE_TICKS = 4

/**
 * Bumped when the same seed + options can produce a different battle.
 * Share links stamp this so recipients know when a replay may diverge.
 */
export const SIM_VERSION = 1

/** Per-unit fighting style baked from attrs + id hash (clones diverge). */
type Personality = {
  visionMult: number
  commitTicks: number
  revengeWeight: number
  bossAppetite: number
  surpriseChance: number
  fleeHp: number
  brawler: boolean
  skirmisher: boolean
}

type InternalUnit = UnitState & {
  /** Stable hash/personality are immutable, so compute them once at spawn. */
  idHash: number
  personality: Personality
  lastMoveEventTick: number
  attackCooldown: number
  stunTicks: number
  speedMult: number
  damageTakenMult: number
  /** Brief cowardice flee remaining (ticks). */
  retreatTicks: number
  /** Tick when last retreat started — prevents flee spam. */
  lastRetreatTick: number
  /** Sticky target — finish the scrap before spreadsheet-retargeting. */
  focusId: string | null
  focusTicks: number
  /** Who last hurt me — revenge bias while fresh. */
  aggroId: string | null
  aggroTicks: number
  /** Hesitation after acquiring a new visual target. */
  reactTicks: number
  /** Local shock from watching allies drop nearby (0–1, decays). */
  moraleShock: number
}

/** Per-tick AI scratch — built once so 20v20 stays cheap. */
type AiFrame = {
  players: InternalUnit[]
  enemies: InternalUnit[]
  /** High-HP / lone targets that draw focus fire. */
  playerBoss: InternalUnit | null
  enemyBoss: InternalUnit | null
  /** Targets allies already committed to this tick (pack bandwagon). */
  engagedTargets: Set<string>
}

type SimContext = {
  seed: string | number
  rng: SeededRng
  units: InternalUnit[]
  events: BattleEvent[]
  tick: number
  maxTicks: number
  arenaSize: number
  arenaId: ArenaId
  obstacles: readonly ArenaObstacle[]
  speedMult: number
  chaosMult: number
  pileOnBonus: number
  done: boolean
  winner: TeamId | 'draw' | null
  odds: number
  playerKos: number
  moraleApplied: boolean
  avgPlayerGrit: number
  wildlifeFear: number
  hasGoose: boolean
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

function dist(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx
  const dz = az - bz
  return Math.hypot(dx, dz)
}

function unitMaxHp(attrs: CombatAttrs, override?: number): number {
  if (override != null && override > 0) return override
  return Math.round(BASE_HP + attrs.stamina * STAMINA_HP_SCALE)
}

function spawnSide(
  team: TeamId,
  kind: string,
  namePrefix: string,
  count: number,
  attrs: CombatAttrs,
  hp: number | undefined,
  arenaSize: number,
  obstacles: readonly ArenaObstacle[],
  rng: SeededRng,
  idStart: number,
  squadId?: string,
): InternalUnit[] {
  const half = arenaSize * 0.5
  const sideX = team === 'player' ? -half * 0.55 : half * 0.55
  const cols = Math.ceil(Math.sqrt(count))
  const spacing = Math.min(2.2, (arenaSize * 0.7) / Math.max(1, cols))
  const units: InternalUnit[] = []

  for (let i = 0; i < count; i++) {
    const col = i % cols
    const row = Math.floor(i / cols)
    const jitterX = (rng.nextFloat() - 0.5) * 0.6
    const jitterZ = (rng.nextFloat() - 0.5) * 0.6
    let x = sideX + (col - (cols - 1) / 2) * spacing * 0.35 + jitterX
    let z = (row - (Math.ceil(count / cols) - 1) / 2) * spacing + jitterZ
    x = clamp(x, -half + 0.5, half - 0.5)
    z = clamp(z, -half + 0.5, half - 0.5)
    const cleared = resolveAgainstObstacles(x, z, obstacles)
    x = clamp(cleared.x, -half + 0.5, half - 0.5)
    z = clamp(cleared.z, -half + 0.5, half - 0.5)
    const maxHp = unitMaxHp(attrs, hp)
    const num = i + 1
    const id = squadId
      ? `${team}-${squadId}-${kind}-${idStart + i}`
      : `${team}-${kind}-${idStart + i}`
    const idHash = unitIdHash(id)
    units.push({
      id,
      team,
      name: count === 1 ? namePrefix : `${namePrefix} #${num}`,
      hp: maxHp,
      maxHp,
      x,
      z,
      alive: true,
      attrs: { ...attrs },
      kind,
      squadId,
      kOs: 0,
      isPlayerControlled: false,
      idHash,
      personality: personalityFor(kind, attrs, idHash),
      lastMoveEventTick: -MOVE_EVENT_INTERVAL,
      attackCooldown: 0,
      stunTicks: 0,
      speedMult: 1,
      damageTakenMult: 1,
      retreatTicks: 0,
      lastRetreatTick: -999,
      focusId: null,
      focusTicks: 0,
      aggroId: null,
      aggroTicks: 0,
      reactTicks: 0,
      moraleShock: 0,
    })
  }
  return units
}

function emit(ctx: SimContext, event: Omit<BattleEvent, 'tick'>): void {
  ctx.events.push({ tick: ctx.tick, ...event } as BattleEvent)
}

function living(units: InternalUnit[], team?: TeamId): InternalUnit[] {
  return units.filter((u) => u.alive && (team == null || u.team === team))
}

/** Stable id hash — flanking slots without consuming battle RNG. */
function unitIdHash(id: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function foesOf(unit: InternalUnit, frame: AiFrame): InternalUnit[] {
  return unit.team === 'player' ? frame.enemies : frame.players
}

function bossForAttacker(unit: InternalUnit, frame: AiFrame): InternalUnit | null {
  return unit.team === 'player' ? frame.enemyBoss : frame.playerBoss
}

/** Lone / oversized outliers draw focus fire — not a whole pack of equals. */
function pickBoss(team: InternalUnit[]): InternalUnit | null {
  if (team.length === 0) return null
  // Lone goose / door / custom solo → always a boss fight.
  if (team.length === 1) return team[0]!

  let best = team[0]!
  let sum = 0
  for (const u of team) {
    sum += u.maxHp
    if (u.maxHp > best.maxHp) best = u
  }
  const avg = sum / team.length
  // True tank vs chaff (e.g. one 400-HP door with 80-HP adds) — not 10×240 gorillas.
  if (best.maxHp >= avg * 1.75) return best
  return null
}

function buildAiFrame(ctx: SimContext): AiFrame {
  const players: InternalUnit[] = []
  const enemies: InternalUnit[] = []
  for (const unit of ctx.units) {
    if (!unit.alive) continue
    if (unit.team === 'player') players.push(unit)
    else enemies.push(unit)
  }
  return {
    players,
    enemies,
    playerBoss: pickBoss(players),
    enemyBoss: pickBoss(enemies),
    engagedTargets: new Set(),
  }
}

function nearestEnemy(unit: InternalUnit, units: InternalUnit[]): InternalUnit | null {
  const enemyTeam = unit.team === 'player' ? 'enemy' : 'player'
  let best: InternalUnit | null = null
  let bestD = Infinity
  for (const f of units) {
    if (!f.alive || f.team !== enemyTeam) continue
    const d = dist(unit.x, unit.z, f.x, f.z)
    if (d < bestD) {
      bestD = d
      best = f
    }
  }
  return best
}

/** Fighting style from combat attrs + stable per-id jitter (identical clones diverge). */
function personalityFor(
  kind: string,
  attrs: CombatAttrs,
  h: number,
): Personality {
  const jitter = (h % 17) - 8
  const power = attrs.power + jitter * 0.4
  const speed = attrs.speed - jitter * 0.25
  const grit = attrs.grit + ((h % 7) - 3)
  const chaos = attrs.chaos + ((h % 11) - 5)
  const skirmisher = enemyIsSkirmisher(kind) || speed >= 62
  const brawler = !skirmisher && power >= 56 && speed < 58

  return {
    visionMult: clamp(0.82 + speed * 0.0035, 0.75, 1.25),
    commitTicks: Math.round(
      COMMIT_BASE_TICKS + grit * 0.28 + (brawler ? 8 : 0) - (skirmisher ? 6 : 0),
    ),
    revengeWeight: 1.8 + power * 0.035 + (brawler ? 1.2 : 0),
    bossAppetite: grit >= 58 ? 1.25 : grit < 32 ? 0.45 : 1,
    surpriseChance: clamp(0.035 + chaos * 0.0011, 0.03, 0.18),
    fleeHp: clamp(0.32 - grit * 0.0022 + chaos * 0.0006, 0.1, 0.42),
    brawler,
    skirmisher,
  }
}

function visionRange(unit: InternalUnit, style: Personality): number {
  return (VISION_BASE + unit.attrs.speed * 0.04) * style.visionMult
}

/** Allies/foes in a pocket — drives panic vs courage without global omniscience. */
function localPressure(
  unit: InternalUnit,
  frame: AiFrame,
  radius: number,
): { allies: number; foes: number } {
  const allies = unit.team === 'player' ? frame.players : frame.enemies
  const foes = foesOf(unit, frame)
  let a = 0
  let f = 0
  for (const u of allies) {
    if (u.id === unit.id || !u.alive) continue
    if (dist(unit.x, unit.z, u.x, u.z) <= radius) a++
  }
  for (const u of foes) {
    if (dist(unit.x, unit.z, u.x, u.z) <= radius) f++
  }
  return { allies: a, foes: f }
}

/**
 * Local vision + sticky scrap + revenge + soft anti-pile.
 * Personality (from MeLO attrs) and seeded noise keep fights messy and fun.
 */
function chooseTarget(
  unit: InternalUnit,
  frame: AiFrame,
  rng: SeededRng,
  style: Personality,
): InternalUnit | null {
  const foes = foesOf(unit, frame)
  if (foes.length === 0) return null

  const vision = visionRange(unit, style)
  const boss = bossForAttacker(unit, frame)
  const allies = unit.team === 'player' ? frame.players : frame.enemies

  // Honor commitment if focus still alive and in (slightly stretched) vision
  if (unit.focusTicks > 0 && unit.focusId) {
    const focused = foes.find((f) => f.id === unit.focusId)
    if (focused?.alive) {
      const fd = dist(unit.x, unit.z, focused.x, focused.z)
      if (fd <= vision * 1.35) {
        // Break early only for a juicy execute in melee
        let steal: InternalUnit | null = null
        for (const f of foes) {
          if (f.id === focused.id) continue
          const d = dist(unit.x, unit.z, f.x, f.z)
          if (d > ATTACK_RANGE * 1.15) continue
          if (f.hp / Math.max(1, f.maxHp) < 0.22) {
            steal = f
            break
          }
        }
        if (!steal) return focused
        return steal
      }
    }
  }

  const visible = foes.filter(
    (f) => dist(unit.x, unit.z, f.x, f.z) <= vision,
  )

  // Nothing in sight — march toward nearest globally, short commitment
  if (visible.length === 0) {
    let nearest: InternalUnit | null = null
    let nearestD = Infinity
    for (const f of foes) {
      const d = dist(unit.x, unit.z, f.x, f.z)
      if (d < nearestD) {
        nearestD = d
        nearest = f
      }
    }
    return nearest
  }

  const candidates: InternalUnit[] = []
  const seen = new Set<string>()
  const push = (f: InternalUnit | null | undefined) => {
    if (!f || !f.alive || seen.has(f.id)) return
    if (dist(unit.x, unit.z, f.x, f.z) > vision * 1.05 && f !== boss) return
    seen.add(f.id)
    candidates.push(f)
  }

  let nearest: InternalUnit | null = null
  let nearestD = Infinity
  let woundedInRange: InternalUnit | null = null
  let woundedScore = Infinity
  for (const f of visible) {
    const d = dist(unit.x, unit.z, f.x, f.z)
    if (d < nearestD) {
      nearestD = d
      nearest = f
    }
    if (d <= ATTACK_RANGE * 1.35) {
      const hpRatio = f.hp / Math.max(1, f.maxHp)
      if (hpRatio < woundedScore) {
        woundedScore = hpRatio
        woundedInRange = f
      }
    }
  }
  push(nearest)
  push(woundedInRange)
  if (boss && dist(unit.x, unit.z, boss.x, boss.z) <= vision * 1.2) push(boss)
  if (unit.aggroTicks > 0 && unit.aggroId) {
    push(visible.find((f) => f.id === unit.aggroId))
  }
  for (const id of frame.engagedTargets) {
    push(visible.find((f) => f.id === id))
  }
  for (const f of visible) push(f)

  // Chaos surprise: forget the plan, jump whoever’s closest
  if (nearest && rng.nextFloat() < style.surpriseChance) return nearest

  let best: InternalUnit | null = null
  let bestScore = -Infinity
  for (const f of candidates) {
    const d = dist(unit.x, unit.z, f.x, f.z)
    const hpRatio = f.hp / Math.max(1, f.maxHp)
    let score = -d * (style.skirmisher ? 0.85 : style.brawler ? 1.15 : 1)

    if (d <= ATTACK_RANGE * 1.4) score += (1 - hpRatio) * (style.brawler ? 12 : 9)

    if (frame.engagedTargets.has(f.id)) {
      score += style.brawler ? 2.2 : 1.4
    }

    let pile = 0
    for (const a of allies) {
      if (a.id === unit.id || !a.alive) continue
      if (dist(a.x, a.z, f.x, f.z) <= ATTACK_RANGE * 1.6) pile++
    }
    if (pile >= 2) score -= (pile - 1) * (style.skirmisher ? 3.4 : 2.6)

    if (boss && f.id === boss.id) {
      const scatter = (unit.idHash % 5) * 0.15
      score += (4.2 - scatter) * style.bossAppetite
    }

    if (unit.aggroTicks > 0 && unit.aggroId === f.id) {
      score += style.revengeWeight
    }

    score += (rng.nextFloat() - 0.5) * (1.6 + unit.attrs.chaos * 0.02)

    if (score > bestScore) {
      bestScore = score
      best = f
    }
  }
  return best
}

/** Preferred stand-off: kiters stay near attack edge; tanks walk in. */
function preferredRange(unit: InternalUnit, style: Personality): number {
  if (style.skirmisher) {
    return ATTACK_RANGE * 0.95
  }
  if (style.brawler) return ATTACK_RANGE * 0.22
  if (unit.attrs.speed >= 55) return ATTACK_RANGE * 0.65
  return ATTACK_RANGE * 0.3
}

function isKiter(_unit: InternalUnit, style: Personality): boolean {
  return style.skirmisher
}

/** Side-offset around target from unit id — pile-ons look like a surround. */
function flankAnchor(
  unit: InternalUnit,
  target: InternalUnit,
  radius: number,
): { x: number; z: number } {
  const slots = 12
  const slot = unit.idHash % slots
  const angle = (slot / slots) * Math.PI * 2
  return {
    x: target.x + Math.cos(angle) * radius,
    z: target.z + Math.sin(angle) * radius,
  }
}

function tryStartRetreat(
  ctx: SimContext,
  unit: InternalUnit,
  style: Personality,
  frame: AiFrame,
): boolean {
  if (unit.retreatTicks > 0) return true
  const hpRatio = unit.hp / Math.max(1, unit.maxHp)
  const { allies, foes } = localPressure(unit, frame, 5.5)
  const outnumbered = foes >= allies + 2
  const rattled = unit.moraleShock > 0.45

  // Stubborn brawlers almost never bail; cowards / shocked packs do
  if (style.brawler && unit.attrs.grit >= 50 && !rattled) return false
  if (hpRatio >= style.fleeHp && !outnumbered && !rattled) return false
  if (hpRatio >= 0.55 && unit.attrs.grit >= 55 && !rattled) return false
  if (ctx.tick - unit.lastRetreatTick < 40) return false

  const panic =
    6 +
    (style.fleeHp - hpRatio) * 28 +
    unit.attrs.chaos * 0.05 +
    (outnumbered ? 6 : 0) +
    unit.moraleShock * 10
  unit.retreatTicks = Math.round(clamp(panic, 6, 22))
  unit.lastRetreatTick = ctx.tick
  return true
}

function countAttackersOn(target: InternalUnit, units: InternalUnit[]): number {
  const attackerTeam = target.team === 'player' ? 'enemy' : 'player'
  let n = 0
  for (const u of units) {
    if (!u.alive || u.team !== attackerTeam) continue
    if (dist(u.x, u.z, target.x, target.z) <= ATTACK_RANGE * 1.35) n++
  }
  return n
}

function attackInterval(attrs: CombatAttrs, kind: string): number {
  // Higher speed → shorter cooldown (ticks)
  return Math.max(
    6,
    Math.round(
      (18 - attrs.speed * 0.12) * getCombatProfile(kind).attackIntervalMultiplier,
    ),
  )
}

function moveSpeed(unit: InternalUnit, arenaSpeed: number): number {
  const base = 0.12 + unit.attrs.speed * 0.004
  return base * arenaSpeed * unit.speedMult
}

function computeDamage(
  attacker: InternalUnit,
  target: InternalUnit,
  rng: SeededRng,
  pileOnBonus: number,
  units: InternalUnit[],
): { damage: number; crit: boolean } {
  const pile = countAttackersOn(target, units)
  const pileScale =
    pile >= 2 ? 1 + (pile - 1) * 0.06 * pileOnBonus : 1

  const power = attacker.attrs.power
  const attackerProfile = getCombatProfile(attacker.kind)
  const targetProfile = getCombatProfile(target.kind)
  const gritMit = 1 - clamp(target.attrs.grit * 0.004, 0, 0.35)
  const variance = 0.85 + rng.nextFloat() * 0.3
  const critChance = clamp(attacker.attrs.crit * 0.01, 0, 0.45)
  const crit = rng.chance(critChance)
  const critMult = crit ? 1.65 : 1

  const raw =
    (6 + power * 0.55) *
    variance *
    critMult *
    pileScale *
    gritMit *
    target.damageTakenMult *
    attackerProfile.damageMultiplier *
    targetProfile.damageTakenMultiplier
  return { damage: Math.max(1, Math.round(raw)), crit }
}

function applyHit(
  ctx: SimContext,
  attacker: InternalUnit,
  target: InternalUnit,
  damage: number,
  crit: boolean,
): void {
  target.hp = Math.max(0, target.hp - damage)
  // Revenge memory — remember who just clocked you
  target.aggroId = attacker.id
  target.aggroTicks = Math.max(
    target.aggroTicks,
    28 + Math.round(damage * 0.2) + (crit ? 8 : 0),
  )

  emit(ctx, { type: 'hit', payload: {
    attackerId: attacker.id,
    targetId: target.id,
    damage,
    crit,
    remainingHp: target.hp,
  } })

  if (target.hp <= 0) {
    target.alive = false
    target.hp = 0
    attacker.kOs += 1
    if (attacker.team === 'player' && attacker.isPlayerControlled) {
      ctx.playerKos += 1
    }
    emit(ctx, { type: 'ko', payload: {
      unitId: target.id,
      byUnitId: attacker.id,
      team: target.team,
      name: target.name,
    } })

    // Local morale: nearby allies rattled, nearby foes briefly emboldened
    for (const u of ctx.units) {
      if (!u.alive) continue
      const d = dist(u.x, u.z, target.x, target.z)
      if (d > 7) continue
      if (u.team === target.team && u.id !== target.id) {
        u.moraleShock = Math.min(1, u.moraleShock + 0.28 * (1 - d / 7))
      } else if (u.team === attacker.team) {
        u.moraleShock = Math.max(0, u.moraleShock - 0.12)
      }
    }

    // Killer sticks the landing — refresh commitment briefly
    if (attacker.alive) {
      attacker.focusId = null
      attacker.focusTicks = 0
    }
  }
}

function tryAttack(
  ctx: SimContext,
  attacker: InternalUnit,
  target: InternalUnit,
  force = false,
): boolean {
  if (!attacker.alive || !target.alive) return false
  if (!force && attacker.attackCooldown > 0) return false
  const d = dist(attacker.x, attacker.z, target.x, target.z)
  if (d > ATTACK_RANGE) return false

  emit(ctx, { type: 'attack', payload: {
    attackerId: attacker.id,
    targetId: target.id,
    x: attacker.x,
    z: attacker.z,
  } })

  const { damage, crit } = computeDamage(
    attacker,
    target,
    ctx.rng,
    ctx.pileOnBonus,
    ctx.units,
  )
  applyHit(ctx, attacker, target, damage, crit)
  attacker.attackCooldown = attackInterval(attacker.attrs, attacker.kind)
  return true
}

function moveToward(
  ctx: SimContext,
  unit: InternalUnit,
  tx: number,
  tz: number,
  speedOverride?: number,
): void {
  if (!unit.alive || unit.stunTicks > 0) return
  const half = ctx.arenaSize * 0.5
  const dx = tx - unit.x
  const dz = tz - unit.z
  const d = Math.hypot(dx, dz)
  if (d < 0.05) return

  const speed = speedOverride ?? moveSpeed(unit, ctx.speedMult)
  const step = Math.min(speed, d)
  const fromX = unit.x
  const fromZ = unit.z
  const next = displaceWithObstacles(
    fromX,
    fromZ,
    dx,
    dz,
    step,
    half,
    ctx.obstacles,
  )
  unit.x = next.x
  unit.z = next.z

  const moved = Math.hypot(unit.x - fromX, unit.z - fromZ)
  if (
    moved > 0.02 &&
    ctx.tick - unit.lastMoveEventTick >= MOVE_EVENT_INTERVAL
  ) {
    emit(ctx, { type: 'move', payload: {
      unitId: unit.id,
      x: unit.x,
      z: unit.z,
      fromX,
      fromZ,
    } })
    unit.lastMoveEventTick = ctx.tick
  }
}

const CHAOS_KINDS: ChaosKind[] = ['banana_peel', 'heroic_punch', 'panic']

function runChaos(ctx: SimContext): void {
  // Roll every 10 ticks so ~5% * chaosMult stays funny, not spammy
  if (ctx.tick % 10 !== 0) return

  const alive = living(ctx.units)
  if (alive.length === 0) return

  const avgChaos =
    alive.reduce((s, u) => s + u.attrs.chaos, 0) / alive.length
  const p =
    CHAOS_BASE_CHANCE * ctx.chaosMult * (0.55 + avgChaos / 120)

  if (!ctx.rng.chance(p)) return

  const kind = ctx.rng.pick(CHAOS_KINDS)
  const unit = ctx.rng.pick(alive)

  if (kind === 'banana_peel') {
    unit.stunTicks = Math.max(unit.stunTicks, 12)
    emit(ctx, { type: 'chaos', payload: {
      kind,
      unitId: unit.id,
      message: `${unit.name} yeeted themselves on a banana peel`,
    } })
    return
  }

  if (kind === 'panic') {
    const angle = ctx.rng.nextFloat() * Math.PI * 2
    const flee = 2.5
    // Move before stun — stun would no-op moveToward.
    moveToward(
      ctx,
      unit,
      unit.x + Math.cos(angle) * flee,
      unit.z + Math.sin(angle) * flee,
      moveSpeed(unit, ctx.speedMult) * 2.2,
    )
    unit.stunTicks = Math.max(unit.stunTicks, 8)
    emit(ctx, { type: 'chaos', payload: {
      kind,
      unitId: unit.id,
      message: `${unit.name} had a full existential panic`,
    } })
    return
  }

  // heroic_punch — free crit-ish hit on nearest foe if in extended range
  const foe = nearestEnemy(unit, ctx.units)
  if (!foe) {
    emit(ctx, { type: 'chaos', payload: {
      kind,
      unitId: unit.id,
      message: `${unit.name} windmilled a heroic punch at thin air`,
    } })
    return
  }
  const d = dist(unit.x, unit.z, foe.x, foe.z)
  if (d > ATTACK_RANGE * 2.5) {
    emit(ctx, { type: 'chaos', payload: {
      kind,
      unitId: unit.id,
      targetId: foe.id,
      message: `${unit.name} launched a heroic punch that missed by a mile`,
    } })
    return
  }

  emit(ctx, { type: 'chaos', payload: {
    kind,
    unitId: unit.id,
    targetId: foe.id,
    message: `${unit.name} landed a ridiculous heroic punch`,
  } })
  emit(ctx, { type: 'attack', payload: {
    attackerId: unit.id,
    targetId: foe.id,
    x: unit.x,
    z: unit.z,
  } })
  const bonus = {
    damage: Math.round(
      (10 + unit.attrs.power * 0.9) *
      (1.4 + ctx.rng.nextFloat() * 0.4) *
      getCombatProfile(unit.kind).damageMultiplier *
      getCombatProfile(foe.kind).damageTakenMultiplier,
    ),
    crit: true,
  }
  applyHit(ctx, unit, foe, bonus.damage, bonus.crit)
}

function applyMorale(ctx: SimContext): void {
  if (ctx.moraleApplied) return
  ctx.moraleApplied = true

  // Goose fear: low grit / high wildlifeFear → player speed & taken damage worsen
  if (!ctx.hasGoose) return

  const fear =
    ctx.wildlifeFear >= 0
      ? ctx.wildlifeFear
      : clamp(1 - ctx.avgPlayerGrit / 80, 0, 1)

  // Only bite if grit is low-ish or fear is high
  if (ctx.avgPlayerGrit >= 55 && fear < 0.45) return

  const speedPenalty = clamp(0.12 + fear * 0.25 + (1 - ctx.avgPlayerGrit / 100) * 0.15, 0.1, 0.45)
  const damageTakenMult = 1 + clamp(0.08 + fear * 0.2, 0.05, 0.35)

  for (const u of ctx.units) {
    if (u.team !== 'player') continue
    u.speedMult *= 1 - speedPenalty
    u.damageTakenMult *= damageTakenMult
  }

  emit(ctx, { type: 'morale', payload: {
    team: 'player',
    reason: 'fearOfAnimals: goose presence rattled the clones',
    speedPenalty,
    damageTakenMult,
  } })
}

function aiAct(ctx: SimContext, unit: InternalUnit, frame: AiFrame): void {
  if (!unit.alive) return
  if (unit.stunTicks > 0) {
    unit.stunTicks -= 1
    return
  }
  if (unit.attackCooldown > 0) unit.attackCooldown -= 1

  // Decay short-term memory
  if (unit.focusTicks > 0) unit.focusTicks -= 1
  if (unit.aggroTicks > 0) {
    unit.aggroTicks -= 1
    if (unit.aggroTicks <= 0) unit.aggroId = null
  }
  if (unit.moraleShock > 0) {
    unit.moraleShock = Math.max(0, unit.moraleShock - 0.018)
  }
  if (unit.reactTicks > 0) unit.reactTicks -= 1

  const style = unit.personality
  const prevFocus = unit.focusId
  const target = chooseTarget(unit, frame, ctx.rng, style)
  if (!target) return

  // New scrap → brief hesitation (slow / shocked units freeze longer)
  if (target.id !== prevFocus) {
    const vision = visionRange(unit, style)
    const inSight = dist(unit.x, unit.z, target.x, target.z) <= vision
    if (inSight) {
      const delay =
        REACT_BASE_TICKS +
        Math.round((70 - unit.attrs.speed) * 0.06) +
        Math.round(unit.moraleShock * 5)
      unit.reactTicks = Math.max(unit.reactTicks, Math.max(1, delay))
    }
    unit.focusId = target.id
    const far = dist(unit.x, unit.z, target.x, target.z) > visionRange(unit, style)
    unit.focusTicks = far
      ? Math.round(style.commitTicks * 0.35)
      : style.commitTicks
  } else if (unit.focusTicks <= 0) {
    unit.focusTicks = Math.round(style.commitTicks * 0.45)
  }

  // Cowardice / local panic — kite away from the threat
  if (tryStartRetreat(ctx, unit, style, frame)) {
    if (unit.retreatTicks > 0) {
      unit.retreatTicks -= 1
      const awayX = unit.x + (unit.x - target.x)
      const awayZ = unit.z + (unit.z - target.z)
      moveToward(
        ctx,
        unit,
        awayX,
        awayZ,
        moveSpeed(unit, ctx.speedMult) * 1.35,
      )
      return
    }
  }

  const d = dist(unit.x, unit.z, target.x, target.z)
  const prefer = preferredRange(unit, style)
  const anchor = flankAnchor(unit, target, prefer)

  // Still clocking the threat — close distance but don't swing yet
  if (unit.reactTicks > 0) {
    if (d > ATTACK_RANGE * 0.9) {
      moveToward(
        ctx,
        unit,
        anchor.x,
        anchor.z,
        moveSpeed(unit, ctx.speedMult) * 0.7,
      )
    }
    return
  }

  if (d <= ATTACK_RANGE) {
    frame.engagedTargets.add(target.id)
    tryAttack(ctx, unit, target)
    if (isKiter(unit, style) && d < prefer * 0.7) {
      moveToward(ctx, unit, anchor.x, anchor.z)
    }
    return
  }

  if (d <= ATTACK_RANGE * 1.5) frame.engagedTargets.add(target.id)
  moveToward(ctx, unit, anchor.x, anchor.z)
}

function applyPlayerIntent(ctx: SimContext, intent: PlayerIntent | undefined): void {
  if (!intent) return
  const unit = ctx.units.find((u) => u.id === intent.unitId)
  if (!unit || !unit.alive) return

  unit.isPlayerControlled = true

  if (unit.stunTicks > 0) {
    unit.stunTicks -= 1
    return
  }
  if (unit.attackCooldown > 0) unit.attackCooldown -= 1

  const half = ctx.arenaSize * 0.5
  const dx = intent.dx ?? 0
  const dz = intent.dz ?? 0
  const len = Math.hypot(dx, dz)

  if (len > 0.001) {
    const speed = moveSpeed(unit, ctx.speedMult)
    const fromX = unit.x
    const fromZ = unit.z
    const next = displaceWithObstacles(
      fromX,
      fromZ,
      dx,
      dz,
      speed,
      half,
      ctx.obstacles,
    )
    unit.x = next.x
    unit.z = next.z
    if (
      Math.hypot(unit.x - fromX, unit.z - fromZ) > 0.02 &&
      ctx.tick - unit.lastMoveEventTick >= MOVE_EVENT_INTERVAL
    ) {
      emit(ctx, { type: 'move', payload: {
        unitId: unit.id,
        x: unit.x,
        z: unit.z,
        fromX,
        fromZ,
      } })
      unit.lastMoveEventTick = ctx.tick
    }
  }

  if (intent.attack) {
    const target = nearestEnemy(unit, ctx.units)
    if (target) tryAttack(ctx, unit, target, false)
  }
}

function checkEnd(ctx: SimContext): void {
  let playerCount = 0
  let enemyCount = 0
  let playerHp = 0
  let enemyHp = 0
  for (const unit of ctx.units) {
    if (!unit.alive) continue
    if (unit.team === 'player') {
      playerCount++
      playerHp += unit.hp
    } else {
      enemyCount++
      enemyHp += unit.hp
    }
  }

  if (playerCount === 0 && enemyCount === 0) {
    ctx.done = true
    ctx.winner = 'draw'
  } else if (playerCount === 0) {
    ctx.done = true
    ctx.winner = 'enemy'
  } else if (enemyCount === 0) {
    ctx.done = true
    ctx.winner = 'player'
  } else if (ctx.tick >= ctx.maxTicks) {
    ctx.done = true
    // Whoever has more total HP remaining
    ctx.winner =
      playerHp === enemyHp ? 'draw' : playerHp > enemyHp ? 'player' : 'enemy'
  }

  if (ctx.done && ctx.winner != null) {
    emit(ctx, { type: 'victory', payload: { winner: ctx.winner } })
  }
}

function snapshotUnit(u: InternalUnit): UnitState {
  return {
    id: u.id,
    team: u.team,
    name: u.name,
    hp: u.hp,
    maxHp: u.maxHp,
    x: u.x,
    z: u.z,
    alive: u.alive,
    attrs: { ...u.attrs },
    kind: u.kind,
    squadId: u.squadId,
    kOs: u.kOs,
    isPlayerControlled: u.isPlayerControlled,
  }
}

function snapshotUnits(units: InternalUnit[]): UnitState[] {
  return units.map(snapshotUnit)
}

/** Keep the live public snapshot stable so a tick does not allocate per unit. */
function syncUnitSnapshots(
  snapshots: UnitState[],
  units: InternalUnit[],
): UnitState[] {
  for (let i = 0; i < units.length; i++) {
    const source = units[i]!
    let snapshot = snapshots[i]
    if (!snapshot || snapshot.id !== source.id) {
      snapshot = snapshotUnit(source)
      snapshots[i] = snapshot
      continue
    }

    snapshot.team = source.team
    snapshot.name = source.name
    snapshot.hp = source.hp
    snapshot.maxHp = source.maxHp
    snapshot.x = source.x
    snapshot.z = source.z
    snapshot.alive = source.alive
    snapshot.kind = source.kind
    snapshot.squadId = source.squadId
    snapshot.kOs = source.kOs
    snapshot.isPlayerControlled = source.isPlayerControlled
    snapshot.attrs.power = source.attrs.power
    snapshot.attrs.speed = source.attrs.speed
    snapshot.attrs.stamina = source.attrs.stamina
    snapshot.attrs.grit = source.attrs.grit
    snapshot.attrs.chaos = source.attrs.chaos
    snapshot.attrs.crit = source.attrs.crit
  }
  snapshots.length = units.length
  return snapshots
}

function buildCallouts(ctx: SimContext): { callouts: string[]; mvpUnitId?: string } {
  const callouts: string[] = []
  const all = ctx.units
  const byKos = [...all].sort((a, b) => b.kOs - a.kOs)
  const mvp = byKos[0]
  let mvpUnitId: string | undefined

  if (mvp && mvp.kOs > 0) {
    mvpUnitId = mvp.id
    if (mvp.team === 'enemy') {
      callouts.push(`${mvp.name} yeeted ${mvp.kOs} of you`)
    } else if (mvp.kind === 'clone') {
      callouts.push(
        mvp.kOs >= 3
          ? `${mvp.name} carried`
          : `${mvp.name} punched above their weight (${mvp.kOs} KO${mvp.kOs === 1 ? '' : 's'})`,
      )
    } else {
      callouts.push(`${mvp.name} went nuclear (${mvp.kOs} KOs)`)
    }
  }

  const goose = all.find((u) => u.kind === 'goose' && u.kOs > 0)
  if (goose) {
    callouts.push(`${goose.name} honked ${goose.kOs} clone${goose.kOs === 1 ? '' : 's'} into the shadow realm`)
  }

  const chaosEvents = ctx.events.filter((e) => e.type === 'chaos')
  if (chaosEvents.length >= 3) {
    callouts.push(`Chaos count: ${chaosEvents.length}. Reality filed a complaint.`)
  } else if (chaosEvents.length === 1) {
    const p = chaosEvents[0]!.payload as { message: string }
    callouts.push(p.message)
  }

  if (ctx.winner === 'draw') {
    callouts.push('Nobody won. Everyone is tired.')
  } else if (ctx.winner === 'player') {
    const survivors = living(all, 'player').length
    callouts.push(
      survivors === 1
        ? 'Last clone standing. Main character energy.'
        : `${survivors} clones walked it off.`,
    )
  } else if (ctx.winner === 'enemy') {
    callouts.push('The clones learned a valuable lesson about overconfidence.')
  }

  if (ctx.playerKos > 0) {
    callouts.push(`Player KOs: ${ctx.playerKos}`)
  }

  // Deduplicate while preserving order
  const seen = new Set<string>()
  const unique = callouts.filter((c) => {
    if (seen.has(c)) return false
    seen.add(c)
    return true
  })

  return { callouts: unique.slice(0, 6), mvpUnitId }
}

function buildResult(ctx: SimContext): BattleResult {
  const { callouts, mvpUnitId } = buildCallouts(ctx)
  return {
    winner: ctx.winner ?? 'draw',
    seed: ctx.seed,
    events: ctx.events,
    units: snapshotUnits(ctx.units),
    durationTicks: ctx.tick,
    callouts,
    mvpUnitId,
    playerKos: ctx.playerKos,
    odds: ctx.odds,
  }
}

function weightedPlayerAttrs(waves: readonly { count: number; attrs: CombatAttrs }[]): CombatAttrs {
  const total = Math.max(
    1,
    waves.reduce((sum, wave) => sum + Math.max(0, wave.count), 0),
  )
  const keys: (keyof CombatAttrs)[] = [
    'power',
    'speed',
    'stamina',
    'grit',
    'chaos',
    'crit',
  ]
  const result = {} as CombatAttrs
  for (const key of keys) {
    result[key] =
      waves.reduce(
        (sum, wave) => sum + Math.max(0, wave.count) * wave.attrs[key],
        0,
      ) / total
  }
  return result
}

function resolvePlayerWaves(options: BattleOptions): PlayerWave[] {
  const custom = options.playerWaves?.filter(
    (wave) =>
      wave &&
      typeof wave.id === 'string' &&
      wave.id.length > 0 &&
      typeof wave.name === 'string' &&
      wave.name.trim().length > 0 &&
      Number.isFinite(wave.count) &&
      wave.count > 0,
  )
  if (custom && custom.length > 0) {
    return custom.map((wave) => ({
      ...wave,
      count: Math.max(0, Math.floor(wave.count)),
      name: wave.name.trim(),
      attrs: { ...wave.attrs },
    }))
  }
  return [
    {
      id: 'self',
      name:
        typeof options.playerName === 'string' && options.playerName.trim()
          ? options.playerName.trim()
          : 'Clone',
      count: Math.max(0, Math.floor(options.playerCount)),
      attrs: { ...options.playerAttrs },
    },
  ]
}

function hasCustomPlayerWaves(options: BattleOptions): boolean {
  return Boolean(
    options.playerWaves?.some(
      (wave) =>
        wave &&
        typeof wave.id === 'string' &&
        wave.id.length > 0 &&
        typeof wave.name === 'string' &&
        wave.name.trim().length > 0 &&
        Number.isFinite(wave.count) &&
        wave.count > 0,
    ),
  )
}

function initContext(options: BattleOptions): SimContext {
  const maxTicks = options.maxTicks ?? DEFAULT_MAX_TICKS
  const arenaSize = options.arenaSize ?? DEFAULT_ARENA_SIZE
  const mods = getArenaModifiers(options.arenaId)
  const obstacles = getArenaObstacles(options.arenaId)
  const rng = createSeededRng(options.seed)
  const playerWaves = resolvePlayerWaves(options)
  const usesCustomPlayerWaves = hasCustomPlayerWaves(options)
  const playerAttrs = weightedPlayerAttrs(playerWaves)
  const playerCount = playerWaves.reduce(
    (sum, wave) => sum + Math.max(0, wave.count),
    0,
  )
  const odds = estimateCombatOdds(
    playerAttrs,
    playerCount,
    options.enemies,
  )

  const playerUnits: InternalUnit[] = []
  let playerIdOffset = 0
  for (const wave of playerWaves) {
    const spawned = spawnSide(
      'player',
      'clone',
      wave.name,
      wave.count,
      wave.attrs,
      undefined,
      arenaSize,
      obstacles,
      rng,
      playerIdOffset,
      usesCustomPlayerWaves ? wave.id : undefined,
    )
    playerIdOffset += wave.count
    playerUnits.push(...spawned)
  }

  const enemyUnits: InternalUnit[] = []
  let idOffset = 0
  for (const wave of options.enemies) {
    const spawned = spawnSide(
      'enemy',
      wave.kind,
      wave.name,
      Math.max(0, wave.count),
      wave.attrs,
      wave.hp,
      arenaSize,
      obstacles,
      rng,
      idOffset,
    )
    idOffset += wave.count
    enemyUnits.push(...spawned)
  }

  const units = [...playerUnits, ...enemyUnits]
  const hasGoose = options.enemies.some((e) =>
    enemyTriggersWildlifeFear(e.kind),
  )
  const avgPlayerGrit = playerAttrs.grit
  const wildlifeFear =
    options.wildlifeFear != null
      ? clamp(options.wildlifeFear, 0, 1)
      : -1

  const ctx: SimContext = {
    seed: options.seed,
    rng,
    units,
    events: [],
    tick: 0,
    maxTicks,
    arenaSize,
    arenaId: options.arenaId,
    obstacles,
    speedMult: mods.speedMult,
    chaosMult: mods.chaosMult,
    pileOnBonus: mods.pileOnBonus,
    done: false,
    winner: null,
    odds,
    playerKos: 0,
    moraleApplied: false,
    avgPlayerGrit,
    wildlifeFear,
    hasGoose,
  }

  for (const u of units) {
    emit(ctx, { type: 'spawn', payload: {
      unitId: u.id,
      team: u.team,
      name: u.name,
      kind: u.kind,
      squadId: u.squadId,
      x: u.x,
      z: u.z,
      hp: u.hp,
      maxHp: u.maxHp,
    } })
  }

  applyMorale(ctx)
  return ctx
}

function simTick(ctx: SimContext, playerIntent?: PlayerIntent): void {
  if (ctx.done) return
  ctx.tick += 1

  const controlledId = playerIntent?.unitId

  // Player-controlled unit first (intent overrides AI)
  if (controlledId) {
    applyPlayerIntent(ctx, playerIntent)
  }

  // One AI frame per tick: living lists + boss + pack engage set (no per-unit rebuild)
  const frame = buildAiFrame(ctx)
  // Player-controlled unit still counts as pack glue if they're in the scrap
  if (controlledId) {
    const controlled = ctx.units.find((u) => u.id === controlledId)
    if (controlled?.alive) {
      const foe = nearestEnemy(controlled, ctx.units)
      if (
        foe &&
        dist(controlled.x, controlled.z, foe.x, foe.z) <= ATTACK_RANGE * 1.35
      ) {
        frame.engagedTargets.add(foe.id)
      }
    }
  }

  for (const unit of ctx.units) {
    if (!unit.alive) continue
    if (controlledId && unit.id === controlledId) continue
    aiAct(ctx, unit, frame)
    if (ctx.done) break
  }

  if (!ctx.done) {
    runChaos(ctx)
  }

  checkEnd(ctx)
}

/**
 * Run a full auto-battle to completion.
 * Determinism: same BattleOptions.seed → identical events/outcome
 * (Mulberry32 RNG + id-hash personality/flanking; no Math.random).
 */
export function runBattle(options: BattleOptions): BattleResult {
  const ctx = initContext(options)
  while (!ctx.done) {
    simTick(ctx)
  }
  return buildResult(ctx)
}

/**
 * Live / hybrid battle for take-control mode.
 * AI runs non-controlled units; optional playerIntent overrides one unit.
 */
export function createLiveBattle(options: BattleOptions): LiveBattle {
  const ctx = initContext(options)
  let cachedResult: BattleResult | null = null
  const liveUnits = snapshotUnits(ctx.units)

  const api: LiveBattle = {
    state: {
      tick: ctx.tick,
      units: liveUnits,
      done: ctx.done,
    },
    tick(playerIntent?: PlayerIntent) {
      if (ctx.done) return
      simTick(ctx, playerIntent)
      api.state.tick = ctx.tick
      api.state.units = syncUnitSnapshots(liveUnits, ctx.units)
      api.state.done = ctx.done
      if (ctx.done) {
        cachedResult = buildResult(ctx)
      }
    },
    getEventsSince(index: number) {
      return ctx.events.slice(Math.max(0, index))
    },
    isDone() {
      return ctx.done
    },
    getResult() {
      if (!ctx.done) return null
      if (!cachedResult) cachedResult = buildResult(ctx)
      return cachedResult
    },
  }

  return api
}
