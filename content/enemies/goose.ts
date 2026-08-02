import type { EnemyDef } from '@/lib/enemies/types'
import { FUR, RUBBER, HARD_SHELL, EYE_GLOSS } from '@/lib/enemies/visual-kit'

// Small but furious — hiss-forward posture, chaos-comedy not horror.
export const goose = {
  kind: 'goose',
  label: 'Goose',
  emoji: '🪿',
  nameTemplate: 'Goose #{n}',
  attrs: {
    power: 48,
    speed: 72,
    stamina: 92,
    grit: 96,
    chaos: 99,
    crit: 38,
  },
  hp: 220,
  defaultCount: 1,
  countMax: 20,
  ai: {
    skirmisher: true,
    triggersWildlifeFear: true,
  },
  visual: {
    targetHeight: 0.82,
    animMode: 'hop',
    staticParts: [
      {
        pos: [0, 0.3, -0.03],
        size: [0.36, 0.34, 0.5],
        color: '#f5f5f5',
        ...FUR,
      },
      {
        pos: [0, 0.28, -0.28],
        size: [0.14, 0.12, 0.14],
        color: '#ececec',
        ...FUR,
      },
      {
        pos: [-0.19, 0.32, -0.02],
        size: [0.08, 0.24, 0.34],
        color: '#e8e8e8',
        ...FUR,
      },
      {
        pos: [0.19, 0.32, -0.02],
        size: [0.08, 0.24, 0.34],
        color: '#e8e8e8',
        ...FUR,
      },
      {
        pos: [0, 0.46, 0.14],
        size: [0.16, 0.22, 0.16],
        color: '#f8f8f8',
        ...FUR,
      },
      {
        pos: [0, 0.62, 0.3],
        size: [0.15, 0.22, 0.15],
        color: '#f8f8f8',
        ...FUR,
      },
      {
        pos: [0, 0.72, 0.42],
        size: [0.22, 0.2, 0.22],
        color: '#ffffff',
        ...FUR,
      },
      {
        pos: [-0.06, 0.74, 0.51],
        size: [0.045, 0.045, 0.03],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0.06, 0.74, 0.51],
        size: [0.045, 0.045, 0.03],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0, 0.7, 0.56],
        size: [0.11, 0.07, 0.22],
        color: '#f4a261',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.655, 0.58],
        size: [0.09, 0.05, 0.18],
        color: '#e76f51',
        ...HARD_SHELL,
      },
    ],
    leftAnchor: [-0.1, 0.13, 0],
    rightAnchor: [0.1, 0.13, 0],
    leftParts: [
      {
        pos: [0, 0, 0.02],
        size: [0.08, 0.16, 0.09],
        color: '#e9c46a',
        ...RUBBER,
      },
      {
        pos: [0, -0.09, 0.05],
        size: [0.12, 0.03, 0.14],
        color: '#d99a2b',
        ...RUBBER,
      },
    ],
    rightParts: [
      {
        pos: [0, 0, 0.02],
        size: [0.08, 0.16, 0.09],
        color: '#e9c46a',
        ...RUBBER,
      },
      {
        pos: [0, -0.09, 0.05],
        size: [0.12, 0.03, 0.14],
        color: '#d99a2b',
        ...RUBBER,
      },
    ],
  },
} as const satisfies EnemyDef
