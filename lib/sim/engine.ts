import { getArenaModifiers } from './arena-modifiers'
import { createSeededRng, type SeededRng } from './seeded-rng'
import type {
  ArenaId,
  BattleEvent,
  BattleOptions,
  BattleResult,
  ChaosKind,
  CombatAttrs,
  EnemyWave,
  LiveBattle,
  PlayerIntent,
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

type InternalUnit = UnitState & {
  lastMoveEventTick: number
  attackCooldown: number
  stunTicks: number
  speedMult: number
  damageTakenMult: number
  /** Brief cowardice flee remaining (ticks). */
  retreatTicks: number
  /** Tick when last retreat started — prevents flee spam. */
  lastRetreatTick: number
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

function teamPower(attrs: CombatAttrs): number {
  return (
    attrs.power * 1.4 +
    attrs.speed * 0.7 +
    attrs.stamina * 0.8 +
    attrs.grit * 0.9 +
    attrs.crit * 0.6 +
    attrs.chaos * 0.25
  )
}

function unitMaxHp(attrs: CombatAttrs, override?: number): number {
  if (override != null && override > 0) return override
  return Math.round(BASE_HP + attrs.stamina * STAMINA_HP_SCALE)
}

function precomputeOdds(
  playerAttrs: CombatAttrs,
  playerCount: number,
  enemies: EnemyWave[],
): number {
  const playerTotal = teamPower(playerAttrs) * Math.max(1, playerCount)
  let enemyTotal = 0
  for (const wave of enemies) {
    enemyTotal += teamPower(wave.attrs) * Math.max(0, wave.count)
  }
  if (playerTotal + enemyTotal <= 0) return 0.5
  // Soft logistic so extremes stay in ~0.05–0.95
  const ratio = playerTotal / (playerTotal + enemyTotal)
  const centered = (ratio - 0.5) * 4
  const odds = 1 / (1 + Math.exp(-centered))
  return clamp(odds, 0.02, 0.98)
}

function spawnSide(
  team: TeamId,
  kind: string,
  namePrefix: string,
  count: number,
  attrs: CombatAttrs,
  hp: number | undefined,
  arenaSize: number,
  rng: SeededRng,
  idStart: number,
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
    const x = sideX + (col - (cols - 1) / 2) * spacing * 0.35 + jitterX
    const z = (row - (Math.ceil(count / cols) - 1) / 2) * spacing + jitterZ
    const maxHp = unitMaxHp(attrs, hp)
    const num = i + 1
    units.push({
      id: `${team}-${kind}-${idStart + i}`,
      team,
      name: count === 1 ? namePrefix : `${namePrefix} #${num}`,
      hp: maxHp,
      maxHp,
      x: clamp(x, -half + 0.5, half - 0.5),
      z: clamp(z, -half + 0.5, half - 0.5),
      alive: true,
      attrs: { ...attrs },
      kind,
      kOs: 0,
      isPlayerControlled: false,
      lastMoveEventTick: -MOVE_EVENT_INTERVAL,
      attackCooldown: 0,
      stunTicks: 0,
      speedMult: 1,
      damageTakenMult: 1,
      retreatTicks: 0,
      lastRetreatTick: -999,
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

/** Lone / oversized units (goose, door, tank) get focus fire. */
function pickBoss(team: InternalUnit[]): InternalUnit | null {
  if (team.length === 0) return null
  if (team.length === 1) return team[0]!
  let best = team[0]!
  let sum = 0
  for (const u of team) {
    sum += u.maxHp
    if (u.maxHp > best.maxHp) best = u
  }
  const avg = sum / team.length
  if (best.maxHp >= avg * 1.75 || best.maxHp >= 200) return best
  return null
}

function buildAiFrame(ctx: SimContext): AiFrame {
  const players = living(ctx.units, 'player')
  const enemies = living(ctx.units, 'enemy')
  return {
    players,
    enemies,
    playerBoss: pickBoss(players),
    enemyBoss: pickBoss(enemies),
    engagedTargets: new Set(),
  }
}

function nearestEnemy(unit: InternalUnit, units: InternalUnit[]): InternalUnit | null {
  const foes = living(units, unit.team === 'player' ? 'enemy' : 'player')
  let best: InternalUnit | null = null
  let bestD = Infinity
  for (const f of foes) {
    const d = dist(unit.x, unit.z, f.x, f.z)
    if (d < bestD) {
      bestD = d
      best = f
    }
  }
  return best
}

/**
 * Score targets: finish low-HP in range, join ally pile-ons, focus bosses.
 * Caps foe scans when teams get large (sample nearest + boss + engaged).
 */
function chooseTarget(
  unit: InternalUnit,
  frame: AiFrame,
): InternalUnit | null {
  const foes = foesOf(unit, frame)
  if (foes.length === 0) return null

  const boss = bossForAttacker(unit, frame)
  const candidates: InternalUnit[] = []
  const seen = new Set<string>()

  const push = (f: InternalUnit | null | undefined) => {
    if (!f || !f.alive || seen.has(f.id)) return
    seen.add(f.id)
    candidates.push(f)
  }

  // Always consider nearest + in-range wounded (one O(n) pass)
  let nearest: InternalUnit | null = null
  let nearestD = Infinity
  let woundedInRange: InternalUnit | null = null
  let woundedScore = Infinity
  for (const f of foes) {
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
  push(boss)

  // Pack assist: foes allies are already punching
  for (const id of frame.engagedTargets) {
    const f = foes.find((x) => x.id === id)
    push(f)
  }

  // Extra nearest samples when many foes (cheap surround awareness)
  if (foes.length > 14) {
    const stride = Math.max(1, Math.floor(foes.length / 6))
    const offset = unitIdHash(unit.id) % stride
    for (let i = offset; i < foes.length; i += stride) {
      push(foes[i])
    }
  } else {
    for (const f of foes) push(f)
  }

  let best: InternalUnit | null = null
  let bestScore = -Infinity
  for (const f of candidates) {
    const d = dist(unit.x, unit.z, f.x, f.z)
    const hpRatio = f.hp / Math.max(1, f.maxHp)
    let score = -d

    // Prefer executing low-HP targets already in/near melee
    if (d <= ATTACK_RANGE * 1.4) score += (1 - hpRatio) * 10

    // Bandwagon: allies already committed to this target
    if (frame.engagedTargets.has(f.id)) score += 4

    // Boss focus with tiny per-unit scatter so clones don't all lock identically
    if (boss && f.id === boss.id) {
      const scatter = (unitIdHash(unit.id) % 5) * 0.15
      score += 5.2 - scatter
    }

    if (score > bestScore) {
      bestScore = score
      best = f
    }
  }
  return best
}

/** Preferred stand-off: kiters stay near attack edge; tanks walk in. */
function preferredRange(unit: InternalUnit): number {
  const spd = unit.attrs.speed
  if (unit.kind === 'goose' || unit.kind === 'athlete' || spd >= 70) {
    return ATTACK_RANGE * 0.95
  }
  if (spd >= 55) return ATTACK_RANGE * 0.65
  return ATTACK_RANGE * 0.3
}

function isKiter(unit: InternalUnit): boolean {
  return (
    unit.kind === 'goose' ||
    unit.kind === 'athlete' ||
    unit.attrs.speed >= 70
  )
}

/** Side-offset around target from unit id — pile-ons look like a surround. */
function flankAnchor(
  unit: InternalUnit,
  target: InternalUnit,
  radius: number,
): { x: number; z: number } {
  const slots = 12
  const slot = unitIdHash(unit.id) % slots
  const angle = (slot / slots) * Math.PI * 2
  return {
    x: target.x + Math.cos(angle) * radius,
    z: target.z + Math.sin(angle) * radius,
  }
}

function tryStartRetreat(ctx: SimContext, unit: InternalUnit): boolean {
  if (unit.retreatTicks > 0) return true
  const hpRatio = unit.hp / Math.max(1, unit.maxHp)
  // Low grit + critical HP → brief chaos/cowardice scamper (readable + funny)
  if (hpRatio >= 0.25 || unit.attrs.grit >= 40) return false
  if (ctx.tick - unit.lastRetreatTick < 48) return false
  unit.retreatTicks = Math.round(
    8 + (40 - unit.attrs.grit) * 0.3 + unit.attrs.chaos * 0.04,
  )
  unit.lastRetreatTick = ctx.tick
  return true
}

function countAttackersOn(target: InternalUnit, units: InternalUnit[]): number {
  let n = 0
  for (const u of living(units, target.team === 'player' ? 'enemy' : 'player')) {
    if (dist(u.x, u.z, target.x, target.z) <= ATTACK_RANGE * 1.35) n++
  }
  return n
}

function attackInterval(attrs: CombatAttrs): number {
  // Higher speed → shorter cooldown (ticks)
  return Math.max(6, Math.round(18 - attrs.speed * 0.12))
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
  const gritMit = 1 - clamp(target.attrs.grit * 0.004, 0, 0.35)
  const variance = 0.85 + rng.nextFloat() * 0.3
  const critChance = clamp(attacker.attrs.crit * 0.01, 0, 0.45)
  const crit = rng.chance(critChance)
  const critMult = crit ? 1.65 : 1

  const raw =
    (6 + power * 0.55) * variance * critMult * pileScale * gritMit * target.damageTakenMult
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
  attacker.attackCooldown = attackInterval(attacker.attrs)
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
  unit.x = clamp(unit.x + (dx / d) * step, -half + 0.4, half - 0.4)
  unit.z = clamp(unit.z + (dz / d) * step, -half + 0.4, half - 0.4)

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
    unit.stunTicks = Math.max(unit.stunTicks, 8)
    const angle = ctx.rng.nextFloat() * Math.PI * 2
    const flee = 2.5
    moveToward(
      ctx,
      unit,
      unit.x + Math.cos(angle) * flee,
      unit.z + Math.sin(angle) * flee,
      moveSpeed(unit, ctx.speedMult) * 2.2,
    )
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
      (10 + unit.attrs.power * 0.9) * (1.4 + ctx.rng.nextFloat() * 0.4),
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

  const target = chooseTarget(unit, frame)
  if (!target) return

  // Cowardice / chaos grit-check: briefly kite away from threat
  if (tryStartRetreat(ctx, unit)) {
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
  const prefer = preferredRange(unit)
  const anchor = flankAnchor(unit, target, prefer)

  if (d <= ATTACK_RANGE) {
    frame.engagedTargets.add(target.id)
    tryAttack(ctx, unit, target)
    // Kiters (goose / athletes) strafe back to preferred spacing after a swing
    if (isKiter(unit) && d < prefer * 0.7) {
      moveToward(ctx, unit, anchor.x, anchor.z)
    }
    return
  }

  // Closing in via flank slot (surround). Mark pack-assist only when nearly in melee.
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
    const nx = dx / len
    const nz = dz / len
    const fromX = unit.x
    const fromZ = unit.z
    unit.x = clamp(unit.x + nx * speed, -half + 0.4, half - 0.4)
    unit.z = clamp(unit.z + nz * speed, -half + 0.4, half - 0.4)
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
  const players = living(ctx.units, 'player')
  const enemies = living(ctx.units, 'enemy')
  if (players.length === 0 && enemies.length === 0) {
    ctx.done = true
    ctx.winner = 'draw'
  } else if (players.length === 0) {
    ctx.done = true
    ctx.winner = 'enemy'
  } else if (enemies.length === 0) {
    ctx.done = true
    ctx.winner = 'player'
  } else if (ctx.tick >= ctx.maxTicks) {
    ctx.done = true
    // Whoever has more total HP remaining
    const pHp = players.reduce((s, u) => s + u.hp, 0)
    const eHp = enemies.reduce((s, u) => s + u.hp, 0)
    ctx.winner = pHp === eHp ? 'draw' : pHp > eHp ? 'player' : 'enemy'
  }

  if (ctx.done && ctx.winner != null) {
    emit(ctx, { type: 'victory', payload: { winner: ctx.winner } })
  }
}

function snapshotUnits(units: InternalUnit[]): UnitState[] {
  return units.map((u) => ({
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
    kOs: u.kOs,
    isPlayerControlled: u.isPlayerControlled,
  }))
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

function initContext(options: BattleOptions): SimContext {
  const maxTicks = options.maxTicks ?? DEFAULT_MAX_TICKS
  const arenaSize = options.arenaSize ?? DEFAULT_ARENA_SIZE
  const mods = getArenaModifiers(options.arenaId)
  const rng = createSeededRng(options.seed)
  const odds = precomputeOdds(
    options.playerAttrs,
    options.playerCount,
    options.enemies,
  )

  const playerUnits = spawnSide(
    'player',
    'clone',
    'Clone',
    Math.max(0, options.playerCount),
    options.playerAttrs,
    undefined,
    arenaSize,
    rng,
    0,
  )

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
      rng,
      idOffset,
    )
    idOffset += wave.count
    enemyUnits.push(...spawned)
  }

  const units = [...playerUnits, ...enemyUnits]
  const hasGoose = options.enemies.some((e) => e.kind === 'goose')
  const avgPlayerGrit = options.playerAttrs.grit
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
 * Determinism: same BattleOptions.seed → identical events/outcome (Mulberry32 RNG + id-hash flanking; no Math.random).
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

  const api: LiveBattle = {
    state: {
      tick: ctx.tick,
      units: snapshotUnits(ctx.units),
      done: ctx.done,
    },
    tick(playerIntent?: PlayerIntent) {
      if (ctx.done) return
      simTick(ctx, playerIntent)
      api.state.tick = ctx.tick
      api.state.units = snapshotUnits(ctx.units)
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
