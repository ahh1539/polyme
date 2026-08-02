import type { ArenaId } from '@/lib/arenas/types'
import type { AvatarConfig } from '@/lib/avatar/types'
import { sanitizeAvatarConfig } from '@/lib/avatar/validation'
import {
  CUSTOM_SCENARIO,
  DUEL_SCENARIO,
  ENEMY_CATALOG,
  getEnemyCatalogEntry,
  type CustomEnemyPick,
  type EnemyKindId,
} from '@/lib/scenarios'

export const SOCIAL_HANDLE_MAX_LENGTH = 20
export const SOCIAL_TITLE_MAX_LENGTH = 64
export const SOCIAL_DESCRIPTION_MAX_LENGTH = 180
export const SOCIAL_FRIEND_CODE_LENGTH = 6
export const SOCIAL_MAX_CLONE_COUNT = CUSTOM_SCENARIO.cloneCountMax
export const SOCIAL_DUEL_MAX_CLONE_COUNT = DUEL_SCENARIO.cloneCountMax

export type SocialMode = 'duel' | 'squad'
export type SocialChallengeStatus = 'pending' | 'accepted' | 'declined'

export function getSocialCloneCountMax(mode: SocialMode): number {
  return mode === 'duel' ? SOCIAL_DUEL_MAX_CLONE_COUNT : SOCIAL_MAX_CLONE_COUNT
}

export type SocialProfileDto = {
  userId: string
  handle: string
  friendCode: string
  displayName: string
  image?: string | null
}

export type SocialFriendDto = SocialProfileDto & {
  friendshipId: string
  since: number
}

export type CharacterSnapshot = {
  sourceKey: string
  name: string
  config: AvatarConfig
}

export type SocialChallengePayload = {
  mode: SocialMode
  title: string
  description: string
  arenaId: ArenaId
  seed: string
  senderCharacter: CharacterSnapshot
  senderCloneCount: number
  customEnemies: CustomEnemyPick[]
}

export type SocialResultSummary = {
  winner: 'player' | 'enemy' | 'draw'
  seed: string | number
  durationTicks: number
  playerKos?: number
  mvpUnitId?: string
  odds?: number
}

export type SocialChallengeDto = {
  id: string
  status: SocialChallengeStatus
  sender: SocialProfileDto
  recipient: SocialProfileDto
  payload: SocialChallengePayload
  createdAt: number
  updatedAt: number
  attemptCount: number
  latestAttempt: SocialResultSummary | null
  acceptedPlayerCharacter: CharacterSnapshot | null
  acceptedPlayerCloneCount: number | null
  latestAttemptPlayerCharacter: CharacterSnapshot | null
  latestAttemptPlayerCloneCount: number | null
}

export type SocialDashboardDto = {
  profile: SocialProfileDto
  friends: SocialFriendDto[]
  challenges: SocialChallengeDto[]
}

export type SocialAttemptDto = {
  id: string
  challengeId: string
  player: SocialProfileDto
  playerCharacter: CharacterSnapshot
  playerCloneCount: number
  result: SocialResultSummary
  createdAt: number
}

export class SocialValidationError extends Error {
  readonly code = 'INVALID_SOCIAL_REQUEST'

  constructor(message: string) {
    super(message)
    this.name = 'SocialValidationError'
  }
}

export class SocialNotFoundError extends Error {
  readonly code = 'SOCIAL_NOT_FOUND'

  constructor(message = 'That social item could not be found.') {
    super(message)
    this.name = 'SocialNotFoundError'
  }
}

export class SocialPermissionError extends Error {
  readonly code = 'SOCIAL_FORBIDDEN'

  constructor(message = 'You do not have access to that social item.') {
    super(message)
    this.name = 'SocialPermissionError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function cleanText(
  value: unknown,
  label: string,
  maxLength: number,
  fallback = '',
): string {
  if (value == null && fallback) return fallback
  if (typeof value !== 'string') {
    throw new SocialValidationError(`${label} must be text.`)
  }
  const text = value.trim()
  if (text.length > maxLength) {
    throw new SocialValidationError(`${label} is too long.`)
  }
  return text
}

export function sanitizeSocialHandle(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const handle = value.trim().toLowerCase()
  if (
    handle.length < 3 ||
    handle.length > SOCIAL_HANDLE_MAX_LENGTH ||
    !/^[a-z0-9_]+$/.test(handle)
  ) {
    return null
  }
  return handle
}

export function sanitizeFriendCode(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const code = value.trim().toUpperCase()
  return /^[A-Z0-9]{6}$/.test(code) ? code : null
}

export function sanitizeSocialProfileInput(value: unknown): {
  handle: string
} {
  if (!isRecord(value)) {
    throw new SocialValidationError('Profile data is invalid.')
  }
  const handle = sanitizeSocialHandle(value.handle)
  if (!handle) {
    throw new SocialValidationError(
      'Handles use 3–20 lowercase letters, numbers, or underscores.',
    )
  }
  return { handle }
}

function cleanSeed(value: unknown): string {
  if (typeof value !== 'string') {
    throw new SocialValidationError('Challenge seed is invalid.')
  }
  const seed = value.trim()
  if (!seed || seed.length > 128 || /[\u0000-\u001f\u007f]/u.test(seed)) {
    throw new SocialValidationError('Challenge seed is invalid.')
  }
  return seed
}

function cleanCloneCount(
  value: unknown,
  label: string,
  max = SOCIAL_MAX_CLONE_COUNT,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > max
  ) {
    throw new SocialValidationError(`${label} must be between 1 and ${max}.`)
  }
  return value
}

