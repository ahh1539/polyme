import type { ArenaId } from '@/lib/arenas/types'
import type { AvatarConfig, QuickStats } from '@/lib/avatar/types'
import type { BattleMode } from '@/lib/store/battle-store'

/** Compact payload stuffed into challenge / share URLs. */
export type SharePayload = {
  seed?: string
  scenario: string
  arena: ArenaId
  cloneCount?: number
  battleMode?: BattleMode
  /** Quick avatar stats (name + cosmetics + vibe). */
  avatar: Partial<QuickStats>
}

export type ChallengeQuery = {
  seed?: string
  scenario?: string
  arena?: string
  avatar?: string
  /** Optional compressed full payload (preferred when present). */
  p?: string
}

const ARENA_IDS: ArenaId[] = ['plains', 'park', 'city']

function toBase64Url(json: string): string {
  if (typeof window !== 'undefined' && typeof btoa === 'function') {
    const bin = btoa(unescape(encodeURIComponent(json)))
    return bin.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  return Buffer.from(json, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
  const b64 = padded + pad
  if (typeof window !== 'undefined' && typeof atob === 'function') {
    return decodeURIComponent(escape(atob(b64)))
  }
  return Buffer.from(b64, 'base64').toString('utf8')
}

/** Encode avatar quick stats (+ optional prefs) for a short URL segment. */
export function encodeAvatarPayload(
  quick: Partial<QuickStats>,
  extras?: Partial<Omit<SharePayload, 'avatar'>>,
): string {
  // Keep keys short to stay URL-friendly.
  const compact: Record<string, unknown> = {
    n: quick.name,
    h: quick.heightCm,
    b: quick.build,
    a: quick.age,
    bt: quick.bodyType,
    f: quick.fitness,
    t: quick.traits,
    s: quick.skinTone,
    hs: quick.hairStyle,
    hc: quick.hairColor,
    o: quick.outfitColor,
  }
  if (extras?.cloneCount != null) compact.cc = extras.cloneCount
  if (extras?.battleMode) compact.bm = extras.battleMode

  // Drop undefined
  for (const key of Object.keys(compact)) {
    if (compact[key] === undefined) delete compact[key]
  }

  return toBase64Url(JSON.stringify(compact))
}

export function decodeAvatarPayload(
  encoded: string,
): { quick: Partial<QuickStats>; cloneCount?: number; battleMode?: BattleMode } | null {
  try {
    const raw = JSON.parse(fromBase64Url(encoded)) as Record<string, unknown>
    const quick: Partial<QuickStats> = {}
    if (typeof raw.n === 'string') quick.name = raw.n
    if (typeof raw.h === 'number') quick.heightCm = raw.h
    if (typeof raw.b === 'string') quick.build = raw.b as QuickStats['build']
    if (typeof raw.a === 'number') quick.age = raw.a
    if (typeof raw.bt === 'string') quick.bodyType = raw.bt as QuickStats['bodyType']
    if (typeof raw.f === 'string') quick.fitness = raw.f as QuickStats['fitness']
    if (Array.isArray(raw.t)) quick.traits = raw.t as QuickStats['traits']
    if (typeof raw.s === 'string') quick.skinTone = raw.s
    if (typeof raw.hs === 'string') quick.hairStyle = raw.hs as QuickStats['hairStyle']
    if (typeof raw.hc === 'string') quick.hairColor = raw.hc
    if (typeof raw.o === 'string') quick.outfitColor = raw.o

    return {
      quick,
      cloneCount: typeof raw.cc === 'number' ? raw.cc : undefined,
      battleMode:
        raw.bm === 'auto' || raw.bm === 'hybrid'
          ? (raw.bm as BattleMode)
          : undefined,
    }
  } catch {
    return null
  }
}

export function encodeSharePayload(payload: SharePayload): string {
  return toBase64Url(JSON.stringify(payload))
}

export function decodeSharePayload(encoded: string): SharePayload | null {
  try {
    const raw = JSON.parse(fromBase64Url(encoded)) as SharePayload
    if (!raw || typeof raw.scenario !== 'string') return null
    if (!ARENA_IDS.includes(raw.arena)) return null
    return raw
  } catch {
    return null
  }
}

/**
 * Build a challenge URL:
 * `/challenge?seed=&scenario=&arena=&avatar=`
 */
export function buildChallengeSearchParams(input: {
  seed: string | number
  scenarioId: string
  arenaId: ArenaId
  avatarQuick: Partial<QuickStats>
  cloneCount?: number
  battleMode?: BattleMode
}): URLSearchParams {
  const params = new URLSearchParams()
  params.set('seed', String(input.seed))
  params.set('scenario', input.scenarioId)
  params.set('arena', input.arenaId)
  params.set(
    'avatar',
    encodeAvatarPayload(input.avatarQuick, {
      cloneCount: input.cloneCount,
      battleMode: input.battleMode,
      scenario: input.scenarioId,
      arena: input.arenaId,
    }),
  )
  return params
}

export function buildChallengeUrl(
  origin: string,
  input: Parameters<typeof buildChallengeSearchParams>[0],
): string {
  const base = origin.replace(/\/$/, '')
  return `${base}/challenge?${buildChallengeSearchParams(input).toString()}`
}

export function isArenaId(value: unknown): value is ArenaId {
  return typeof value === 'string' && ARENA_IDS.includes(value as ArenaId)
}

/** Merge decoded quick stats onto a full AvatarConfig shell. */
export function applyQuickToConfig(
  base: AvatarConfig,
  quick: Partial<QuickStats>,
): AvatarConfig {
  return {
    ...base,
    quick: {
      ...base.quick,
      ...quick,
      traits: quick.traits
        ? [...new Set(quick.traits)].slice(0, 2)
        : base.quick.traits,
    },
  }
}
