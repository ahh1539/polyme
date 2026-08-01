import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import type { AvatarConfig } from '@/lib/avatar/types';
import { QUICK_NAME_MAX_LENGTH } from '@/lib/avatar/validation';

export const characters = pgTable(
  'characters',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id').notNull(),
    sourceKey: varchar('source_key', { length: 128 }).notNull(),
    name: varchar('name', { length: QUICK_NAME_MAX_LENGTH }).notNull(),
    config: jsonb('config').$type<AvatarConfig>().notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', {
      withTimezone: true,
      mode: 'date',
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('characters_user_source_key_idx').on(
      table.userId,
      table.sourceKey,
    ),
    index('characters_user_updated_idx').on(table.userId, table.updatedAt),
  ],
);

export const characterAiUsage = pgTable('character_ai_usage', {
  userId: text('user_id').primaryKey(),
  windowStartedAt: timestamp('window_started_at', {
    withTimezone: true,
    mode: 'date',
  }).notNull(),
  requestCount: integer('request_count').notNull().default(0),
});
