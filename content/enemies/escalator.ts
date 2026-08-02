import type { EnemyDef } from '@/lib/enemies/types'
import {
  FABRIC,
  RUBBER,
  HARD_SHELL,
  METAL_ACCENT,
} from '@/lib/enemies/visual-kit'

// Mechanical wedge / steps — hazard stripes and a motor housing sell
// "moving machinery," not just a gray ramp.
export const escalator = {
  kind: 'escalator',
  label: 'Escalator',
  emoji: '📶',
  nameTemplate: 'Escalator #{n}',
  attrs: {
    power: 55,
    speed: 12,
    stamina: 100,
    grit: 95,
    chaos: 40,
    crit: 10,
  },
  hp: 420,
  defaultCount: 1,
  countMax: 5,
  visual: {
    targetHeight: 1.4,
    animMode: 'lurch',
    staticParts: [
      {
        pos: [0, 0.18, -0.55],
        size: [1.35, 0.28, 0.45],
        color: '#8a8a8a',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.42, -0.2],
        size: [1.35, 0.28, 0.45],
        color: '#777777',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.66, 0.15],
        size: [1.35, 0.28, 0.45],
        color: '#666666',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.9, 0.5],
        size: [1.35, 0.28, 0.45],
        color: '#555555',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.335, -0.325],
        size: [1.3, 0.03, 0.06],
        color: '#ffd400',
        ...FABRIC,
      },
      {
        pos: [0, 0.575, 0.025],
        size: [1.3, 0.03, 0.06],
        color: '#ffd400',
        ...FABRIC,
      },
      {
        pos: [0, 0.815, 0.375],
        size: [1.3, 0.03, 0.06],
        color: '#ffd400',
        ...FABRIC,
      },
      {
        pos: [-0.72, 0.68, 0],
        size: [0.1, 1.35, 1.5],
        color: '#333333',
        ...HARD_SHELL,
      },
      {
        pos: [0.72, 0.68, 0],
        size: [0.1, 1.35, 1.5],
        color: '#333333',
        ...HARD_SHELL,
      },
      {
        pos: [-0.72, 1.36, 0],
        size: [0.12, 0.1, 1.5],
        color: '#222222',
        ...RUBBER,
      },
      {
        pos: [0.72, 1.36, 0],
        size: [0.12, 0.1, 1.5],
        color: '#222222',
        ...RUBBER,
      },
      {
        pos: [-0.72, 1.4, 0.7],
        size: [0.14, 0.08, 0.14],
        color: '#1a1a1a',
        ...RUBBER,
      },
      {
        pos: [0.72, 1.4, 0.7],
        size: [0.14, 0.08, 0.14],
        color: '#1a1a1a',
        ...RUBBER,
      },
      {
        pos: [0, 0.05, -0.75],
        size: [1.4, 0.12, 0.2],
        color: '#4a4a4a',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.95, 0.78],
        size: [1.15, 0.05, 0.08],
        color: '#9a9a9a',
        ...METAL_ACCENT,
      },
      {
        pos: [0, 0.95, 0.72],
        size: [1.1, 0.08, 0.12],
        color: '#c1121f',
        ...HARD_SHELL,
      },
    ],
    leftAnchor: [0, 0.5, -0.3],
    rightAnchor: [0, 0.7, 0.3],
    leftParts: [],
    rightParts: [],
  },
} as const satisfies EnemyDef
