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

export { avatarToMeshParams } from './mesh';
