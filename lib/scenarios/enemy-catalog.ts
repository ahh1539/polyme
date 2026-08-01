import type { CombatAttrs } from '@/lib/sim/types'
import type { ScenarioEnemy } from './types'

export const CUSTOM_SCENARIO_ID = 'custom' as const
export const DUEL_SCENARIO_ID = 'duel' as const

export type EnemyKindId =
  | 'gorilla'
  | 'bear'
  | 'goose'
  | 'door'
  | 'athlete'
  | 'escalator'
  | 'bouncer'
  | 'toddler'
  | 'suitcase'

export type EnemyCatalogEntry = {
  kind: EnemyKindId
  label: string
  emoji: string
  nameTemplate: string
  attrs: CombatAttrs
  hp: number
  /** Suggested starting count when first toggled on. */
  defaultCount: number
  countMax: number
}

/** Mesh-backed enemy kinds available in Custom Battle. */
export const ENEMY_CATALOG: EnemyCatalogEntry[] = [
  {
    kind: 'gorilla',
    label: 'Gorilla',
    emoji: '🦍',
    nameTemplate: 'Gorilla #{n}',
    attrs: {
      power: 100,
      speed: 56,
      stamina: 98,
      grit: 98,
      chaos: 24,
      crit: 42,
    },
    hp: 340,
    defaultCount: 5,
    countMax: 50,
  },
  {
    kind: 'bear',
    label: 'Brown Bear',
    emoji: '🐻',
    nameTemplate: 'Brown Bear #{n}',
    attrs: {
      // Apex brawler: a brown bear is fast in a burst, hard to rattle, and
      // should feel like a boss encounter rather than a reskinned gorilla.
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
  },
  {
    kind: 'goose',
    label: 'Goose',
    emoji: '🪿',
    nameTemplate: 'Goose #{n}',
    attrs: {
      power: 48,
      speed: 72,
      stamina: 92,
      grit: 96,
      chaos: 99,
      crit: 38,
    },
    hp: 220,
    defaultCount: 1,
    countMax: 20,
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
    kind: 'toddler',
    label: 'Toddler',
    emoji: '👶',
    nameTemplate: 'Toddler #{n}',
    attrs: {
      power: 22,
      speed: 78,
      stamina: 58,
      grit: 35,
      chaos: 97,
      crit: 12,
    },
    hp: 55,
    defaultCount: 8,
    countMax: 50,
  },
  {
    kind: 'suitcase',
    label: 'Suitcase',
    emoji: '🧳',
    nameTemplate: 'Suitcase #{n}',
    attrs: {
      power: 35,
      speed: 55,
      stamina: 70,
      grit: 60,
      chaos: 75,
      crit: 20,
    },
    hp: 110,
    defaultCount: 1,
    countMax: 25,
  },
]

const BY_KIND: Record<string, EnemyCatalogEntry> = Object.create(null)
for (const entry of ENEMY_CATALOG) {
  BY_KIND[entry.kind] = entry
}

export function getEnemyCatalogEntry(
  kind: string,
): EnemyCatalogEntry | undefined {
  return Object.hasOwn(BY_KIND, kind) ? BY_KIND[kind] : undefined
}

export type CustomEnemyPick = {
  kind: EnemyKindId
  count: number
}

export const DEFAULT_CUSTOM_ENEMIES: CustomEnemyPick[] = [
  { kind: 'gorilla', count: 5 },
]

/** Expand store picks into ScenarioEnemy waves for the sim. */
export function customEnemiesToScenario(
  picks: CustomEnemyPick[],
): ScenarioEnemy[] {
  const waves: ScenarioEnemy[] = []
  for (const pick of picks) {
    if (pick.count < 1) continue
    const entry = getEnemyCatalogEntry(pick.kind)
    if (!entry) continue
    waves.push({
      kind: entry.kind,
      nameTemplate: entry.nameTemplate,
      count: Math.min(entry.countMax, Math.max(1, Math.floor(pick.count))),
      attrs: entry.attrs,
      hp: entry.hp,
    })
  }
  return waves
}

export function totalCustomEnemyCount(picks: CustomEnemyPick[]): number {
  return picks.reduce((sum, p) => sum + Math.max(0, p.count), 0)
}
