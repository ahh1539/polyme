import {
  check,
  foreignKey,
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
import { sql } from 'drizzle-orm';
import type { AvatarConfig } from '@/lib/avatar/types';
import { QUICK_NAME_MAX_LENGTH } from '@/lib/avatar/validation';
import type {
  CharacterSnapshot,
  SocialChallengePayload,
  SocialResultSummary,
} from '@/lib/social/types';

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

export const socialProfiles = pgTable(
  'social_profiles',
  {
    userId: text('user_id').primaryKey(),
    handle: varchar('handle', { length: 20 }).notNull(),
    friendCode: varchar('friend_code', { length: 6 }).notNull(),
    displayName: varchar('display_name', { length: 96 }).notNull(),
    image: text('image'),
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
    uniqueIndex('social_profiles_handle_idx').on(table.handle),
    uniqueIndex('social_profiles_friend_code_idx').on(table.friendCode),
  ],
);

export const friendships = pgTable(
  'friendships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    requesterId: text('requester_id').notNull(),
    addresseeId: text('addressee_id').notNull(),
    status: varchar('status', { length: 16 }).notNull().default('accepted'),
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
    uniqueIndex('friendships_requester_addressee_idx').on(
      table.requesterId,
      table.addresseeId,
    ),
    uniqueIndex('friendships_canonical_pair_idx').using(
      'btree',
      sql`least(${table.requesterId}, ${table.addresseeId})`,
      sql`greatest(${table.requesterId}, ${table.addresseeId})`,
    ),
    check(
      'friendships_distinct_players_check',
      sql`${table.requesterId} <> ${table.addresseeId}`,
    ),
    foreignKey({
      name: 'friendships_requester_profile_fk',
      columns: [table.requesterId],
      foreignColumns: [socialProfiles.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'friendships_addressee_profile_fk',
      columns: [table.addresseeId],
      foreignColumns: [socialProfiles.userId],
    }).onDelete('cascade'),
    index('friendships_requester_idx').on(table.requesterId),
    index('friendships_addressee_idx').on(table.addresseeId),
  ],
);

export const socialChallenges = pgTable(
  'social_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    mode: varchar('mode', { length: 16 }).notNull(),
    senderId: text('sender_id').notNull(),
    recipientId: text('recipient_id').notNull(),
    status: varchar('status', { length: 16 }).notNull().default('pending'),
    payload: jsonb('payload').$type<SocialChallengePayload>().notNull(),
    acceptedPlayerCharacter: jsonb('accepted_player_character')
      .$type<CharacterSnapshot>(),
    acceptedPlayerCloneCount: integer('accepted_player_clone_count'),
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
    check(
      'social_challenges_mode_check',
      sql`${table.mode} in ('duel', 'squad')`,
    ),
    check(
      'social_challenges_status_check',
      sql`${table.status} in ('pending', 'accepted', 'declined')`,
    ),
    check(
      'social_challenges_distinct_players_check',
      sql`${table.senderId} <> ${table.recipientId}`,
    ),
    foreignKey({
      name: 'social_challenges_sender_profile_fk',
      columns: [table.senderId],
      foreignColumns: [socialProfiles.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'social_challenges_recipient_profile_fk',
      columns: [table.recipientId],
      foreignColumns: [socialProfiles.userId],
    }).onDelete('cascade'),
    index('social_challenges_recipient_idx').on(
      table.recipientId,
      table.createdAt,
    ),
    index('social_challenges_sender_idx').on(table.senderId, table.createdAt),
  ],
);

export const socialChallengeAcceptances = pgTable(
  'social_challenge_acceptances',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    challengeId: uuid('challenge_id').notNull(),
    playerId: text('player_id').notNull(),
    playerCharacter: jsonb('player_character')
      .$type<CharacterSnapshot>()
      .notNull(),
    playerCloneCount: integer('player_clone_count').notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check(
      'social_challenge_acceptance_clone_count_check',
      sql`${table.playerCloneCount} between 1 and 80`,
    ),
    foreignKey({
      name: 'social_challenge_acceptances_challenge_fk',
      columns: [table.challengeId],
      foreignColumns: [socialChallenges.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'social_challenge_acceptances_player_profile_fk',
      columns: [table.playerId],
      foreignColumns: [socialProfiles.userId],
    }).onDelete('cascade'),
    index('social_challenge_acceptances_challenge_idx').on(
      table.challengeId,
      table.createdAt,
    ),
    index('social_challenge_acceptances_player_idx').on(
      table.playerId,
      table.createdAt,
    ),
  ],
);

export const socialChallengeAttempts = pgTable(
  'social_challenge_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    challengeId: uuid('challenge_id').notNull(),
    playerId: text('player_id').notNull(),
    acceptanceId: uuid('acceptance_id'),
    playerCharacter: jsonb('player_character')
      .$type<CharacterSnapshot>()
      .notNull(),
    playerCloneCount: integer('player_clone_count').notNull(),
    attemptKey: varchar('attempt_key', { length: 64 }),
    result: jsonb('result').$type<SocialResultSummary>().notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('social_challenge_attempt_key_idx').on(
      table.challengeId,
      table.attemptKey,
    ),
    uniqueIndex('social_challenge_attempt_acceptance_idx').on(
      table.acceptanceId,
    ),
    check(
      'social_challenge_attempt_clone_count_check',
      sql`${table.playerCloneCount} between 1 and 80`,
    ),
    foreignKey({
      name: 'social_challenge_attempts_challenge_fk',
      columns: [table.challengeId],
      foreignColumns: [socialChallenges.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'social_challenge_attempts_acceptance_fk',
      columns: [table.acceptanceId],
      foreignColumns: [socialChallengeAcceptances.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'social_challenge_attempts_player_profile_fk',
      columns: [table.playerId],
      foreignColumns: [socialProfiles.userId],
    }).onDelete('cascade'),
    index('social_challenge_attempts_challenge_idx').on(
      table.challengeId,
      table.createdAt,
    ),
    index('social_challenge_attempts_player_idx').on(
      table.playerId,
      table.createdAt,
    ),
  ],
);
