import type { EnemyVisual, VoxelPart } from './types'

/** Shared material presets for enemy voxel parts. */
export const FUR = { roughness: 0.6, metalness: 0 } as const
export const FABRIC = { roughness: 0.5, metalness: 0 } as const
export const RUBBER = { roughness: 0.75, metalness: 0 } as const
export const HARD_SHELL = { roughness: 0.45, metalness: 0 } as const
/** Modest metalness — battle arena has no IBL. */
export const METAL_ACCENT = { roughness: 0.35, metalness: 0.25 } as const
export const EYE_GLOSS = { roughness: 0.28, metalness: 0 } as const

export const DEFAULT_ENEMY_HEIGHT = 1.08

/** Unrecognized kind — sized to DEFAULT_ENEMY_HEIGHT. */
export const FALLBACK_ENEMY_VISUAL: EnemyVisual = {
  targetHeight: DEFAULT_ENEMY_HEIGHT,
  animMode: 'legs',
  staticParts: [
    { pos: [0, 0.49, 0], size: [0.52, 0.67, 0.38], color: '#c1121f', ...FABRIC },
    { pos: [0, 0.94, 0], size: [0.36, 0.29, 0.32], color: '#e63946', ...FUR },
    { pos: [-0.1, 0.965, 0.18], size: [0.08, 0.08, 0.04], color: '#1a1a1a', ...EYE_GLOSS },
    { pos: [0.1, 0.965, 0.18], size: [0.08, 0.08, 0.04], color: '#1a1a1a', ...EYE_GLOSS },
  ],
  leftAnchor: [-0.28, 0.4, 0],
  rightAnchor: [0.28, 0.4, 0],
  leftParts: [
    { pos: [0, -0.13, 0], size: [0.14, 0.36, 0.14], color: '#9b2226', ...FABRIC },
  ],
  rightParts: [
    { pos: [0, -0.13, 0], size: [0.14, 0.36, 0.14], color: '#9b2226', ...FABRIC },
  ],
}

export type { VoxelPart }
