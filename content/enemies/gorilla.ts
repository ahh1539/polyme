import type { EnemyDef } from '@/lib/enemies/types'
import { FUR, RUBBER, HARD_SHELL, EYE_GLOSS } from '@/lib/enemies/visual-kit'

// Bulk over height: a lighter silverback chest patch and real brow/jaw
// detail sell "big and powerful" without towering over the door/bear.
// Arms hang static at the sides; the short legs do the walk-swing —
// keeps animMode: 'legs' unchanged (no battle-cadence side effects).
export const gorilla = {
  kind: 'gorilla',
  label: 'Gorilla',
  emoji: '🦍',
  nameTemplate: 'Gorilla #{n}',
  attrs: {
    power: 100,
    speed: 56,
    stamina: 98,
    grit: 98,
    chaos: 24,
    crit: 42,
  },
  hp: 340,
  defaultCount: 5,
  countMax: 50,
  combatProfile: {
    damageMultiplier: 1.6,
    damageTakenMultiplier: 0.75,
    attackIntervalMultiplier: 0.9,
    threatMultiplier: 1.7,
  },
  visual: {
    targetHeight: 1.45,
    animMode: 'legs',
    staticParts: [
      {
        pos: [0, 0.75, 0.02],
        size: [1.05, 0.85, 0.8],
        color: '#5c3a21',
        ...FUR,
      },
      {
        pos: [0, 0.35, 0.1],
        size: [0.68, 0.32, 0.58],
        color: '#4a2f18',
        ...FUR,
      },
      {
        pos: [0, 0.85, 0.38],
        size: [0.55, 0.42, 0.06],
        color: '#8a6a45',
        ...FUR,
      },
      {
        pos: [-0.58, 0.68, 0.05],
        size: [0.3, 0.72, 0.3],
        color: '#4a2f18',
        ...FUR,
      },
      {
        pos: [-0.58, 0.22, 0.14],
        size: [0.32, 0.22, 0.34],
        color: '#3d2814',
        ...FUR,
      },
      {
        pos: [0.58, 0.68, 0.05],
        size: [0.3, 0.72, 0.3],
        color: '#4a2f18',
        ...FUR,
      },
      {
        pos: [0.58, 0.22, 0.14],
        size: [0.32, 0.22, 0.34],
        color: '#3d2814',
        ...FUR,
      },
      {
        pos: [0, 1.26, 0.14],
        size: [0.46, 0.4, 0.44],
        color: '#6b4423',
        ...FUR,
      },
      {
        pos: [0, 1.42, 0.34],
        size: [0.36, 0.08, 0.1],
        color: '#4a2f18',
        ...FUR,
      },
      {
        pos: [-0.11, 1.34, 0.35],
        size: [0.07, 0.06, 0.03],
        color: '#e8d9b5',
        ...HARD_SHELL,
      },
      {
        pos: [-0.11, 1.34, 0.365],
        size: [0.03, 0.03, 0.015],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0.11, 1.34, 0.35],
        size: [0.07, 0.06, 0.03],
        color: '#e8d9b5',
        ...HARD_SHELL,
      },
      {
        pos: [0.11, 1.34, 0.365],
        size: [0.03, 0.03, 0.015],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0, 1.1, 0.38],
        size: [0.3, 0.16, 0.22],
        color: '#3d2814',
        ...FUR,
      },
      {
        pos: [0, 1.16, 0.47],
        size: [0.1, 0.05, 0.04],
        color: '#2a1a0d',
        ...FUR,
      },
      {
        pos: [-0.24, 1.3, 0.1],
        size: [0.08, 0.14, 0.08],
        color: '#5c3a21',
        ...FUR,
      },
      {
        pos: [0.24, 1.3, 0.1],
        size: [0.08, 0.14, 0.08],
        color: '#5c3a21',
        ...FUR,
      },
    ],
    leftAnchor: [-0.2, 0.38, 0],
    rightAnchor: [0.2, 0.38, 0],
    leftParts: [
      {
        pos: [0, -0.14, 0.02],
        size: [0.26, 0.32, 0.28],
        color: '#4a2f18',
        ...FUR,
      },
      {
        pos: [0, -0.32, 0.1],
        size: [0.28, 0.1, 0.3],
        color: '#3d2814',
        ...RUBBER,
      },
    ],
    rightParts: [
      {
        pos: [0, -0.14, 0.02],
        size: [0.26, 0.32, 0.28],
        color: '#4a2f18',
        ...FUR,
      },
      {
        pos: [0, -0.32, 0.1],
        size: [0.28, 0.1, 0.3],
        color: '#3d2814',
        ...RUBBER,
      },
    ],
  },
} as const satisfies EnemyDef
