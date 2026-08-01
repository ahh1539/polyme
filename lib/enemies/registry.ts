import { athlete } from '@/content/enemies/athlete'
import { bear } from '@/content/enemies/bear'
import { bouncer } from '@/content/enemies/bouncer'
import { door } from '@/content/enemies/door'
import { escalator } from '@/content/enemies/escalator'
import { goose } from '@/content/enemies/goose'
import { gorilla } from '@/content/enemies/gorilla'
import { suitcase } from '@/content/enemies/suitcase'
import { toddler } from '@/content/enemies/toddler'
import type { CombatAttrs } from '@/lib/sim/types'
import type { CombatProfile, EnemyDef, EnemyVisual } from './types'
import { DEFAULT_ENEMY_HEIGHT, FALLBACK_ENEMY_VISUAL } from './visual-kit'

/**
 * Explicit registry — add a new enemy by creating content/enemies/<kind>.ts
 * and appending it here.
 */
export const ENEMY_DEFS = [
  gorilla,
  bear,
  goose,
  door,
  athlete,
  escalator,
  bouncer,
  toddler,
  suitcase,
] as const satisfies readonly EnemyDef[]

export type EnemyKindId = (typeof ENEMY_DEFS)[number]['kind']

/** UI/catalog slice derived from EnemyDef (no visuals). */
export type EnemyCatalogEntry = {
  kind: EnemyKindId
  label: string
  emoji: string
  nameTemplate: string
  attrs: CombatAttrs
  hp: number
  defaultCount: number
  countMax: number
}

const BY_KIND: Record<string, (typeof ENEMY_DEFS)[number]> = Object.create(null)
for (const def of ENEMY_DEFS) {
  BY_KIND[def.kind] = def
}

export function getEnemyDef(kind: string): EnemyDef | undefined {
  return Object.hasOwn(BY_KIND, kind) ? BY_KIND[kind] : undefined
}

export function getEnemyVisual(kind: string): EnemyVisual {
  return getEnemyDef(kind)?.visual ?? FALLBACK_ENEMY_VISUAL
}

export function toCatalogEntry(
  def: (typeof ENEMY_DEFS)[number],
): EnemyCatalogEntry {
  return {
    kind: def.kind,
    label: def.label,
    emoji: def.emoji,
    nameTemplate: def.nameTemplate,
    attrs: def.attrs,
    hp: def.hp,
    defaultCount: def.defaultCount,
    countMax: def.countMax,
  }
}

/** Mesh-backed enemy kinds available in Custom Battle. */
export const ENEMY_CATALOG: EnemyCatalogEntry[] = ENEMY_DEFS.map(toCatalogEntry)

export function getEnemyCatalogEntry(
  kind: string,
): EnemyCatalogEntry | undefined {
  const def = Object.hasOwn(BY_KIND, kind) ? BY_KIND[kind] : undefined
  return def ? toCatalogEntry(def) : undefined
}

export const ENEMY_TARGET_HEIGHT: Record<string, number> = Object.create(null)
for (const def of ENEMY_DEFS) {
  ENEMY_TARGET_HEIGHT[def.kind] = def.visual.targetHeight
}

export { DEFAULT_ENEMY_HEIGHT }

const DEFAULT_COMBAT_PROFILE: CombatProfile = {
  damageMultiplier: 1,
  damageTakenMultiplier: 1,
  attackIntervalMultiplier: 1,
  threatMultiplier: 1,
}

export function getEnemyCombatProfile(kind?: string): CombatProfile {
  const profile = kind ? getEnemyDef(kind)?.combatProfile : undefined
  return profile ?? DEFAULT_COMBAT_PROFILE
}

export function enemyTriggersWildlifeFear(kind: string): boolean {
  return getEnemyDef(kind)?.ai?.triggersWildlifeFear === true
}

export function enemyIsSkirmisher(kind: string): boolean {
  return getEnemyDef(kind)?.ai?.skirmisher === true
}
