import type { EnemyDef } from '@/lib/enemies/types'
import {
  RUBBER,
  HARD_SHELL,
  METAL_ACCENT,
  EYE_GLOSS,
} from '@/lib/enemies/visual-kit'

// Small chaos-hazard luggage — rounded shell, a front pocket, and a
// luggage-tag fleck keep it reading as an object, not just a block.
export const suitcase = {
  kind: 'suitcase',
  label: 'Suitcase',
  emoji: '🧳',
  nameTemplate: 'Suitcase #{n}',
  attrs: {
    power: 35,
    speed: 55,
    stamina: 70,
    grit: 60,
    chaos: 75,
    crit: 20,
  },
  hp: 110,
  defaultCount: 1,
  countMax: 25,
  visual: {
    targetHeight: 0.64,
    animMode: 'hop',
    staticParts: [
      {
        pos: [0, 0.33, 0],
        size: [0.62, 0.34, 0.36],
        color: '#264653',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.33, 0.2],
        size: [0.48, 0.22, 0.08],
        color: '#2f5a68',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.33, 0.25],
        size: [0.4, 0.05, 0.03],
        color: '#2a9d8f',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.505, 0],
        size: [0.64, 0.03, 0.38],
        color: '#e9c46a',
        ...METAL_ACCENT,
      },
      {
        pos: [0, 0.585, 0],
        size: [0.26, 0.09, 0.09],
        color: '#e9c46a',
        ...METAL_ACCENT,
      },
      {
        pos: [0.2, 0.5, 0.2],
        size: [0.05, 0.08, 0.02],
        color: '#e63946',
        ...EYE_GLOSS,
      },
    ],
    leftAnchor: [-0.28, 0.09, 0],
    rightAnchor: [0.28, 0.09, 0],
    leftParts: [
      { pos: [0, 0, 0], size: [0.13, 0.13, 0.13], color: '#1a1a1a', ...RUBBER },
      {
        pos: [0, 0.02, 0],
        size: [0.05, 0.05, 0.14],
        color: '#3a3a3a',
        ...METAL_ACCENT,
      },
    ],
    rightParts: [
      { pos: [0, 0, 0], size: [0.13, 0.13, 0.13], color: '#1a1a1a', ...RUBBER },
      {
        pos: [0, 0.02, 0],
        size: [0.05, 0.05, 0.14],
        color: '#3a3a3a',
        ...METAL_ACCENT,
      },
    ],
  },
} as const satisfies EnemyDef
