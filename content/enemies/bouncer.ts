import type { EnemyDef } from '@/lib/enemies/types'
import {
  FUR,
  FABRIC,
  RUBBER,
  HARD_SHELL,
  METAL_ACCENT,
  EYE_GLOSS,
} from '@/lib/enemies/visual-kit'

// Human-scale but wide — the width, not the height, is what should
// read as "tank" next to the leaner athlete.
export const bouncer = {
  kind: 'bouncer',
  label: 'Bouncer',
  emoji: '🕶️',
  nameTemplate: 'Bouncer #{n}',
  attrs: {
    power: 80,
    speed: 48,
    stamina: 86,
    grit: 92,
    chaos: 22,
    crit: 28,
  },
  hp: 360,
  defaultCount: 1,
  countMax: 15,
  visual: {
    targetHeight: 1.14,
    animMode: 'legs',
    staticParts: [
      {
        pos: [0, 0.38, 0],
        size: [0.5, 0.24, 0.3],
        color: '#0d0d0d',
        ...FABRIC,
      },
      {
        pos: [0, 0.65, 0],
        size: [0.56, 0.3, 0.32],
        color: '#141414',
        ...FABRIC,
      },
      {
        pos: [0, 0.79, 0.19],
        size: [0.32, 0.06, 0.06],
        color: '#3a3a3a',
        ...FABRIC,
      },
      {
        pos: [-0.37, 0.63, 0],
        size: [0.16, 0.46, 0.16],
        color: '#111111',
        ...FABRIC,
      },
      {
        pos: [0.37, 0.63, 0],
        size: [0.16, 0.46, 0.16],
        color: '#111111',
        ...FABRIC,
      },
      { pos: [0, 0.94, 0], size: [0.28, 0.28, 0.28], color: '#c68642', ...FUR },
      {
        pos: [0, 0.99, 0.16],
        size: [0.26, 0.07, 0.05],
        color: '#0a0a0a',
        ...HARD_SHELL,
      },
      {
        pos: [-0.065, 0.995, 0.185],
        size: [0.03, 0.02, 0.01],
        color: '#dfefff',
        ...EYE_GLOSS,
      },
      {
        pos: [0.065, 0.995, 0.185],
        size: [0.03, 0.02, 0.01],
        color: '#dfefff',
        ...EYE_GLOSS,
      },
      {
        pos: [0.15, 0.93, 0.1],
        size: [0.03, 0.03, 0.03],
        color: '#c9a227',
        ...METAL_ACCENT,
      },
      { pos: [0, 1.11, 0], size: [0.24, 0.06, 0.22], color: '#0a0a0a', ...FUR },
    ],
    leftAnchor: [-0.22, 0.26, 0],
    rightAnchor: [0.22, 0.26, 0],
    leftParts: [
      {
        pos: [0, -0.09, 0],
        size: [0.16, 0.24, 0.15],
        color: '#1a1a1a',
        ...FABRIC,
      },
      {
        pos: [0, -0.22, 0.03],
        size: [0.17, 0.08, 0.17],
        color: '#0a0a0a',
        ...RUBBER,
      },
    ],
    rightParts: [
      {
        pos: [0, -0.09, 0],
        size: [0.16, 0.24, 0.15],
        color: '#1a1a1a',
        ...FABRIC,
      },
      {
        pos: [0, -0.22, 0.03],
        size: [0.17, 0.08, 0.17],
        color: '#0a0a0a',
        ...RUBBER,
      },
    ],
  },
} as const satisfies EnemyDef
