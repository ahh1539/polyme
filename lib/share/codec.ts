import type { ArenaId } from '@/lib/arenas/types'
import type { AvatarConfig, QuickStats } from '@/lib/avatar/types'
import { sanitizeQuickStatsPatch } from '@/lib/avatar/validation'
import { SIM_VERSION } from '@/lib/sim/engine'
import type { BattleMode } from '@/lib/store/battle-store'

/** Compact payload stuffed into challenge / share URLs. */
export type SharePayload = {
  /** Simulator version that produced this challenge. Absent/legacy → 0. */
  v?: number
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
const MAX_ENCODED_PAYLOAD_CHARS = 8_192
const MAX_CLONE_COUNT = 80
const COMPACT_KEYS = new Set([
  'n',
  'h',
  'b',
  'a',
  'bt',
  'f',
  't',
  's',
  'hs',
  'hc',
  'o',
  'cc',
  'bm',
])
const SHARE_KEYS = new Set([
  'v',
  'seed',
  'scenario',
  'arena',
  'cloneCount',
  'battleMode',
  'avatar',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key)
}

function isEnumValue<T extends string>(
  value: unknown,
  values: readonly T[],
): value is T {
  return (
    typeof value === 'string' && values.some((candidate) => candidate === value)
  )
}

function isBattleMode(value: unknown): value is BattleMode {
  return value === 'auto' || value === 'hybrid'
}

function parseCompactQuick(
  value: Record<string, unknown>,
): Partial<QuickStats> | null {
  if (Object.keys(value).some((key) => !COMPACT_KEYS.has(key))) return null

  const expanded: Record<string, unknown> = {}
  const mapping: Record<string, keyof QuickStats> = {
    n: 'name',
    h: 'heightCm',
    b: 'build',
    a: 'age',
    bt: 'bodyType',
    f: 'fitness',
    t: 'traits',
    s: 'skinTone',
    hs: 'hairStyle',
    hc: 'hairColor',
    o: 'outfitColor',
  }
  for (const [compactKey, quickKey] of Object.entries(mapping)) {
    if (hasOwn(value, compactKey)) expanded[quickKey] = value[compactKey]
  }
  return sanitizeQuickStatsPatch(expanded)
}

function isCloneCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_CLONE_COUNT
}

function isScenarioId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 64 &&
    /^[a-z0-9][a-z0-9_-]*$/i.test(value)
  )
}

export function isSafeShareSeed(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 128 &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  )
}

function toBase64Url(json: string): string {
  if (typeof window !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(json)
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    const bin = btoa(binary)
    return bin.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  return Buffer.from(json, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string {
  if (
    typeof encoded !== 'string' ||
    encoded.length < 1 ||
    encoded.length > MAX_ENCODED_PAYLOAD_CHARS ||
    encoded.length % 4 === 1 ||
    !/^[A-Za-z0-9_-]+$/.test(encoded)
  ) {
    throw new Error('Invalid base64url payload')
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
  const b64 = padded + pad
  if (typeof window !== 'undefined' && typeof atob === 'function') {
    const binary = atob(b64)
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(
    Buffer.from(b64, 'base64'),
  )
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
    const value = JSON.parse(fromBase64Url(encoded)) as unknown
    if (!isRecord(value)) return null

    const quick = parseCompactQuick(value)
    if (!quick) return null

    let cloneCount: number | undefined
    if (hasOwn(value, 'cc')) {
      if (!isCloneCount(value.cc)) return null
      cloneCount = value.cc
    }

    let battleMode: BattleMode | undefined
    if (hasOwn(value, 'bm')) {
      if (!isBattleMode(value.bm)) return null
      battleMode = value.bm
    }

    return {
      quick,
      ...(cloneCount !== undefined ? { cloneCount } : {}),
      ...(battleMode !== undefined ? { battleMode } : {}),
    }
  } catch {
    return null
  }
}

export function encodeSharePayload(payload: SharePayload): string {
  const stamped =
    payload != null && typeof payload === 'object' && !Array.isArray(payload)
      ? { ...payload, v: payload.v ?? SIM_VERSION }
      : payload
  return toBase64Url(JSON.stringify(stamped))
}

export function decodeSharePayload(encoded: string): SharePayload | null {
  try {
    const value = JSON.parse(fromBase64Url(encoded)) as unknown
    if (!isRecord(value)) return null
    if (Object.keys(value).some((key) => !SHARE_KEYS.has(key))) return null

    const scenario = value.scenario
    if (!hasOwn(value, 'scenario') || !isScenarioId(scenario)) return null

    const arena = value.arena
    if (!hasOwn(value, 'arena') || !isArenaId(arena)) return null

    if (!hasOwn(value, 'avatar')) return null
    const avatar = sanitizeQuickStatsPatch(value.avatar)
    if (!avatar) return null

    let v = 0
    if (hasOwn(value, 'v')) {
      if (
        typeof value.v !== 'number' ||
        !Number.isInteger(value.v) ||
        value.v < 0
      ) {
        return null
      }
      v = value.v
    }

    const payload: SharePayload = { v, scenario, arena, avatar }

    if (hasOwn(value, 'seed')) {
      if (!isSafeShareSeed(value.seed)) return null
      payload.seed = value.seed
    }

    if (hasOwn(value, 'cloneCount')) {
      if (!isCloneCount(value.cloneCount)) return null
      payload.cloneCount = value.cloneCount
    }

    if (hasOwn(value, 'battleMode')) {
      if (!isBattleMode(value.battleMode)) return null
      payload.battleMode = value.battleMode
    }

    return payload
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
  return isEnumValue(value, ARENA_IDS)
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
