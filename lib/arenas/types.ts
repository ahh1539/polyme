export type ArenaId = 'plains' | 'park' | 'city'

export type AmbienceKey = 'wind' | 'birds' | 'traffic'

export type ArenaModifiers = {
  speedMult: number
  chaosMult: number
  pileOnBonus: number
}

export type ArenaDef = {
  id: ArenaId
  name: string
  description: string
  default: boolean
  ambienceKey: AmbienceKey
  skyColor: string
  fogColor: string
  groundColor: string
  accentColor: string
  modifiers: ArenaModifiers
  /** Placeholder for UI until real thumbnails ship. */
  thumbnailEmoji: string
}
