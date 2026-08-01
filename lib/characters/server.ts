import {
  and,
  asc,
  desc,
  eq,
  inArray,
} from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { characters } from '@/lib/db/schema'
import type { AvatarConfig } from '@/lib/avatar/types'
import {
  MAX_SAVED_CHARACTERS,
  CharacterConflictError,
  type CharacterDto,
  sanitizeCharacterWrite,
} from './types'

export { CharacterConflictError } from './types'

type CharacterRow = typeof characters.$inferSelect

const CHARACTER_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isCharacterId(value: string): boolean {
  return CHARACTER_ID_RE.test(value)
}

export type CharacterUpdateResult =
  | { ok: true; character: CharacterDto }
  | { ok: false; reason: 'invalid' | 'not_found' }

function toDto(row: CharacterRow): CharacterDto {
  return {
    id: row.id,
    sourceKey: row.sourceKey,
    name: row.name,
    savedAt: row.updatedAt.getTime(),
    config: row.config,
  }
}

function isUniqueViolation(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /duplicate key|unique constraint|characters_user_source_key/i.test(
    message,
  )
}

async function trimRoster(userId: string): Promise<void> {
  const db = getDb()
  const overflow = await db
    .select({ id: characters.id })
    .from(characters)
    .where(eq(characters.userId, userId))
    .orderBy(desc(characters.updatedAt), desc(characters.createdAt), asc(characters.id))
    .offset(MAX_SAVED_CHARACTERS)

  if (overflow.length === 0) return
  await db.delete(characters).where(
    and(
      eq(characters.userId, userId),
      inArray(
        characters.id,
        overflow.map((character) => character.id),
      ),
    ),
  )
}

export async function listCharactersForUser(userId: string): Promise<CharacterDto[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, userId))
    .orderBy(desc(characters.updatedAt), desc(characters.createdAt), asc(characters.id))
    .limit(MAX_SAVED_CHARACTERS)
  return rows.map(toDto)
}

export async function createCharacterForUser(
  userId: string,
  input: unknown,
): Promise<CharacterDto | null> {
  const parsed = sanitizeCharacterWrite(
    input,
    typeof input === 'object' && input !== null && !Array.isArray(input)
      ? crypto.randomUUID()
      : undefined,
  )
  if (!parsed) return null

  const db = getDb()
  try {
    const [row] = await db
      .insert(characters)
      .values({
        userId,
        sourceKey: parsed.sourceKey,
        name: parsed.name,
        config: parsed.config,
      })
      .returning()
    await trimRoster(userId)
    return row ? toDto(row) : null
  } catch (error) {
    if (isUniqueViolation(error)) throw new CharacterConflictError()
    throw error
  }
}

export async function updateCharacterForUser(
  userId: string,
  id: string,
  input: unknown,
): Promise<CharacterUpdateResult> {
  if (!isCharacterId(id)) return { ok: false, reason: 'not_found' }

  const parsed = sanitizeCharacterWrite(input, id)
  if (!parsed) return { ok: false, reason: 'invalid' }

  const db = getDb()
  const [row] = await db
    .update(characters)
    .set({
      name: parsed.name,
      config: parsed.config,
      updatedAt: new Date(),
    })
    .where(and(eq(characters.id, id), eq(characters.userId, userId)))
    .returning()

  return row
    ? { ok: true, character: toDto(row) }
    : { ok: false, reason: 'not_found' }
}

export async function deleteCharacterForUser(
  userId: string,
  id: string,
): Promise<boolean> {
  if (!isCharacterId(id)) return false
  const db = getDb()
  const deleted = await db
    .delete(characters)
    .where(and(eq(characters.id, id), eq(characters.userId, userId)))
    .returning({ id: characters.id })
  return deleted.length > 0
}

/** Validate sync body without touching the database (unit-testable). */
export function parseCharacterSyncPayload(
  input: unknown,
): Array<{ sourceKey: string; name: string; config: AvatarConfig }> | null {
  if (
    typeof input !== 'object' ||
    input === null ||
    Array.isArray(input) ||
    !Array.isArray((input as { characters?: unknown }).characters)
  ) {
    return null
  }

  const rawCharacters = (input as { characters: unknown[] }).characters
  if (rawCharacters.length > MAX_SAVED_CHARACTERS) return null

  const parsedCharacters = rawCharacters.map((character) =>
    sanitizeCharacterWrite(character),
  )
  if (parsedCharacters.some((character) => character === null)) return null

  const parsed = parsedCharacters as Array<{
    sourceKey: string
    name: string
    config: AvatarConfig
  }>

  const sourceKeys = new Set<string>()
  for (const character of parsed) {
    if (sourceKeys.has(character.sourceKey)) return null
    sourceKeys.add(character.sourceKey)
  }

  return parsed
}

export async function syncCharactersForUser(
  userId: string,
  input: unknown,
): Promise<CharacterDto[] | null> {
  const parsed = parseCharacterSyncPayload(input)
  if (!parsed) return null

  const db = getDb()
  for (const character of parsed) {
    await db
      .insert(characters)
      .values({
        userId,
        sourceKey: character.sourceKey,
        name: character.name,
        config: character.config,
      })
      .onConflictDoUpdate({
        target: [characters.userId, characters.sourceKey],
        set: {
          name: character.name,
          config: character.config,
          updatedAt: new Date(),
        },
      })
  }

  await trimRoster(userId)
  return listCharactersForUser(userId)
}
