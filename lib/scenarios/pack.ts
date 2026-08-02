import type { ScenarioDef } from './types'

/** Featured on setup: these four first. */
export const FEATURED_SCENARIO_IDS = [
  'gorillas',
  'goose',
  'black-friday',
  'nba',
] as const

export const CUSTOM_SCENARIO: ScenarioDef = {
  id: 'custom',
  title: 'Custom Battle',
  blurb: 'Mix and match enemies. Your chaos, your rules.',
  defaultArena: 'plains',
  defaultPlayerCount: 20,
  cloneCountMin: 1,
  cloneCountMax: 80,
  enemies: [],
  tips: ['Pick at least one enemy type before launching.'],
  bestArenaBadge: 'DIY',
}

export const DUEL_SCENARIO: ScenarioDef = {
  id: 'duel',
  title: 'Character Duel',
  blurb: 'Your PolyMe army vs another character from your roster.',
  defaultArena: 'plains',
  defaultPlayerCount: 10,
  cloneCountMin: 1,
  cloneCountMax: 40,
  enemies: [],
  tips: ['Pick an opponent from your saved roster before launching.'],
  bestArenaBadge: 'Roster',
}

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'gorillas',
    title: '20 of You vs 10 Gorillas',
    blurb: 'The classic. Clones vs absolute units on an open field.',
    defaultArena: 'plains',
    defaultPlayerCount: 20,
    cloneCountMin: 1,
    cloneCountMax: 40,
    enemies: [{ kind: 'gorilla', count: 10 }],
    tips: ['Pile-ons matter — surround, don’t 1v1 a silverback.'],
    bestArenaBadge: 'Best on Plains',
  },
  {
    id: 'goose',
    title: 'Army of You vs One Goose',
    blurb: 'One honk. Infinite regret. Morale goes feral.',
    defaultArena: 'park',
    defaultPlayerCount: 20,
    cloneCountMin: 1,
    cloneCountMax: 50,
    enemies: [
      { kind: 'goose', nameTemplate: 'The Goose', count: 1 },
    ],
    tips: [
      'Fear of Animals makes this worse. Bring grit.',
      'Pond edge chaos favors the bird.',
    ],
    bestArenaBadge: 'Best in Park',
  },
  {
    id: 'black-friday',
    title: '50 You vs Black Friday Door',
    blurb: 'The door does not open. The door fights back.',
    defaultArena: 'city',
    defaultPlayerCount: 50,
    cloneCountMin: 1,
    cloneCountMax: 80,
    enemies: [
      { kind: 'door', nameTemplate: 'Black Friday Door', count: 1 },
    ],
    tips: ['Attrition fight — swarm the hinges, mind the stampede.'],
    bestArenaBadge: 'Best in City',
  },
  {
    id: 'nba',
    title: '10 You vs NBA Starting Five',
    blurb: 'Tall, fast, and deeply unimpressed with your vertical.',
    defaultArena: 'plains',
    defaultPlayerCount: 10,
    cloneCountMin: 1,
    cloneCountMax: 25,
    enemies: [
      { kind: 'athlete', nameTemplate: 'Starter #{n}', count: 5 },
    ],
    tips: ['Their reach hurts — close the gap as a pack.'],
    bestArenaBadge: 'Best on Plains',
  },
  {
    id: 'escalator',
    title: '1 You vs Escalator + Suitcase',
    blurb: 'Eternal stairs vs one clone and a luggage vendetta.',
    defaultArena: 'city',
    defaultPlayerCount: 1,
    cloneCountMin: 1,
    cloneCountMax: 5,
    enemies: [
      { kind: 'escalator', nameTemplate: 'Escalator', count: 1 },
      { kind: 'suitcase', nameTemplate: 'Suitcase', count: 1 },
    ],
    tips: ['Attrition boss — chip the steps, dodge the roller bag.'],
    bestArenaBadge: 'Best in City',
  },
  {
    id: 'bouncer',
    title: '5 You vs Bouncer',
    blurb: 'No list. No entry. Maybe no teeth.',
    defaultArena: 'city',
    defaultPlayerCount: 5,
    cloneCountMin: 1,
    cloneCountMax: 15,
    enemies: [
      { kind: 'bouncer', nameTemplate: 'The Bouncer', count: 1 },
    ],
    tips: [
      'Tipsy toggle coming later — for now, sober swarm tactics.',
      'City alleys help pile-ons.',
    ],
    bestArenaBadge: 'Best in City',
  },
  {
    id: 'toddler-party',
    title: 'Toddler Birthday Party',
    blurb: 'Containment mode. Sugar-fueled chaos. Naptime is a myth.',
    defaultArena: 'park',
    defaultPlayerCount: 15,
    cloneCountMin: 1,
    cloneCountMax: 30,
    enemies: [{ kind: 'toddler', count: 8 }],
    tips: [
      'Containment, not KO — herd them, don’t chase every squeal.',
      'Park chaos is on their side.',
    ],
    bestArenaBadge: 'Best in Park',
  },
]
