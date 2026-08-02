import { randomBytes } from 'node:crypto'
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  or,
  sql,
} from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  characters,
  friendships,
  socialChallengeAcceptances,
  socialChallengeAttempts,
  socialChallenges,
  socialProfiles,
} from '@/lib/db/schema'
import type { AuthUser } from '@/lib/auth/types'
import {
  sanitizeSocialChallengePayload,
  sanitizeSocialCharacterSnapshot,
  sanitizeSocialHandle,
  sanitizeSocialResultSummary,
  getSocialCloneCountMax,
  SocialNotFoundError,
  SocialPermissionError,
  SocialValidationError,
  type CharacterSnapshot,
  type SocialAttemptDto,
  type SocialChallengeDto,
  type SocialChallengePayload,
  type SocialDashboardDto,
  type SocialFriendDto,
  type SocialProfileDto,
} from './types'
import { sanitizeAvatarConfig } from '@/lib/avatar/validation'
import {
  assertSocialResultMatchesExpected,
  expectedSocialResult,
  socialAttemptKey,
} from './attempts'

type ProfileRow = typeof socialProfiles.$inferSelect
type FriendshipRow = typeof friendships.$inferSelect
type ChallengeRow = typeof socialChallenges.$inferSelect
type AcceptanceRow = typeof socialChallengeAcceptances.$inferSelect
type AttemptRow = typeof socialChallengeAttempts.$inferSelect

const USER_ID_MAX_LENGTH = 256

function isUniqueViolation(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /duplicate key|unique constraint|friendships_|social_challenge_attempt_(key|acceptance)/i.test(
    message,
  )
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isSocialUuid(value: string): boolean {
  return UUID_PATTERN.test(value)
}

function ensureUserId(userId: string): string {
  const id = userId.trim()
  if (!id || id.length > USER_ID_MAX_LENGTH) {
    throw new SocialValidationError('Account identity is invalid.')
  }
  return id
}

function profileDto(row: ProfileRow): SocialProfileDto {
  return {
    userId: row.userId,
    handle: row.handle,
    friendCode: row.friendCode,
    displayName: row.displayName,
    image: row.image,
  }
}

function sanitizeSocialCharacter(value: unknown): CharacterSnapshot | null {
  try {
    return sanitizeSocialCharacterSnapshot(value)
  } catch {
    return null
  }
}

function randomCode(): string {
  return randomBytes(3).toString('hex').toUpperCase()
}

function fallbackHandle(displayName: string): string {
  const compact = displayName
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 14)
  return sanitizeSocialHandle(compact.length >= 3 ? compact : 'polyme_player')!
}

