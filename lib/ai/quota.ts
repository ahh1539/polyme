import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { characterAiUsage } from '@/lib/db/schema';

export const CHARACTER_AI_QUOTA_LIMIT = 3;
export const CHARACTER_AI_QUOTA_WINDOW_MS = 24 * 60 * 60 * 1_000;

type UsageRow = {
  windowStartedAt: Date;
  requestCount: number;
};

export type CharacterAiQuotaDecision =
  | {
      allowed: true;
      remaining: number;
      resetAt: Date;
    }
  | {
      allowed: false;
      remaining: 0;
      resetAt: Date;
      retryAfterSeconds: number;
    };

export class CharacterAiQuotaUnavailableError extends Error {
  constructor() {
    super('Character Forge quota storage is unavailable.');
    this.name = 'CharacterAiQuotaUnavailableError';
  }
}

function resetAtForRow(row: UsageRow): Date {
  return new Date(
    row.windowStartedAt.getTime() + CHARACTER_AI_QUOTA_WINDOW_MS,
  );
}

function allowedDecisionFromRow(row: UsageRow): CharacterAiQuotaDecision {
  return {
    allowed: true,
    remaining: Math.max(0, CHARACTER_AI_QUOTA_LIMIT - row.requestCount),
    resetAt: resetAtForRow(row),
  };
}

function deniedDecisionFromRow(
  row: UsageRow,
  now: Date,
): CharacterAiQuotaDecision {
  const resetAt = resetAtForRow(row);

  return {
    allowed: false,
    remaining: 0,
    resetAt,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((resetAt.getTime() - now.getTime()) / 1_000),
    ),
  };
}

/**
 * Atomically consume one Character Forge request for a user.
 *
 * The row is reset when its anchored 24-hour window has expired. A conflict
 * update with a failing `setWhere` returns no row, which makes quota denial
 * safe under concurrent requests.
 */
export async function consumeCharacterAiQuota(
  userId: string,
): Promise<CharacterAiQuotaDecision> {
  const now = new Date();
  const windowCutoff = new Date(
    now.getTime() - CHARACTER_AI_QUOTA_WINDOW_MS,
  );

  try {
    const db = getDb();
    const [updated] = await db
      .insert(characterAiUsage)
      .values({
        userId,
        windowStartedAt: now,
        requestCount: 1,
      })
      .onConflictDoUpdate({
        target: characterAiUsage.userId,
        set: {
          windowStartedAt: sql`
            CASE
              WHEN ${characterAiUsage.windowStartedAt} <= ${windowCutoff}
              THEN ${now}
              ELSE ${characterAiUsage.windowStartedAt}
            END
          `,
          requestCount: sql`
            CASE
              WHEN ${characterAiUsage.windowStartedAt} <= ${windowCutoff}
              THEN 1
              ELSE ${characterAiUsage.requestCount} + 1
            END
          `,
        },
        setWhere: sql`
          ${characterAiUsage.windowStartedAt} <= ${windowCutoff}
          OR ${characterAiUsage.requestCount} < ${CHARACTER_AI_QUOTA_LIMIT}
        `,
      })
      .returning({
        windowStartedAt: characterAiUsage.windowStartedAt,
        requestCount: characterAiUsage.requestCount,
      });

    if (updated) return allowedDecisionFromRow(updated);

    const [existing] = await db
      .select({
        windowStartedAt: characterAiUsage.windowStartedAt,
        requestCount: characterAiUsage.requestCount,
      })
      .from(characterAiUsage)
      .where(eq(characterAiUsage.userId, userId));

    if (!existing) throw new CharacterAiQuotaUnavailableError();
    return deniedDecisionFromRow(existing, now);
  } catch (error) {
    if (error instanceof CharacterAiQuotaUnavailableError) throw error;
    throw new CharacterAiQuotaUnavailableError();
  }
}
