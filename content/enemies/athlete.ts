import type { EnemyDef } from '@/lib/enemies/types'
import { FUR, FABRIC, RUBBER, EYE_GLOSS } from '@/lib/enemies/visual-kit'

// Tall, lean human-scale — the NBA joke only lands if the starters visibly
// tower over an ordinary character in the battle lineup.
export const athlete = {
  kind: 'athlete',
  label: 'Athlete',
  emoji: '🏀',
  nameTemplate: 'Athlete #{n}',
  attrs: {
    power: 68,
    speed: 82,
    stamina: 74,
    grit: 58,
    chaos: 32,
    crit: 48,
  },
  hp: 150,
  defaultCount: 5,
  countMax: 30,
  ai: {
    skirmisher: true,
  },
  visual: {
    // A 1.30-unit silhouette reads as a 205–215 cm starter next to the
    // battle-rendered 175–190 cm PolyMe baseline.
    targetHeight: 1.3,
    animMode: 'legs',
    staticParts: [
      {
        pos: [0, 0.69, 0],
        size: [0.22, 0.22, 0.15],
        color: '#e63946',
        ...FABRIC,
      },
      {
        pos: [0, 0.51, 0],
        size: [0.24, 0.14, 0.16],
        color: '#1d3557',
        ...FABRIC,
      },
      {
        pos: [0, 0.69, 0.085],
        size: [0.1, 0.11, 0.02],
        color: '#ffffff',
        ...FABRIC,
      },
      {
        pos: [0, 0.69, 0.1],
        size: [0.025, 0.08, 0.01],
        color: '#1d3557',
        ...FABRIC,
      },
      { pos: [0, 0.9, 0], size: [0.2, 0.2, 0.2], color: '#e9c4a0', ...FUR },
      {
        pos: [0, 0.85, 0],
        size: [0.21, 0.035, 0.21],
        color: '#1d3557',
        ...FABRIC,
      },
      {
        pos: [-0.045, 0.895, 0.1],
        size: [0.04, 0.04, 0.03],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [0.045, 0.895, 0.1],
        size: [0.04, 0.04, 0.03],
        color: '#1a1a1a',
        ...EYE_GLOSS,
      },
      {
        pos: [-0.155, 0.72, 0],
        size: [0.09, 0.2, 0.09],
        color: '#e9c4a0',
        ...FUR,
      },
      {
        pos: [-0.2, 0.6, 0.09],
        size: [0.08, 0.16, 0.08],
        color: '#e9c4a0',
        ...FUR,
      },
      {
        pos: [0.155, 0.72, 0],
        size: [0.09, 0.2, 0.09],
        color: '#e9c4a0',
        ...FUR,
      },
      {
        pos: [0.2, 0.6, 0.09],
        size: [0.08, 0.16, 0.08],
        color: '#e9c4a0',
        ...FUR,
      },
    ],
    leftAnchor: [-0.14, 0.44, 0],
    rightAnchor: [0.14, 0.44, 0],
    leftParts: [
      {
        pos: [0, -0.15, 0],
        size: [0.12, 0.24, 0.13],
        color: '#e9c4a0',
        ...FUR,
      },
      {
        pos: [0, -0.37, 0.03],
        size: [0.14, 0.1, 0.18],
        color: '#1d3557',
        ...RUBBER,
      },
    ],
    rightParts: [
      {
        pos: [0, -0.15, 0],
        size: [0.12, 0.24, 0.13],
        color: '#e9c4a0',
        ...FUR,
      },
      {
        pos: [0, -0.37, 0.03],
        size: [0.14, 0.1, 0.18],
        color: '#1d3557',
        ...RUBBER,
      },
    ],
  },
} as const satisfies EnemyDef
