import type { EnemyDef } from '@/lib/enemies/types'
import { HARD_SHELL, METAL_ACCENT, EYE_GLOSS } from '@/lib/enemies/visual-kit'

// Flat rectangular door + handle (Black Friday) — a sale sticker and
// battle-worn dents sell "trampled entrance," not just a plain slab.
export const door = {
  kind: 'door',
  label: 'Black Friday Door',
  emoji: '🚪',
  nameTemplate: 'Door #{n}',
  attrs: {
    power: 70,
    speed: 4,
    stamina: 100,
    grit: 100,
    chaos: 18,
    crit: 8,
  },
  hp: 900,
  defaultCount: 1,
  countMax: 5,
  visual: {
    targetHeight: 2.28,
    animMode: 'lurch',
    staticParts: [
      {
        pos: [0, 1.15, 0],
        size: [1.15, 2.25, 0.16],
        color: '#5c4030',
        ...HARD_SHELL,
      },
      {
        pos: [0, 1.15, -0.02],
        size: [1.05, 2.1, 0.08],
        color: '#6b4f2a',
        ...HARD_SHELL,
      },
      {
        pos: [0, 2.22, 0],
        size: [1.2, 0.12, 0.2],
        color: '#3d2b1f',
        ...HARD_SHELL,
      },
      {
        pos: [0, 0.08, 0],
        size: [1.2, 0.12, 0.22],
        color: '#3d2b1f',
        ...HARD_SHELL,
      },
      {
        pos: [-0.52, 1.15, 0.02],
        size: [0.08, 2.1, 0.1],
        color: '#4a3728',
        ...HARD_SHELL,
      },
      {
        pos: [0.52, 1.15, 0.02],
        size: [0.08, 2.1, 0.1],
        color: '#4a3728',
        ...HARD_SHELL,
      },
      {
        pos: [0.25, 0.6, 0.09],
        size: [0.16, 0.1, 0.015],
        color: '#4a3728',
        ...HARD_SHELL,
      },
      {
        pos: [-0.15, 1.8, 0.09],
        size: [0.12, 0.08, 0.015],
        color: '#4a3728',
        ...HARD_SHELL,
      },
      {
        pos: [-0.3, 1.5, 0.09],
        size: [0.24, 0.24, 0.02],
        color: '#ffd400',
        ...HARD_SHELL,
      },
      {
        pos: [-0.3, 1.5, 0.1],
        size: [0.13, 0.13, 0.01],
        color: '#e63946',
        ...HARD_SHELL,
      },
      {
        pos: [0.38, 1.35, 0.13],
        size: [0.1, 0.1, 0.08],
        color: '#2a2a2a',
        ...METAL_ACCENT,
      },
      {
        pos: [0.38, 1.35, 0.18],
        size: [0.03, 0.03, 0.02],
        color: '#0d0d0d',
        ...EYE_GLOSS,
      },
      {
        pos: [0.38, 1.05, 0.14],
        size: [0.14, 0.14, 0.1],
        color: '#c9a227',
        ...METAL_ACCENT,
      },
      {
        pos: [0.48, 1.05, 0.1],
        size: [0.08, 0.06, 0.18],
        color: '#b8860b',
        ...METAL_ACCENT,
      },
    ],
    leftAnchor: [-0.4, 0.4, 0],
    rightAnchor: [0.4, 0.4, 0],
    leftParts: [],
    rightParts: [],
  },
} as const satisfies EnemyDef