async function selectProfile(userId: string): Promise<ProfileRow | null> {
  const db = getDb()
  const rows = await db
    .select()
    .from(socialProfiles)
    .where(eq(socialProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

export async function getOrCreateProfile(user: AuthUser): Promise<SocialProfileDto> {
  const userId = ensureUserId(user.id)
  const existing = await selectProfile(userId)
  if (existing) return profileDto(existing)

  const db = getDb()
  const displayName = user.name.trim().slice(0, 96) || 'PolyMe player'
  const baseHandle = fallbackHandle(displayName)

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = attempt === 0 ? '' : `_${randomCode().slice(0, 3).toLowerCase()}`
    const handle = `${baseHandle.slice(0, 20 - suffix.length)}${suffix}`
    try {
      await db
        .insert(socialProfiles)
        .values({
          userId,
          handle,
          friendCode: randomCode(),
          displayName,
          image: user.image ?? null,
        })
        .onConflictDoNothing()
      const created = await selectProfile(userId)
      if (created) return profileDto(created)
    } catch {
      // Handle/code collisions are rare; retry with fresh values. A concurrent
      // insert for this same user is resolved by the select above.
    }
  }

  throw new Error('Could not create your PolyMe social profile.')
}

export async function updateProfileForUser(
  user: AuthUser,
  input: unknown,
): Promise<SocialProfileDto> {
  const profile = await getOrCreateProfile(user)
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new SocialValidationError('Profile data is invalid.')
  }
  const rawHandle = (input as { handle?: unknown }).handle
  const handle = sanitizeSocialHandle(rawHandle)
  if (!handle) {
    throw new SocialValidationError(
      'Handles use 3–20 lowercase letters, numbers, or underscores.',
    )
  }

  const db = getDb()
  try {
    await db
      .update(socialProfiles)
      .set({ handle, updatedAt: new Date() })
      .where(eq(socialProfiles.userId, profile.userId))
  } catch (error) {
    if (String(error).match(/duplicate|unique/i)) {
      throw new SocialValidationError('That handle is already taken.')
    }
    throw error
  }
  const updated = await selectProfile(profile.userId)
  if (!updated) throw new Error('Could not load the updated profile.')
  return profileDto(updated)
}

async function loadProfiles(userIds: string[]): Promise<Map<string, ProfileRow>> {
  const unique = [...new Set(userIds)]
  if (unique.length === 0) return new Map()
  const db = getDb()
  const rows = await db
    .select()
    .from(socialProfiles)
    .where(inArray(socialProfiles.userId, unique))
  return new Map(rows.map((row) => [row.userId, row]))
}

async function friendshipBetween(
  leftUserId: string,
  rightUserId: string,
): Promise<FriendshipRow | null> {
  const db = getDb()
  const rows = await db
    .select()
    .from(friendships)
    .where(
      or(
        and(
          eq(friendships.requesterId, leftUserId),
          eq(friendships.addresseeId, rightUserId),
        ),
        and(
          eq(friendships.requesterId, rightUserId),
          eq(friendships.addresseeId, leftUserId),
        ),
      ),
    )
    .limit(1)
  return rows[0] ?? null
}

async function requireFriends(leftUserId: string, rightUserId: string): Promise<FriendshipRow> {
  if (leftUserId === rightUserId) {
    throw new SocialValidationError('You cannot send a challenge to yourself.')
  }
  const friendship = await friendshipBetween(leftUserId, rightUserId)
  if (!friendship || friendship.status !== 'accepted') {
    throw new SocialPermissionError('Add this player as a friend before challenging them.')
  }
  return friendship
}

export async function listFriendsForUser(userId: string): Promise<SocialFriendDto[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(friendships)
    .where(
      and(
        or(
          eq(friendships.requesterId, userId),
          eq(friendships.addresseeId, userId),
        ),
        eq(friendships.status, 'accepted'),
      ),
    )
    .orderBy(desc(friendships.createdAt))
  const otherIds = rows.map((row) =>
    row.requesterId === userId ? row.addresseeId : row.requesterId,
  )
  const profiles = await loadProfiles(otherIds)
  return rows.flatMap((row) => {
    const otherId = row.requesterId === userId ? row.addresseeId : row.requesterId
    const profile = profiles.get(otherId)
    if (!profile) return []
    return [
      {
        ...profileDto(profile),
        friendshipId: row.id,
        since: row.createdAt.getTime(),
      },
    ]
  })
}

export async function addFriendForUser(
  user: AuthUser,
  input: unknown,
): Promise<SocialFriendDto[]> {
  const profile = await getOrCreateProfile(user)
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new SocialValidationError('Friend code is invalid.')
  }
  const handle = sanitizeSocialHandle((input as { handle?: unknown }).handle)
  const code = typeof (input as { friendCode?: unknown }).friendCode === 'string'
    ? (input as { friendCode: string }).friendCode.trim().toUpperCase()
    : ''
  if (!handle || !/^[A-Z0-9]{6}$/.test(code)) {
    throw new SocialValidationError('Enter a valid handle and six-character friend code.')
  }

  const db = getDb()
  const rows = await db
    .select()
    .from(socialProfiles)
    .where(
      and(
        eq(socialProfiles.handle, handle),
        eq(socialProfiles.friendCode, code),
      ),
    )
    .limit(1)
  const target = rows[0]
  if (!target) throw new SocialNotFoundError('No player matches that handle and code.')
  if (profile.userId === target.userId) {
    throw new SocialValidationError('You cannot add yourself as a friend.')
  }

  const existing = await friendshipBetween(profile.userId, target.userId)
  if (!existing) {
    const [requesterId, addresseeId] = [profile.userId, target.userId].sort()
    try {
      await db.insert(friendships).values({
        requesterId,
        addresseeId,
        status: 'accepted',
      })
    } catch (error) {
      // Canonical ordering plus the database unique index makes reciprocal
      // concurrent adds converge on one friendship row.
      if (!isUniqueViolation(error)) throw error
    }
  }
  return listFriendsForUser(profile.userId)
}

