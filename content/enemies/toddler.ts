import type { EnemyDef } from '@/lib/enemies/types'
import { FUR, FABRIC, RUBBER, EYE_GLOSS } from '@/lib/enemies/visual-kit'

// Tiny, top-heavy proportions — the big head sells "small and chaotic"
// better than shrinking everything uniformly would.
export const toddler = {
  kind: 'toddler',
  label: 'Toddler',
  emoji: '👶',
  nameTemplate: 'Toddler #{n}',
  attrs: {
    power: 22,
    speed: 78,
    stamina: 58,
    grit: 35,
    chaos: 97,
    crit: 12,
  },
  hp: 55,
  defaultCount: 8,
  countMax: 50,
  visual: {
    targetHeight: 0.58,
    animMode: 'hop',
    staticParts: [
      {
        pos: [0, 0.19, 0],
        size: [0.28, 0.13, 0.22],
        color: '#fef6e4',
        ...FABRIC,
      },
      {
        pos: [0, 0.19, 0.12],
        size: [0.05, 0.05, 0.02],
        color: '#ffd166',
        ...FABRIC,
      },
      {
        pos: [0, 0.305, 0],
        size: [0.27, 0.11, 0.23],
        color: '#ff6b6b',
        ...FABRIC,
      },
      {
        pos: [0, 0.355, 0.13],
        size: [0.13, 0.06, 0.03],
        color: '#ffffff',
        ...FABRIC,
      },
      { pos: [0, 0.46, 0], size: [0.27, 0.2, 0.25], color: '#f6e0c8', ...FUR },
      {
        pos: [-0.055, 0.49, 0.12],
        size: [0.045, 0.045, 0.03],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0.055, 0.49, 0.12],
        size: [0.045, 0.045, 0.03],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0, 0.42, 0.13],
        size: [0.06, 0.04, 0.03],
        color: '#ff8fa3',
        ...RUBBER,
      },
      {
        pos: [-0.07, 0.565, -0.03],
        size: [0.05, 0.06, 0.05],
        color: '#c99a4b',
        ...FUR,
      },
      {
        pos: [0.06, 0.57, 0.02],
        size: [0.045, 0.055, 0.045],
        color: '#c99a4b',
        ...FUR,
      },
    ],
    leftAnchor: [-0.1, 0.09, 0],
    rightAnchor: [0.1, 0.09, 0],
    leftParts: [
      {
        pos: [0, 0, 0.01],
        size: [0.12, 0.14, 0.14],
        color: '#4cc9f0',
        ...FABRIC,
      },
    ],
    rightParts: [
      {
        pos: [0, 0, 0.01],
        size: [0.12, 0.14, 0.14],
        color: '#4cc9f0',
        ...FABRIC,
      },
    ],
  },
} as const satisfies EnemyDef
