import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Usage = {
  windowStartedAt: Date;
  requestCount: number;
};

const usageByUser = new Map<string, Usage>();
const mockGetDb = vi.hoisted(() => vi.fn());

vi.mock('@/lib/db', () => ({
  getDb: mockGetDb,
}));

import {
  CHARACTER_AI_QUOTA_LIMIT,
  CHARACTER_AI_QUOTA_WINDOW_MS,
  consumeCharacterAiQuota,
} from '@/lib/ai/quota';

function createFakeDb() {
  let lastUserId: string | null = null;

  const insert = vi.fn(() => ({
    values: vi.fn(
      (values: {
        userId: string;
        windowStartedAt: Date;
        requestCount: number;
      }) => ({
        onConflictDoUpdate: vi.fn(() => ({
          returning: vi.fn(async () => {
            lastUserId = values.userId;
            const existing = usageByUser.get(values.userId);
            const now = values.windowStartedAt;
            const expired = existing
              ? existing.windowStartedAt.getTime() <=
                now.getTime() - CHARACTER_AI_QUOTA_WINDOW_MS
              : false;

            if (
              existing &&
              !expired &&
              existing.requestCount >= CHARACTER_AI_QUOTA_LIMIT
            ) {
              return [];
            }

            const next: Usage =
              !existing || expired
                ? { windowStartedAt: now, requestCount: 1 }
                : {
                    windowStartedAt: existing.windowStartedAt,
                    requestCount: existing.requestCount + 1,
                  };
            usageByUser.set(values.userId, next);
            return [{ ...next }];
          }),
        })),
      }),
    ),
  }));

  const select = vi.fn(() => ({
    from: vi.fn(() => ({
      where: vi.fn(async () => {
        const existing = lastUserId ? usageByUser.get(lastUserId) : undefined;
        return existing ? [{ ...existing }] : [];
      }),
    })),
  }));

  return { insert, select };
}

describe('Character Forge durable quota', () => {
  beforeEach(() => {
    usageByUser.clear();
    mockGetDb.mockReturnValue(createFakeDb());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows three requests and denies the fourth with retry timing', async () => {
    const first = await consumeCharacterAiQuota('user-a');
    const second = await consumeCharacterAiQuota('user-a');
    const third = await consumeCharacterAiQuota('user-a');
    const fourth = await consumeCharacterAiQuota('user-a');

    expect(first).toMatchObject({ allowed: true, remaining: 2 });
    expect(second).toMatchObject({ allowed: true, remaining: 1 });
    expect(third).toMatchObject({ allowed: true, remaining: 0 });
    expect(fourth).toMatchObject({ allowed: false, remaining: 0 });
    if (fourth.allowed) throw new Error('Expected quota denial');
    expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('keeps account quotas independent', async () => {
    await consumeCharacterAiQuota('user-a');
    await consumeCharacterAiQuota('user-a');
    await consumeCharacterAiQuota('user-a');

    const otherUser = await consumeCharacterAiQuota('user-b');

    expect(otherUser).toMatchObject({ allowed: true, remaining: 2 });
  });

  it('resets an account after its rolling window expires', async () => {
    const start = new Date('2030-01-01T12:00:00.000Z');
    vi.useFakeTimers();
    vi.setSystemTime(start);

    await consumeCharacterAiQuota('user-a');
    await consumeCharacterAiQuota('user-a');
    await consumeCharacterAiQuota('user-a');

    vi.setSystemTime(
      new Date(start.getTime() + CHARACTER_AI_QUOTA_WINDOW_MS + 1),
    );
    const reset = await consumeCharacterAiQuota('user-a');

    expect(reset).toMatchObject({ allowed: true, remaining: 2 });
  });
});
