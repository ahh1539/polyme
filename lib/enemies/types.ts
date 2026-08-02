import type { CombatAttrs } from '@/lib/sim/types'

/** Species/body-plan multipliers applied on top of human-scale combat attrs. */
export type CombatProfile = {
  /** Species/body-plan advantage applied to outgoing damage. */
  damageMultiplier: number
  /** Incoming-damage multiplier; lower means harder to hurt. */
  damageTakenMultiplier: number
  /** Attack cooldown multiplier; lower means more frequent attacks. */
  attackIntervalMultiplier: number
  /** Extra pre-fight threat not captured by human-scale attributes. */
  threatMultiplier: number
}

export type EnemyAnimMode = 'legs' | 'hop' | 'lurch' | 'heavy'

export type VoxelPart = {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  roughness?: number
  metalness?: number
}

/** Data-driven voxel silhouette for VoxelEnemyMesh. */
export type EnemyVisual = {
  /** Desired standing height (world units) after blueprint normalization. */
  targetHeight: number
  animMode: EnemyAnimMode
  staticParts: VoxelPart[]
  leftAnchor: [number, number, number]
  rightAnchor: [number, number, number]
  leftParts: VoxelPart[]
  rightParts: VoxelPart[]
}

export type EnemyAiTags = {
  /** Prefer kite / stand-off behavior in the sim. */
  skirmisher?: boolean
  /** Presence triggers wildlife-fear morale on clones. */
  triggersWildlifeFear?: boolean
}

/**
 * Full shipped enemy definition — stats, sim profile, and artwork in one place.
 * Author new enemies as modules under content/enemies/ and register them.
 */
export type EnemyDef = {
  kind: string
  label: string
  emoji: string
  nameTemplate: string
  attrs: CombatAttrs
  hp: number
  /** Suggested starting count when first toggled on in Custom Battle. */
  defaultCount: number
  countMax: number
  /** Omit for 1× defaults. */
  combatProfile?: CombatProfile
  ai?: EnemyAiTags
  visual: EnemyVisual
}
