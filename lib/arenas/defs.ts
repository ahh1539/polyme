import type { ArenaDef, ArenaId } from './types'

export const ARENAS: ArenaDef[] = [
  {
    id: 'plains',
    name: 'The Plains',
    description: 'Classic open battlefield — big sky, soft grass, room to pile on.',
    default: true,
    ambienceKey: 'wind',
    skyColor: '#87CEEB',
    fogColor: '#B8D4E8',
    groundColor: '#4F8A45',
    accentColor: '#C4A35A',
    modifiers: { speedMult: 1, chaosMult: 1, pileOnBonus: 1 },
    thumbnailEmoji: '🌾',
  },
  {
    id: 'park',
    name: 'Lush Park',
    description: 'Picnic-energy greenspace with pond edge slip and path speed.',
    default: false,
    ambienceKey: 'birds',
    skyColor: '#A8D8F0',
    fogColor: '#C5E0C8',
    groundColor: '#3D8B4F',
    accentColor: '#3A9BB5',
    modifiers: { speedMult: 1.05, chaosMult: 1.1, pileOnBonus: 1 },
    thumbnailEmoji: '🌳',
  },
  {
    id: 'city',
    name: 'City Block',
    description: 'Toy-city plaza — asphalt, alleys, and daytime sign chaos.',
    default: false,
    ambienceKey: 'traffic',
    skyColor: '#87B8E8',
    fogColor: '#C5D8EC',
    groundColor: '#5A5A62',
    accentColor: '#FF4D6D',
    modifiers: { speedMult: 1, chaosMult: 1.05, pileOnBonus: 1.15 },
    thumbnailEmoji: '🏙️',
  },
]

export const ARENAS_BY_ID: Record<ArenaId, ArenaDef> = Object.fromEntries(
  ARENAS.map((arena) => [arena.id, arena]),
) as Record<ArenaId, ArenaDef>