async function getChallengeRowForUser(
  userId: string,
  challengeId: string,
): Promise<ChallengeRow> {
  if (!isSocialUuid(challengeId)) {
    throw new SocialNotFoundError('That challenge is no longer available.')
  }
  const db = getDb()
  const rows = await db
    .select()
    .from(socialChallenges)
    .where(
      and(
        eq(socialChallenges.id, challengeId),
        or(
          eq(socialChallenges.senderId, userId),
          eq(socialChallenges.recipientId, userId),
        ),
      ),
    )
    .limit(1)
  const row = rows[0]
  if (!row) throw new SocialNotFoundError('That challenge is no longer available.')
  return row
}

async function challengesToDtos(rows: ChallengeRow[]): Promise<SocialChallengeDto[]> {
  if (rows.length === 0) return []
  const profileMap = await loadProfiles(
    rows.flatMap((row) => [row.senderId, row.recipientId]),
  )
  const db = getDb()
  const challengeIds = rows.map((row) => row.id)
  const [attemptCounts, latestAttempts] = await Promise.all([
    db
      .select({
        challengeId: socialChallengeAttempts.challengeId,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(socialChallengeAttempts)
      .where(inArray(socialChallengeAttempts.challengeId, challengeIds))
      .groupBy(socialChallengeAttempts.challengeId),
    db
      .selectDistinctOn([socialChallengeAttempts.challengeId])
      .from(socialChallengeAttempts)
      .where(inArray(socialChallengeAttempts.challengeId, challengeIds))
      .orderBy(
        asc(socialChallengeAttempts.challengeId),
        desc(socialChallengeAttempts.createdAt),
      ),
  ])

  const attemptCountByChallenge = new Map(
    attemptCounts.map((attempt) => [attempt.challengeId, Number(attempt.count)]),
  )
  const latestAttemptByChallenge = new Map(
    latestAttempts.map((attempt) => [attempt.challengeId, attempt]),
  )

  return rows.flatMap((row) => {
    const sender = profileMap.get(row.senderId)
    const recipient = profileMap.get(row.recipientId)
    if (!sender || !recipient) return []
    let payload: SocialChallengePayload
    try {
      payload = sanitizeSocialChallengePayload(row.payload)
    } catch {
      return []
    }
    const acceptedPlayerCharacter = row.acceptedPlayerCharacter
      ? sanitizeSocialCharacter(row.acceptedPlayerCharacter)
      : null
    const latestAttemptRow = latestAttemptByChallenge.get(row.id)
    let latestAttempt = null
    let latestAttemptPlayerCharacter = null
    let latestAttemptPlayerCloneCount = null
    if (latestAttemptRow) {
      try {
        latestAttempt = sanitizeSocialResultSummary(latestAttemptRow.result)
        latestAttemptPlayerCharacter = sanitizeSocialCharacter(
          latestAttemptRow.playerCharacter,
        )
        latestAttemptPlayerCloneCount = latestAttemptRow.playerCloneCount
      } catch {
        latestAttempt = null
      }
    }
    return [
      {
        id: row.id,
        status:
          row.status === 'accepted' || row.status === 'declined'
            ? row.status
            : 'pending',
        sender: profileDto(sender),
        recipient: profileDto(recipient),
        payload,
        createdAt: row.createdAt.getTime(),
        updatedAt: row.updatedAt.getTime(),
        attemptCount: attemptCountByChallenge.get(row.id) ?? 0,
        latestAttempt,
        acceptedPlayerCharacter,
        acceptedPlayerCloneCount: row.acceptedPlayerCloneCount ?? null,
        latestAttemptPlayerCharacter,
        latestAttemptPlayerCloneCount,
      },
    ]
  })
}

export async function listChallengesForUser(userId: string): Promise<SocialChallengeDto[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(socialChallenges)
    .where(
      or(
        eq(socialChallenges.senderId, userId),
        eq(socialChallenges.recipientId, userId),
      ),
    )
    .orderBy(desc(socialChallenges.updatedAt))
    .limit(100)
  return challengesToDtos(rows)
}

export async function getDashboardForUser(user: AuthUser): Promise<SocialDashboardDto> {
  const profile = await getOrCreateProfile(user)
  const [friends, challenges] = await Promise.all([
    listFriendsForUser(profile.userId),
    listChallengesForUser(profile.userId),
  ])
  return { profile, friends, challenges }
}

export async function createChallengeForUser(
  user: AuthUser,
  recipientId: string,
  rawPayload: unknown,
): Promise<SocialChallengeDto> {
  const profile = await getOrCreateProfile(user)
  if (!recipientId || recipientId.length > USER_ID_MAX_LENGTH) {
    throw new SocialValidationError('Challenge recipient is invalid.')
  }
  await requireFriends(profile.userId, recipientId)
  const payload = sanitizeSocialChallengePayload(rawPayload)

  const db = getDb()
  const characterRows = await db
    .select()
    .from(characters)
    .where(
      and(
        eq(characters.userId, profile.userId),
        eq(characters.sourceKey, payload.senderCharacter.sourceKey),
      ),
    )
    .limit(1)
  const character = characterRows[0]
  const config = character ? sanitizeAvatarConfig(character.config) : null
  if (!character || !config) {
    throw new SocialPermissionError(
      'Save this character to your cloud roster before sending it.',
    )
  }

  const canonicalPayload: SocialChallengePayload = {
    ...payload,
    senderCharacter: {
      sourceKey: character.sourceKey,
      name: character.name,
      config: {
        ...config,
        quick: { ...config.quick, name: character.name },
      },
    },
  }
  const inserted = await db
    .insert(socialChallenges)
    .values({
      mode: canonicalPayload.mode,
      senderId: profile.userId,
      recipientId,
      status: 'pending',
      payload: canonicalPayload,
    })
    .returning()
  const row = inserted[0]
  if (!row) throw new Error('Could not create the challenge.')
  const dtos = await challengesToDtos([row])
  const dto = dtos[0]
  if (!dto) throw new Error('Could not load the created challenge.')
  return dto
}

export async function acceptChallengeForUser(
  user: AuthUser,
  challengeId: string,
  input: unknown,
): Promise<{
  challenge: SocialChallengeDto
  acceptanceId: string
  playerCharacter: CharacterSnapshot
  playerCloneCount: number
}> {
  const userId = ensureUserId(user.id)
  const challenge = await getChallengeRowForUser(userId, challengeId)
  if (challenge.recipientId !== userId) {
    throw new SocialPermissionError('Only the invited player can accept this challenge.')
  }
  const payload = sanitizeSocialChallengePayload(challenge.payload)
  const maxCloneCount = getSocialCloneCountMax(payload.mode)
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new SocialValidationError('Pick a character before playing.')
  }
  const sourceKey = (input as { characterSourceKey?: unknown }).characterSourceKey
  const cloneCount = (input as { cloneCount?: unknown }).cloneCount
  if (typeof sourceKey !== 'string' || !sourceKey.trim()) {
    throw new SocialValidationError('Pick a character before playing.')
  }
  if (
    typeof cloneCount !== 'number' ||
    !Number.isInteger(cloneCount) ||
    cloneCount < 1 ||
    cloneCount > maxCloneCount
  ) {
    throw new SocialValidationError(
      `Your clone count must be between 1 and ${maxCloneCount}.`,
    )
  }

  const db = getDb()
  const rows = await db
    .select()
    .from(characters)
    .where(and(eq(characters.userId, userId), eq(characters.sourceKey, sourceKey.trim())))
    .limit(1)
  const character = rows[0]
  const config = character ? sanitizeAvatarConfig(character.config) : null
  if (!character || !config) {
    throw new SocialPermissionError('Pick a character from your cloud roster.')
  }

  const playerCharacter: CharacterSnapshot = {
    sourceKey: character.sourceKey,
    name: character.name,
    config: { ...config, quick: { ...config.quick, name: character.name } },
  }

  const insertedAcceptances = await db
    .insert(socialChallengeAcceptances)
    .values({
      challengeId: challenge.id,
      playerId: userId,
      playerCharacter,
      playerCloneCount: cloneCount,
    })
    .returning()
  const acceptance = insertedAcceptances[0]
  if (!acceptance) throw new Error('Could not save the challenge acceptance.')

  await db
    .update(socialChallenges)
    .set({
      status: 'accepted',
      acceptedPlayerCharacter: playerCharacter,
      acceptedPlayerCloneCount: cloneCount,
      updatedAt: new Date(),
    })
    .where(eq(socialChallenges.id, challenge.id))

  const challengeDto = await getChallengeForUser(userId, challenge.id)
  return {
    challenge: challengeDto,
    acceptanceId: acceptance.id,
    playerCharacter,
    playerCloneCount: cloneCount,
  }
}

export async function getChallengeForUser(
  userId: string,
  challengeId: string,
): Promise<SocialChallengeDto> {
  const row = await getChallengeRowForUser(userId, challengeId)
  const dtos = await challengesToDtos([row])
  const dto = dtos[0]
  if (!dto) throw new SocialNotFoundError()
  return dto
}

export async function recordChallengeAttempt(
  user: AuthUser,
  challengeId: string,
  input: unknown,
): Promise<SocialAttemptDto> {
  const userId = ensureUserId(user.id)
  const challenge = await getChallengeRowForUser(userId, challengeId)
  if (challenge.recipientId !== userId) {
    throw new SocialPermissionError('Only the invited player can record this attempt.')
  }
  if (challenge.status !== 'accepted') {
    throw new SocialPermissionError('Accept this challenge before recording a result.')
  }
  const payload = sanitizeSocialChallengePayload(challenge.payload)
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new SocialValidationError('Attempt data is invalid.')
  }
  const acceptanceId = (input as { acceptanceId?: unknown }).acceptanceId
  if (typeof acceptanceId !== 'string' || !isSocialUuid(acceptanceId)) {
    throw new SocialValidationError('Attempt acceptance is invalid.')
  }

  const db = getDb()
  const acceptanceRows = await db
    .select()
    .from(socialChallengeAcceptances)
    .where(
      and(
        eq(socialChallengeAcceptances.id, acceptanceId),
        eq(socialChallengeAcceptances.challengeId, challenge.id),
        eq(socialChallengeAcceptances.playerId, userId),
      ),
    )
    .limit(1)
  const acceptance: AcceptanceRow | undefined = acceptanceRows[0]
  if (!acceptance) {
    throw new SocialPermissionError(
      'That battle acceptance is no longer available. Replay the challenge from its card.',
    )
  }

  const playerCharacter = sanitizeSocialCharacter(acceptance.playerCharacter)
  const playerCloneCount = acceptance.playerCloneCount
  const maxCloneCount = getSocialCloneCountMax(payload.mode)
  if (
    !playerCharacter ||
    typeof playerCloneCount !== 'number' ||
    !Number.isInteger(playerCloneCount) ||
    playerCloneCount < 1 ||
    playerCloneCount > maxCloneCount
  ) {
    throw new SocialPermissionError('Accept this challenge again before recording a result.')
  }
  const sourceKey = (input as { characterSourceKey?: unknown }).characterSourceKey
  const cloneCount = (input as { cloneCount?: unknown }).cloneCount
  if (typeof sourceKey !== 'string' || sourceKey.trim() !== playerCharacter.sourceKey) {
    throw new SocialValidationError('Attempt character is invalid.')
  }
  if (
    typeof cloneCount !== 'number' ||
    !Number.isInteger(cloneCount) ||
    cloneCount < 1 ||
    cloneCount > maxCloneCount ||
    cloneCount !== playerCloneCount
  ) {
    throw new SocialValidationError('Attempt clone count is invalid.')
  }
  const expected = expectedSocialResult(
    challenge.id,
    payload,
    playerCharacter,
    playerCloneCount,
  )
  const result = assertSocialResultMatchesExpected(
    (input as { result?: unknown }).result,
    expected,
  )
  const attemptKey = socialAttemptKey(challenge.id, acceptance.id)
  const player = await selectProfile(userId)
  if (!player) throw new Error('Could not load the player profile.')

  const existingRows = await db
    .select()
    .from(socialChallengeAttempts)
    .where(eq(socialChallengeAttempts.acceptanceId, acceptance.id))
    .limit(1)
  if (existingRows[0]) return attemptDto(existingRows[0], player)

  let inserted: AttemptRow[]
  try {
    inserted = await db
      .insert(socialChallengeAttempts)
      .values({
        challengeId: challenge.id,
        playerId: userId,
        acceptanceId: acceptance.id,
        playerCharacter,
        playerCloneCount,
        attemptKey,
        result,
      })
      .returning()
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const racedRows = await db
      .select()
      .from(socialChallengeAttempts)
      .where(eq(socialChallengeAttempts.acceptanceId, acceptance.id))
      .limit(1)
    inserted = racedRows
  }
  const row = inserted[0]
  if (!row) throw new Error('Could not save the challenge result.')
  return attemptDto(row, player)
}

function attemptDto(row: AttemptRow, player: ProfileRow): SocialAttemptDto {
  const playerCharacter = sanitizeSocialCharacter(row.playerCharacter)
  if (!playerCharacter) throw new Error('Stored challenge snapshot is invalid.')
  return {
    id: row.id,
    challengeId: row.challengeId,
    player: profileDto(player),
    playerCharacter,
    playerCloneCount: row.playerCloneCount,
    result: sanitizeSocialResultSummary(row.result),
    createdAt: row.createdAt.getTime(),
  }
}
