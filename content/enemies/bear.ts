import type { EnemyDef } from '@/lib/enemies/types'
import { FUR, RUBBER, EYE_GLOSS } from '@/lib/enemies/visual-kit'

// Low, broad quadruped: cinnamon chest, expressive muzzle, and four
// chunky paws make the silhouette read even at army-scale.
export const bear = {
  kind: 'bear',
  label: 'Brown Bear',
  emoji: '🐻',
  nameTemplate: 'Brown Bear #{n}',
  attrs: {
    power: 100,
    speed: 74,
    stamina: 100,
    grit: 100,
    chaos: 25,
    crit: 45,
  },
  hp: 780,
  defaultCount: 1,
  countMax: 6,
  visual: {
    targetHeight: 1.69,
    animMode: 'heavy',
    staticParts: [
      // Barrel and shoulder ruff
      {
        pos: [0, 0.75, -0.06],
        size: [1.08, 0.76, 1.02],
        color: '#5a351f',
        ...FUR,
      },
      {
        pos: [0, 0.84, 0.29],
        size: [0.92, 0.62, 0.66],
        color: '#754727',
        ...FUR,
      },
      {
        pos: [0, 0.65, 0.48],
        size: [0.64, 0.38, 0.3],
        color: '#b87943',
        ...FUR,
      },
      {
        pos: [0, 1.03, 0.31],
        size: [0.56, 0.42, 0.5],
        color: '#87502e',
        ...FUR,
      },
      // Head, cheeks, and broad muzzle
      { pos: [0, 1.3, 0.5], size: [0.62, 0.54, 0.6], color: '#633a23', ...FUR },
      {
        pos: [-0.12, 1.16, 0.81],
        size: [0.23, 0.23, 0.28],
        color: '#bb7c48',
        ...FUR,
      },
      {
        pos: [0.12, 1.16, 0.81],
        size: [0.23, 0.23, 0.28],
        color: '#bb7c48',
        ...FUR,
      },
      {
        pos: [0, 1.18, 1.0],
        size: [0.16, 0.12, 0.12],
        color: '#25140f',
        ...EYE_GLOSS,
      },
      {
        pos: [0, 1.08, 0.98],
        size: [0.1, 0.04, 0.04],
        color: '#3a1e15',
        ...FUR,
      },
      // Warm ears with inset centers
      {
        pos: [-0.22, 1.58, 0.45],
        size: [0.22, 0.22, 0.2],
        color: '#704326',
        ...FUR,
      },
      {
        pos: [0.22, 1.58, 0.45],
        size: [0.22, 0.22, 0.2],
        color: '#704326',
        ...FUR,
      },
      {
        pos: [-0.22, 1.58, 0.56],
        size: [0.11, 0.11, 0.04],
        color: '#c17b55',
        ...FUR,
      },
      {
        pos: [0.22, 1.58, 0.56],
        size: [0.11, 0.11, 0.04],
        color: '#c17b55',
        ...FUR,
      },
      // Eyes, brows, back highlight, and a little tail
      {
        pos: [-0.17, 1.38, 0.79],
        size: [0.07, 0.07, 0.05],
        color: '#1c100c',
        ...EYE_GLOSS,
      },
      {
        pos: [0.17, 1.38, 0.79],
        size: [0.07, 0.07, 0.05],
        color: '#1c100c',
        ...EYE_GLOSS,
      },
      {
        pos: [-0.17, 1.41, 0.82],
        size: [0.025, 0.025, 0.015],
        color: '#fff1d0',
        ...EYE_GLOSS,
      },
      {
        pos: [0.17, 1.41, 0.82],
        size: [0.025, 0.025, 0.015],
        color: '#fff1d0',
        ...EYE_GLOSS,
      },
      {
        pos: [-0.17, 1.45, 0.79],
        size: [0.14, 0.05, 0.06],
        color: '#3a2115',
        ...FUR,
      },
      {
        pos: [0.17, 1.45, 0.79],
        size: [0.14, 0.05, 0.06],
        color: '#3a2115',
        ...FUR,
      },
      {
        pos: [0, 0.82, -0.58],
        size: [0.3, 0.3, 0.28],
        color: '#492a1a',
        ...FUR,
      },
    ],
    leftAnchor: [-0.44, 0.48, 0],
    rightAnchor: [0.44, 0.48, 0],
    leftParts: [
      // Front leg
      {
        pos: [0, -0.13, 0.31],
        size: [0.31, 0.42, 0.34],
        color: '#633a22',
        ...FUR,
      },
      {
        pos: [0, -0.35, 0.34],
        size: [0.39, 0.17, 0.42],
        color: '#3f2518',
        ...RUBBER,
      },
      {
        pos: [0, -0.43, 0.48],
        size: [0.24, 0.06, 0.09],
        color: '#dfbd86',
        ...RUBBER,
      },
      // Rear leg
      {
        pos: [0, -0.14, -0.3],
        size: [0.35, 0.44, 0.38],
        color: '#6c4024',
        ...FUR,
      },
      {
        pos: [0, -0.36, -0.33],
        size: [0.41, 0.17, 0.44],
        color: '#3f2518',
        ...RUBBER,
      },
      {
        pos: [0, -0.44, -0.48],
        size: [0.24, 0.06, 0.09],
        color: '#dfbd86',
        ...RUBBER,
      },
    ],
    rightParts: [
      // Front leg
      {
        pos: [0, -0.13, 0.31],
        size: [0.31, 0.42, 0.34],
        color: '#633a22',
        ...FUR,
      },
      {
        pos: [0, -0.35, 0.34],
        size: [0.39, 0.17, 0.42],
        color: '#3f2518',
        ...RUBBER,
      },
      {
        pos: [0, -0.43, 0.48],
        size: [0.24, 0.06, 0.09],
        color: '#dfbd86',
        ...RUBBER,
      },
      // Rear leg
      {
        pos: [0, -0.14, -0.3],
        size: [0.35, 0.44, 0.38],
        color: '#6c4024',
        ...FUR,
      },
      {
        pos: [0, -0.36, -0.33],
        size: [0.41, 0.17, 0.44],
        color: '#3f2518',
        ...RUBBER,
      },
      {
        pos: [0, -0.44, -0.48],
        size: [0.24, 0.06, 0.09],
        color: '#dfbd86',
        ...RUBBER,
      },
    ],
  },
} as const satisfies EnemyDef
