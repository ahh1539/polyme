import type { ArenaId } from './types'

export type ArenaModifiers = {
  speedMult: number
  chaosMult: number
  pileOnBonus: number
  notes: string
}

const ARENA_MODIFIERS: Record<ArenaId, ArenaModifiers> = {
  plains: {
    speedMult: 1,
    chaosMult: 1,
    pileOnBonus: 1,
    notes: 'Neutral classic battlefield — baseline MeLO math.',
  },
  park: {
    speedMult: 1.05,
    chaosMult: 1.1,
    pileOnBonus: 1,
    notes: 'Path speed buff + pond slip chaos bump.',
  },
  city: {
    speedMult: 1,
    chaosMult: 1.05,
    pileOnBonus: 1.15,
    notes: 'Alley choke points encourage pile-ons.',
  },
}

export function getArenaModifiers(id: ArenaId): ArenaModifiers {
  return ARENA_MODIFIERS[id] ?? ARENA_MODIFIERS.plains
}

export { ARENA_MODIFIERS }
