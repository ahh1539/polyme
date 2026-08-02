export type {
  CombatProfile,
  EnemyAiTags,
  EnemyAnimMode,
  EnemyDef,
  EnemyVisual,
  VoxelPart,
} from './types'

export {
  DEFAULT_ENEMY_HEIGHT,
  FABRIC,
  FALLBACK_ENEMY_VISUAL,
  FUR,
  HARD_SHELL,
  EYE_GLOSS,
  getEnemyVisualRawHeight,
  getEnemyVisualScale,
  METAL_ACCENT,
  RUBBER,
} from './visual-kit'

export {
  ENEMY_CATALOG,
  ENEMY_DEFS,
  ENEMY_TARGET_HEIGHT,
  enemyIsSkirmisher,
  enemyTriggersWildlifeFear,
  getEnemyCatalogEntry,
  getEnemyCombatProfile,
  getEnemyDef,
  getEnemyVisual,
  toCatalogEntry,
  type EnemyCatalogEntry,
  type EnemyKindId,
} from './registry'
