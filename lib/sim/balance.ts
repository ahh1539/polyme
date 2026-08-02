import type { CombatAttrs, EnemyWave } from './types'
import { getEnemyCombatProfile, type CombatProfile } from '@/lib/enemies'

export type { CombatProfile }

const BASE_HP = 100
const STAMINA_HP_SCALE = 1.2
/** HP is a durability multiplier, with a soft floor and ceiling for chaff/bosses. */
const HP_THREAT_EXPONENT = 1.6

export function getCombatProfile(kind?: string): CombatProfile {
  return getEnemyCombatProfile(kind)
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

/** Attribute contribution shared by battle odds and MeLO-adjacent readouts. */
export function combatAttributePower(attrs: CombatAttrs): number {
  return (
    attrs.power * 1.4 +
    attrs.speed * 0.7 +
    attrs.stamina * 0.8 +
    attrs.grit * 0.9 +
    attrs.crit * 0.6 +
    attrs.chaos * 0.25
  )
}

/**
 * Convert an optional HP override into a threat score. Most units sit near
 * stamina-derived HP; boss-sized overrides such as the bear should count.
 * The optional kind applies species-level advantages such as gorilla strength.
 */
export function combatThreat(
  attrs: CombatAttrs,
  hpOverride?: number,
  kind?: string,
): number {
  const expectedHp = BASE_HP + attrs.stamina * STAMINA_HP_SCALE
  const durability = hpOverride != null && hpOverride > 0
    ? hpOverride / expectedHp
    : 1
  const hpFactor = Math.pow(clamp(durability, 0.35, 6), HP_THREAT_EXPONENT)
  return combatAttributePower(attrs) * hpFactor * getCombatProfile(kind).threatMultiplier
}

/** Soft logistic odds used by both the sim result and the battle HUD. */
export function estimateCombatOdds(
  playerAttrs: CombatAttrs,
  playerCount: number,
  enemies: EnemyWave[],
): number {
  // Numbers advantage is super-linear in the sim (focus fire / pile-ons);
  // mirror that so the HUD does not sit flat across a total outcome flip.
  const countFactor = Math.pow(Math.max(1, playerCount), 1.25)
  const playerTotal =
    combatThreat(playerAttrs, undefined, 'clone') * countFactor
  let enemyTotal = 0
  for (const wave of enemies) {
    enemyTotal +=
      combatThreat(wave.attrs, wave.hp, wave.kind) * Math.max(0, wave.count)
  }
  if (playerTotal + enemyTotal <= 0) return 0.5
  const ratio = playerTotal / (playerTotal + enemyTotal)
  const centered = (ratio - 0.5) * 9
  const odds = 1 / (1 + Math.exp(-centered))
  return clamp(odds, 0.02, 0.98)
}
