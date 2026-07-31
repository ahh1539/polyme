import { ARENAS, ARENAS_BY_ID } from './defs'
import type { ArenaDef, ArenaId } from './types'

export type {
  AmbienceKey,
  ArenaDef,
  ArenaId,
  ArenaModifiers,
} from './types'
export { ARENAS, ARENAS_BY_ID } from './defs'

export function getArena(id: ArenaId): ArenaDef {
  return Object.hasOwn(ARENAS_BY_ID, id) ? ARENAS_BY_ID[id]! : ARENAS_BY_ID.plains
}

export function listArenas(): ArenaDef[] {
  return ARENAS
}

export function getDefaultArena(): ArenaDef {
  return ARENAS.find((a) => a.default) ?? ARENAS[0]
}