function sanitizeEnemies(value: unknown, mode: SocialMode): CustomEnemyPick[] {
  if (!Array.isArray(value)) {
    throw new SocialValidationError('Scenario enemies are invalid.')
  }

  const seen = new Set<EnemyKindId>()
  const enemies: CustomEnemyPick[] = []
  for (const candidate of value.slice(0, ENEMY_CATALOG.length)) {
    if (!isRecord(candidate)) {
      throw new SocialValidationError('Scenario enemies are invalid.')
    }
    const kind = typeof candidate.kind === 'string' ? candidate.kind : null
    const entry = kind ? getEnemyCatalogEntry(kind) : null
    if (!entry || seen.has(entry.kind)) {
      throw new SocialValidationError('Scenario contains an unknown enemy.')
    }
    const count = cleanCloneCount(candidate.count, `${entry.label} count`)
    if (count > entry.countMax) {
      throw new SocialValidationError(`${entry.label} count is too high.`)
    }
    seen.add(entry.kind)
    enemies.push({ kind: entry.kind, count })
  }

  if (mode === 'squad' && enemies.length === 0) {
    throw new SocialValidationError('Squad Runs need at least one enemy.')
  }
  return enemies
}

export function sanitizeSocialCharacterSnapshot(value: unknown): CharacterSnapshot {
  if (!isRecord(value)) {
    throw new SocialValidationError('Character snapshot is invalid.')
  }
  const sourceKey = cleanText(value.sourceKey, 'Character identity', 128)
  const name = cleanText(value.name, 'Character name', 48)
  const config = sanitizeAvatarConfig(value.config)
  if (!sourceKey || !name || !config) {
    throw new SocialValidationError('Character snapshot is invalid.')
  }
  return {
    sourceKey,
    name,
    config: {
      ...config,
      quick: { ...config.quick, name },
    },
  }
}

export function sanitizeSocialChallengePayload(
  value: unknown,
): SocialChallengePayload {
  if (!isRecord(value)) {
    throw new SocialValidationError('Challenge data is invalid.')
  }
  const mode = value.mode === 'duel' || value.mode === 'squad' ? value.mode : null
  if (!mode) throw new SocialValidationError('Challenge mode is invalid.')

  const title = cleanText(value.title, 'Challenge title', SOCIAL_TITLE_MAX_LENGTH)
  if (!title) throw new SocialValidationError('Challenge title is required.')
  const description = cleanText(
    value.description,
    'Challenge description',
    SOCIAL_DESCRIPTION_MAX_LENGTH,
  )
  const arenaId = value.arenaId
  if (arenaId !== 'plains' && arenaId !== 'park' && arenaId !== 'city') {
    throw new SocialValidationError('Challenge arena is invalid.')
  }

  return {
    mode,
    title,
    description,
    arenaId,
    seed: cleanSeed(value.seed),
    senderCharacter: sanitizeSocialCharacterSnapshot(value.senderCharacter),
    senderCloneCount: cleanCloneCount(
      value.senderCloneCount,
      'Your clone count',
      getSocialCloneCountMax(mode),
    ),
    customEnemies: sanitizeEnemies(value.customEnemies, mode),
  }
}

export function sanitizeSocialResultSummary(
  value: unknown,
): SocialResultSummary {
  if (!isRecord(value)) {
    throw new SocialValidationError('Battle result is invalid.')
  }
  const winner =
    value.winner === 'player' || value.winner === 'enemy' || value.winner === 'draw'
      ? value.winner
      : null
  const seed =
    (typeof value.seed === 'string' && value.seed.length <= 128) ||
    (typeof value.seed === 'number' && Number.isSafeInteger(value.seed))
      ? value.seed
      : null
  if (!winner || seed == null) {
    throw new SocialValidationError('Battle result is invalid.')
  }
  if (
    typeof value.durationTicks !== 'number' ||
    !Number.isInteger(value.durationTicks) ||
    value.durationTicks < 0 ||
    value.durationTicks > 10_000
  ) {
    throw new SocialValidationError('Battle duration is invalid.')
  }
  const result: SocialResultSummary = {
    winner,
    seed,
    durationTicks: value.durationTicks,
  }
  if (typeof value.playerKos === 'number' && Number.isInteger(value.playerKos)) {
    result.playerKos = Math.max(0, Math.min(10_000, value.playerKos))
  }
  if (typeof value.mvpUnitId === 'string' && value.mvpUnitId.length <= 128) {
    result.mvpUnitId = value.mvpUnitId
  }
  if (
    typeof value.odds === 'number' &&
    Number.isFinite(value.odds) &&
    value.odds >= 0 &&
    value.odds <= 1
  ) {
    result.odds = value.odds
  }
  return result
}
