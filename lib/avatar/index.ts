export type {
  AdvancedStats,
  AvatarConfig,
  BodyType,
  Build,
  CharacterBrief,
  CombatAttrs,
  DominantHand,
  Fitness,
  HairStyle,
  MeLOResult,
  MeshParams,
  QuickStats,
  Trait,
} from './types';

export {
  defaultAvatarConfig,
  defaultQuickStats,
  randomizeAvatarConfig,
  OUTFIT_COLORS,
  TRAITS,
} from './defaults';

export {
  computeCombatAttrs,
  computeMeLO,
  deriveAdvancedFromQuick,
  estimateMeLOFromCombatAttrs,
  resolveAdvanced,
} from './melo';

export {
  AVATAR_MAX_HEIGHT_CM,
  AVATAR_MIN_HEIGHT_CM,
  AVATAR_REFERENCE_HEIGHT_CM,
  avatarToMeshParams,
} from './mesh';
